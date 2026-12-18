import { CSSProperties, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import FactionIcon from "../../../../../../../../src/components/FactionIcon/FactionIcon";
import {
  canFactionVote,
  computeRemainingVotes,
  translateOutcome,
} from "../../../../../../../../src/components/VoteBlock/VoteBlock";
import {
  useActionLog,
  useAgendas,
  useAttachments,
  useCurrentTurn,
  useLeaders,
  useOptions,
  usePlanets,
  useStrategyCards,
  useTechs,
} from "../../../../../../../../src/context/dataHooks";
import { useFactions } from "../../../../../../../../src/context/factionDataHooks";
import { useObjectives } from "../../../../../../../../src/context/objectiveDataHooks";
import { useGameState } from "../../../../../../../../src/context/stateDataHooks";
import {
  getActiveAgenda,
  getFactionVotes,
  getSelectedEligibleOutcomes,
} from "../../../../../../../../src/util/actionLog";
import {
  getCurrentPhasePreviousLogEntries,
  getCurrentTurnLogEntries,
} from "../../../../../../../../src/util/api/actionLog";
import { convertToFactionColor } from "../../../../../../../../src/util/factions";
import { objectKeys } from "../../../../../../../../src/util/util";
import { computeVoteBreakdown } from "../AgendaPhase";
import styles from "./VoteTally.module.scss";
import { getVotingOrder } from "./VotingColumn";

interface Segment {
  factionId: FactionId;
  votes: number;
  color: string;
  current?: boolean;
}

// The tally band: one row per outcome plus an "Uncast" row, all on one scale
// (every vote still at the table), one cell per vote. Cast votes are hatched
// in the voter's colour; votes not yet cast are hairline boxes in their
// holder's colour, and the player voting now glows.
export default function VoteTally({
  label,
  showBeforeVoting,
  ghostVotes,
  className,
}: {
  // TV: a tab label for the window.
  label?: ReactNode;
  // TV: show the band (everyone's votes as uncast) before voting starts.
  showBeforeVoting?: boolean;
  // TV: the voter's chosen amount, previewed as dashed cells on each outcome.
  ghostVotes?: number;
  className?: string;
} = {}) {
  const actionLog = useActionLog();
  const agendas = useAgendas();
  const attachments = useAttachments();
  const currentTurn = useCurrentTurn();
  const factions = useFactions();
  const intl = useIntl();
  const leaders = useLeaders();
  const objectives = useObjectives();
  const options = useOptions();
  const planets = usePlanets();
  const state = useGameState();
  const strategyCards = useStrategyCards();
  const techs = useTechs();

  if (!state.votingStarted && !showBeforeVoting) {
    return null;
  }
  const agendaId = getActiveAgenda(currentTurn);
  const agenda = agendaId ? agendas[agendaId] : undefined;
  if (!agenda && !showBeforeVoting) {
    return null;
  }
  let elect = agenda?.elect;
  const eligibleOutcomes = getSelectedEligibleOutcomes(currentTurn);
  if (eligibleOutcomes && eligibleOutcomes !== "None") {
    elect = eligibleOutcomes;
  }

  const breakdown = computeVoteBreakdown(
    currentTurn,
    objectKeys(factions).length,
    !!agendas["Representative Government"]?.passed,
  );

  const order = state.speaker
    ? getVotingOrder(factions, state.speaker)
    : Object.values(factions);
  const colorOf = (factionId: FactionId) =>
    convertToFactionColor(factions[factionId]?.color);

  // Outcome rows: For/Against always show both; elections show each target
  // that has votes, in voting order of first vote.
  const targets: string[] = elect === "For/Against" ? ["For", "Against"] : [];
  for (const { target } of breakdown) {
    if (!targets.includes(target)) {
      targets.push(target);
    }
  }
  const rowSegments = targets.map((target) =>
    order.flatMap((faction): Segment[] => {
      const votes = breakdown
        .filter((b) => b.faction === faction.id && b.target === target)
        .reduce((sum, b) => sum + b.votes, 0);
      return votes > 0
        ? [{ factionId: faction.id, votes, color: colorOf(faction.id) }]
        : [];
    }),
  );

  // Votes still to come: everyone who can vote and has not yet voted.
  const turnEntries = getCurrentTurnLogEntries(actionLog);
  const previousEntries = getCurrentPhasePreviousLogEntries(actionLog);
  let currentFound = false;
  const uncast = order.flatMap((faction): Segment[] => {
    if (getFactionVotes(currentTurn, faction.id)) {
      return [];
    }
    if (!canFactionVote(faction, agendas, state, turnEntries, leaders)) {
      return [];
    }
    const remaining = computeRemainingVotes(
      faction.id,
      factions,
      planets,
      attachments,
      agendas,
      options,
      state,
      previousEntries,
      leaders,
      techs,
    );
    const votes = remaining.influence + remaining.extraVotes;
    const current = !currentFound && !!state.votingStarted;
    currentFound = true;
    return votes > 0
      ? [{ factionId: faction.id, votes, color: colorOf(faction.id), current }]
      : [];
  });

  const sum = (segments: Segment[]) =>
    segments.reduce((total, s) => total + s.votes, 0);
  const totals = rowSegments.map(sum);
  const uncastTotal = sum(uncast);
  const scale = Math.max(totals.reduce((a, b) => a + b, 0) + uncastTotal, 1);

  const hues = ["var(--neon-cyan)", "var(--neon-pink)"];

  const currentUncast = uncast.find((s) => s.current);
  const ghost =
    ghostVotes && currentUncast ? Math.min(ghostVotes, currentUncast.votes) : 0;

  return (
    <div
      className={`${styles.Tally} ${label ? styles.tv : ""} ${
        targets.length > 2 ? styles.many : ""
      } ${className ?? ""}`}
      style={{ "--scale": scale } as CSSProperties}
    >
      <span className="nf" aria-hidden>
        <i />
      </span>
      {label ? <div className={`nfTab ${styles.Tab}`}>{label}</div> : null}
      {targets.map((target, index) => {
        const color =
          hues[index] ??
          (elect === "Player" ? colorOf(target as FactionId) : undefined) ??
          "var(--neon-violet)";
        return (
          <TallyRow
            scale={scale}
            key={target}
            label={
              translateOutcome(
                target,
                elect,
                planets,
                factions,
                objectives,
                agendas,
                strategyCards,
                intl,
              ) ?? target
            }
            color={color}
            segments={rowSegments[index] ?? []}
            total={totals[index] ?? 0}
            ghost={ghost}
          />
        );
      })}
      <div className={styles.Divider} />
      <TallyRow
        scale={scale}
        label={
          <FormattedMessage
            id="neonUncast"
            defaultMessage="Uncast"
            description="Label for the votes that players have not cast yet."
          />
        }
        color="var(--neon-dim)"
        segments={uncast}
        total={uncastTotal}
        uncast
        caption={
          label ? (
            <FormattedMessage
              id="neonStillOut"
              defaultMessage="Still out"
              description="Caption under the number of votes not yet cast."
            />
          ) : undefined
        }
      />
    </div>
  );
}

function TallyRow({
  label,
  color,
  segments,
  total,
  uncast,
  ghost = 0,
  caption,
  scale,
}: {
  scale: number;
  label: React.ReactNode;
  color: string;
  segments: Segment[];
  total: number;
  uncast?: boolean;
  ghost?: number;
  caption?: ReactNode;
}) {
  return (
    <div
      className={`${styles.Row} ${uncast ? styles.uncast : ""}`}
      style={{ "--row": color } as CSSProperties}
    >
      <div className={styles.Label}>{label}</div>
      <div className={styles.Track}>
        <div className={styles.Empties} aria-hidden>
          {Array.from({ length: scale }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        {segments.map((segment) => (
          <div
            key={segment.factionId}
            data-part="segment"
            className={`${styles.Segment} ${
              segment.current ? styles.current : ""
            }`}
            style={
              {
                "--n": segment.votes,
                "--pc": segment.color,
              } as CSSProperties
            }
          >
            <div className={styles.Cells}>
              {Array.from({ length: segment.votes }, (_, i) => (
                <i key={i} />
              ))}
            </div>
            <div className={styles.Who}>
              <FactionIcon factionId={segment.factionId} size={16} />
              {segment.votes > 1 ? segment.votes : null}
            </div>
          </div>
        ))}
        {ghost > 0 ? (
          <div
            className={styles.Segment}
            data-part="segment"
            style={{ "--n": ghost, "--pc": "var(--row)" } as CSSProperties}
          >
            <div className={styles.Ghost}>
              {Array.from({ length: ghost }, (_, i) => (
                <i key={i} />
              ))}
            </div>
            <div className={`${styles.Who} ${styles.GhostWho}`}>
              <FormattedMessage
                id="neonGhostVotes"
                defaultMessage="Your {votes} → {total}"
                description="Preview under the tally: the voter's votes and the outcome's total if cast there."
                values={{ votes: ghost, total: total + ghost }}
              />
            </div>
          </div>
        ) : null}
      </div>
      <div className={styles.Total}>
        {total}
        {caption ? <div className={styles.Caption}>{caption}</div> : null}
      </div>
    </div>
  );
}
