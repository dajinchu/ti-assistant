import { CSSProperties, ReactNode, useEffect, useRef } from "react";
import { FormattedMessage } from "react-intl";
import { strategyCardNumber } from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import { useSelectedAction } from "../../../../../../../src/context/actionLogDataHooks";
import {
  useActiveCombat,
  useStrategyCards,
} from "../../../../../../../src/context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
  useFactionSecondary,
} from "../../../../../../../src/context/factionDataHooks";
import { useActiveFactionId } from "../../../../../../../src/context/gameDataHooks";
import { usePhase } from "../../../../../../../src/context/stateDataHooks";
import { useNeedsInfluence } from "./InfluenceCard";
import { useNeedsScoring } from "./scoring";
import styles from "./Strip.module.scss";
import { isStrategyCardAction } from "./SecondaryPrompt";
import { useCurrentVoter, useTurnQueue } from "./turnOrder";

export type StripState =
  | { kind: "secondary"; action: StrategyCardId; under?: StripState }
  | {
      kind: "combat";
      under?: StripState;
      opponent: FactionId;
      attacking: boolean;
    }
  | { kind: "influence" }
  | { kind: "score" }
  | { kind: "turn" }
  | { kind: "waiting"; queue: FactionId[] }
  | { kind: "watching"; active: FactionId; phase: Phase }
  | { kind: "passed"; active?: FactionId };

// What the status strip says, most urgent first. The first two and "your turn"
// are things to do now; the rest is turn-order information.
export function stripLeadsToTurn(state: StripState | undefined) {
  return (
    state?.kind === "turn" ||
    state?.kind === "secondary" ||
    state?.kind === "combat" ||
    state?.kind === "influence" ||
    state?.kind === "score"
  );
}

// The strip actually shown. On the Turn tab the page already says what to do,
// so a call to act gives way to the turn-order line it interrupted (or to
// nothing, when it is your own turn).
export function visibleStrip(
  state: StripState | undefined,
  onTurnTab: boolean,
): StripState | undefined {
  if (!onTurnTab || !stripLeadsToTurn(state)) {
    return state;
  }
  if (state?.kind === "secondary" || state?.kind === "combat") {
    return state.under;
  }
  return undefined;
}

export function useStripState(factionId: FactionId): StripState | undefined {
  const phase = usePhase();
  const activeFactionId = useActiveFactionId();
  const action = useSelectedAction();
  const combat = useActiveCombat();
  const secondary = useFactionSecondary(factionId);
  const queue = useTurnQueue(factionId);
  const needsInfluence = useNeedsInfluence(factionId);
  const needsScoring = useNeedsScoring(factionId);
  const currentVoter = useCurrentVoter();

  const myTurn =
    activeFactionId === factionId &&
    (phase === "STRATEGY" || phase === "ACTION");
  if (phase !== "ACTION" && phase !== "STRATEGY" && !myTurn) {
    // Agenda and status phases: no secondary or combat to outrank these.
    if (needsInfluence) {
      return { kind: "influence" };
    }
    if (needsScoring) {
      return { kind: "score" };
    }
    if (phase === "AGENDA" && currentVoter) {
      if (currentVoter === factionId) {
        return { kind: "turn" };
      }
      return queue && queue !== "PASSED"
        ? { kind: "waiting", queue }
        : { kind: "watching", active: currentVoter, phase };
    }
    return undefined;
  }
  const base = baseStrip();
  if (activeFactionId && activeFactionId !== factionId) {
    if (isStrategyCardAction(action) && secondary === "PENDING") {
      return {
        kind: "secondary",
        action: action as StrategyCardId,
        under: base,
      };
    }
    if (
      combat &&
      (combat.attacker === factionId || combat.defender === factionId)
    ) {
      const attacking = combat.attacker === factionId;
      return {
        kind: "combat",
        attacking,
        opponent: attacking ? combat.defender : combat.attacker,
        under: base,
      };
    }
  }
  return base;

  function baseStrip(): StripState | undefined {
    if (myTurn) {
      return { kind: "turn" };
    }
    if (queue === "PASSED") {
      return {
        kind: "passed",
        active:
          activeFactionId && activeFactionId !== factionId
            ? activeFactionId
            : undefined,
      };
    }
    if (queue) {
      return { kind: "waiting", queue };
    }
    // No turn left this phase (e.g. done picking): still show who is up.
    if (activeFactionId && activeFactionId !== factionId) {
      return { kind: "watching", active: activeFactionId, phase };
    }
    return undefined;
  }
}

// Buzz when the turn arrives, on the change into "your turn" and not when the
// page loads mid-turn.
function useVibrateOnTurn(isMyTurn: boolean) {
  const was = useRef(isMyTurn);
  useEffect(() => {
    if (isMyTurn && !was.current) {
      try {
        navigator.vibrate?.(200);
      } catch {
        // Not allowed before the page has been touched.
      }
    }
    was.current = isMyTurn;
  }, [isMyTurn]);
}

// The colour the game calls you with: your faction's for your turn, the
// strategy card's for a secondary, danger red for combat, attention gold for
// influence and scoring. Undefined when nothing needs you.
export function useAlertColor(
  factionId: FactionId,
  state: StripState | undefined,
) {
  const colors = useFactionColors(factionId);
  const strategyCards = useStrategyCards();
  switch (state?.kind) {
    case "turn":
      return colors.color;
    case "secondary": {
      const card = strategyCards[state.action];
      return card
        ? `var(--sc-${strategyCardNumber(card)})`
        : "var(--neon-gold)";
    }
    case "combat":
      return "var(--neon-red)";
    case "influence":
    case "score":
      return "var(--neon-gold)";
    default:
      return undefined;
  }
}

function ShortName({ factionId }: { factionId: FactionId }) {
  const names = useFactionDisplayNameObject(factionId);
  const colors = useFactionColors(factionId);
  return (
    <b className={styles.Who} style={{ color: colors.color }}>
      {names.playerName || names.shortName}
    </b>
  );
}

function Dot({
  factionId,
  now,
  mine,
}: {
  factionId: FactionId;
  now?: boolean;
  mine?: boolean;
}) {
  const colors = useFactionColors(factionId);
  return (
    <i
      className={`${styles.Dot} ${now ? styles.now : ""} ${mine ? styles.mine : ""}`}
      style={{ "--c": colors.color } as CSSProperties}
    />
  );
}

// Turn order as a plotted track: filled = playing now, ringed = you.
function DotTrack({
  queue,
  factionId,
}: {
  queue: FactionId[];
  factionId: FactionId;
}) {
  return (
    <span className={styles.Track} aria-hidden>
      {queue.map((id, index) => (
        <Dot
          key={`${id}-${index}`}
          factionId={id}
          now={index === 0}
          mine={id === factionId}
        />
      ))}
    </span>
  );
}

// The header's status line: what the game wants from you, or who is up and
// how far away your turn is. Replaces the old strip above the tab bar.
export function TurnReadout({ factionId }: { factionId: FactionId }) {
  const state = useStripState(factionId);
  const strategyCards = useStrategyCards();
  const alert = useAlertColor(factionId, state);
  useVibrateOnTurn(state?.kind === "turn");

  if (!state) {
    return null;
  }

  let text: ReactNode = null;
  let track: FactionId[] | undefined;
  switch (state.kind) {
    case "turn":
      track = [factionId];
      text = (
        <FormattedMessage
          id="HPbyPj"
          description="Label showing it is the viewing player's turn."
          defaultMessage="Your turn"
        />
      );
      break;
    case "secondary": {
      const card = strategyCards[state.action];
      text = (
        // The card's colour says "secondary"; the header has room for a word.
        <>{card?.name}</>
      );
      break;
    }
    case "combat":
      text = (
        <FormattedMessage
          id="neonVsShort"
          description="Phone header status, very short: the viewing player is in combat with another player."
          defaultMessage="vs {faction}"
          values={{ faction: <ShortName factionId={state.opponent} /> }}
        />
      );
      break;
    case "influence":
      text = (
        <FormattedMessage
          id="neonInfluenceShort"
          description="Phone header status, one word: the player needs to enter their influence for the agenda vote."
          defaultMessage="Influence"
        />
      );
      break;
    case "score":
      text = (
        <FormattedMessage
          id="neonScoreShort"
          description="Phone header status, one word: the player needs to score objectives."
          defaultMessage="Score"
        />
      );
      break;
    case "waiting": {
      // The track shows who is up (the filled dot); the words say how far
      // away your turn is.
      track = state.queue;
      const turns = state.queue.length - 1;
      text =
        turns === 1 ? (
          <FormattedMessage
            id="neonOnDeck"
            description="Phone header status: the viewing player's turn is next."
            defaultMessage="On deck"
          />
        ) : (
          <FormattedMessage
            id="hwMqQe"
            description="Shows how many turns before the viewing player's turn, counting only players who have not passed."
            defaultMessage="{count, plural, one {# turn away} other {# turns away}}"
            values={{ count: turns }}
          />
        );
      break;
    }
    case "watching":
      // No turn left for you this phase: who is up, and why you're out.
      track = [state.active];
      text =
        state.phase === "STRATEGY" ? (
          <FormattedMessage
            id="VNy2ze"
            description="Phone status strip: the player has picked all their strategy cards this round."
            defaultMessage="Done picking"
          />
        ) : state.phase === "AGENDA" ? (
          <FormattedMessage
            id="IJp26X"
            description="Phone status strip: the player has cast their votes on the current agenda."
            defaultMessage="Voted"
          />
        ) : null;
      break;
    case "passed":
      track = state.active ? [state.active] : undefined;
      text = (
        <FormattedMessage
          id="1FJW5b"
          description="Shows that the viewing player has passed and takes no more turns this round."
          defaultMessage="Passed"
        />
      );
      break;
  }

  return (
    <span
      className={`${styles.Readout} ${alert ? styles.alert : ""}`}
      data-strip={state.kind}
      style={alert ? ({ "--ac": alert } as CSSProperties) : undefined}
    >
      {/* Name first, so it sits beside its filled dot at the head of the track. */}
      <span className={styles.ReadoutText}>{text}</span>
      {track ? <DotTrack queue={track} factionId={factionId} /> : null}
    </span>
  );
}
