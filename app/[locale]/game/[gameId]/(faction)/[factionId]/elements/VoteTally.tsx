import { CSSProperties } from "react";
import { FormattedMessage } from "react-intl";
import {
  canFactionVote,
  computeRemainingVotes,
} from "../../../../../../../src/components/VoteBlock/VoteBlock";
import {
  useActionLog,
  useAgendas,
  useAttachments,
  useCurrentTurn,
  useLeaders,
  useOptions,
  usePlanets,
  useTechs,
} from "../../../../../../../src/context/dataHooks";
import { useFactions } from "../../../../../../../src/context/factionDataHooks";
import { useCompleteOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import { useGameState } from "../../../../../../../src/context/stateDataHooks";
import { getFactionVotes } from "../../../../../../../src/util/actionLog";
import { getCurrentPhasePreviousLogEntries } from "../../../../../../../src/util/api/actionLog";
import { convertToFactionColor } from "../../../../../../../src/util/factions";
import NeonWindow from "./NeonWindow";
import styles from "./Vote.module.scss";
import { Target } from "./VoteCard";

interface Segment {
  color: string;
  votes: number;
}

interface Row {
  id: string;
  label: React.ReactNode;
  color: string;
  total: number;
  segments: Segment[];
}

const MAX_CELLS = 32;

// One bar: a row of cells, filled in each voter's colour, then empty.
function Bar({
  segments,
  cells,
  perCell,
}: {
  segments: Segment[];
  cells: number;
  perCell: number;
}) {
  const filled: string[] = [];
  let sum = 0;
  for (const segment of segments) {
    const start = Math.round(sum / perCell);
    sum += segment.votes;
    const end = Math.round(sum / perCell);
    for (let i = start; i < end && filled.length < cells; i++) {
      filled.push(segment.color);
    }
  }
  return (
    <div
      className={styles.Bar}
      style={{ "--cells": cells } as CSSProperties}
      aria-hidden
    >
      {Array.from({ length: cells }, (_, i) => (
        <span
          key={i}
          className={filled[i] ? styles.On : undefined}
          style={
            filled[i] ? ({ "--cc": filled[i] } as CSSProperties) : undefined
          }
        />
      ))}
    </div>
  );
}

// The running count for the agenda: one bar per outcome with votes (For and
// Against always), filled in the colours of who voted for it, and what is
// still uncast.
export default function VoteTally({
  agenda,
  targets,
  tally,
}: {
  agenda: Agenda;
  targets: Target[];
  tally: Record<string, number>;
}) {
  const actionLog = useActionLog();
  const agendas = useAgendas();
  const attachments = useAttachments();
  const currentTurn = useCurrentTurn();
  const factions = useFactions();
  const leaders = useLeaders();
  const options = useOptions();
  const planets = usePlanets();
  const state = useGameState();
  const techs = useTechs();
  const order = useCompleteOrderedFactionIds("VOTING");

  const previous = getCurrentPhasePreviousLogEntries(actionLog);
  const byTarget: Record<string, Segment[]> = {};
  const uncast: Segment[] = [];
  for (const factionId of order) {
    const faction = factions[factionId];
    if (!faction) {
      continue;
    }
    const color = convertToFactionColor(faction.color);
    const votes = getFactionVotes(currentTurn, factionId);
    const amount = (votes?.votes ?? 0) + (votes?.extraVotes ?? 0);
    if (votes?.target === "Abstain") {
      continue;
    }
    if (votes?.target && amount > 0) {
      const list = byTarget[votes.target] ?? [];
      list.push({ color, votes: amount });
      byTarget[votes.target] = list;
      continue;
    }
    if (!canFactionVote(faction, agendas, state, currentTurn, leaders)) {
      continue;
    }
    const { influence, extraVotes } = computeRemainingVotes(
      factionId,
      factions,
      planets,
      attachments,
      agendas,
      options,
      state,
      previous,
      leaders,
      techs,
    );
    const available = influence + extraVotes;
    if (available > 0) {
      uncast.push({ color, votes: available });
    }
  }

  const forAgainst = agenda.elect === "For/Against";
  const rows: Row[] = targets
    .filter((target) => target.id !== "Abstain")
    .filter((target) => forAgainst || (tally[target.id] ?? 0) > 0)
    .map((target) => {
      const total = tally[target.id] ?? 0;
      const segments = byTarget[target.id] ?? [];
      // Votes from abilities that aren't any one player's cast.
      const counted = segments.reduce((sum, s) => sum + s.votes, 0);
      if (total > counted) {
        segments.push({ color: "var(--muted-text)", votes: total - counted });
      }
      return {
        id: target.id,
        label: target.name,
        color:
          target.id === "For"
            ? "var(--neon-cyan)"
            : target.id === "Against"
              ? "var(--neon-pink)"
              : "var(--neon-violet)",
        total,
        segments,
      };
    });
  const uncastTotal = uncast.reduce((sum, s) => sum + s.votes, 0);
  rows.push({
    id: "uncast",
    label: (
      <FormattedMessage
        id="neonUncast"
        description="Agenda vote tally: label for the votes players have not cast yet."
        defaultMessage="Uncast"
      />
    ),
    color: "var(--muted-text)",
    total: uncastTotal,
    segments: uncast,
  });

  const grand = rows.reduce((sum, row) => sum + row.total, 0);
  const cells = Math.max(12, Math.min(MAX_CELLS, grand));
  const perCell = Math.max(1, grand / cells);

  return (
    <NeonWindow
      compact
      color="var(--neon-pink)"
      label={
        <FormattedMessage
          id="neonTally"
          description="Title of the window showing the running agenda vote count."
          defaultMessage="Tally"
        />
      }
    >
      <div className={styles.TallyRows}>
        {rows.map((row) => (
          <div
            key={row.id}
            className={styles.TallyRow}
            style={{ "--rc": row.color } as CSSProperties}
          >
            <span className={styles.TallyLabel}>{row.label}</span>
            <span className={styles.TallyNum}>{row.total}</span>
            <Bar segments={row.segments} cells={cells} perCell={perCell} />
          </div>
        ))}
      </div>
    </NeonWindow>
  );
}
