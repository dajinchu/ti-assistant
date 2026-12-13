import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import { CSSProperties, useEffect, useRef } from "react";
import { FormattedMessage } from "react-intl";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import {
  StrategyCardNumber,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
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

function OpponentName({ factionId }: { factionId: FactionId }) {
  return <FactionLabel factionId={factionId} iconSize={22} colored={false} />;
}

function Segment({
  factionId,
  mine,
  now = false,
  showName,
}: {
  factionId: FactionId;
  mine: boolean;
  now?: boolean;
  showName: boolean;
}) {
  const colors = useFactionColors(factionId);
  return (
    <span
      data-part="segment"
      className={`${styles.Segment} ${mine ? styles.mine : ""} ${
        now ? styles.now : ""
      }`}
      style={
        now || mine ? ({ "--fc": colors.color } as CSSProperties) : undefined
      }
    >
      {showName && !mine ? (
        <FactionLabel
          factionId={factionId}
          iconSize={20}
          colored={false}
          short
        />
      ) : (
        <FactionIcon factionId={factionId} size={20} />
      )}
      {showName && mine ? (
        <span className={styles.SegmentName}>
          <FormattedMessage
            id="KQNUu6"
            description="Label for the viewing player in a row of upcoming turns."
            defaultMessage="You"
          />
        </span>
      ) : null}
    </span>
  );
}

// Sits above the tab bar on every tab. Strong colour means act now; waiting is
// a quiet row of the players ahead of you.
export default function StatusStrip({
  factionId,
  state: fullState,
  goToTurn,
  onTurnTab,
}: {
  factionId: FactionId;
  state: StripState | undefined;
  goToTurn: () => void;
  onTurnTab: boolean;
}) {
  const colors = useFactionColors(factionId);
  const strategyCards = useStrategyCards();
  useVibrateOnTurn(fullState?.kind === "turn");

  const state = visibleStrip(fullState, onTurnTab);
  if (!state) {
    return null;
  }

  const chevron = <span className={styles.Chevron}>&rsaquo;</span>;

  switch (state.kind) {
    case "secondary": {
      const card = strategyCards[state.action];
      return (
        <button
          data-strip={state.kind}
          className={`${styles.Strip} ${styles.act}`}
          onClick={goToTurn}
        >
          {card ? (
            <StrategyCardNumber number={strategyCardNumber(card)} />
          ) : null}
          <span className={styles.Text}>
            <FormattedMessage
              id="RnB2IL"
              description="The secondary ability for a strategy card, including the card name."
              defaultMessage="{cardName} Secondary"
              values={{ cardName: card?.name }}
            />
          </span>
          {chevron}
        </button>
      );
    }
    case "combat":
      return (
        <button
          data-strip={state.kind}
          className={`${styles.Strip} ${styles.act}`}
          onClick={goToTurn}
        >
          <span className={styles.Text}>
            {state.attacking ? (
              <FormattedMessage
                id="GLSbgH"
                description="Shows the viewing player is the attacker in the current combat."
                defaultMessage="Attacking {faction}"
                values={{
                  faction: <OpponentName factionId={state.opponent} />,
                }}
              />
            ) : (
              <FormattedMessage
                id="opWnkD"
                description="Shows the viewing player is the defender in the current combat."
                defaultMessage="Defending against {faction}"
                values={{
                  faction: <OpponentName factionId={state.opponent} />,
                }}
              />
            )}
          </span>
          {chevron}
        </button>
      );
    case "influence":
      return (
        <button
          data-strip={state.kind}
          className={`${styles.Strip} ${styles.act}`}
          onClick={goToTurn}
        >
          <span className={styles.Text}>
            <FormattedMessage
              id="I6Ero5"
              description="Status strip prompt asking the player to enter their influence."
              defaultMessage="Enter your influence"
            />
          </span>
          {chevron}
        </button>
      );
    case "score":
      return (
        <button
          data-strip={state.kind}
          className={`${styles.Strip} ${styles.act}`}
          onClick={goToTurn}
        >
          <span className={styles.Text}>
            <FormattedMessage
              id="WHJC8f"
              description="Text telling the players to score objectives."
              defaultMessage="Score Objectives"
            />
          </span>
          {chevron}
        </button>
      );
    case "turn":
      return (
        <button
          data-strip={state.kind}
          className={`${styles.Strip} ${styles.turn}`}
          style={{ "--pc": colors.color } as CSSProperties}
          onClick={goToTurn}
        >
          <FactionIcon factionId={factionId} size={28} />
          <span className={styles.Text}>
            <FormattedMessage
              id="HPbyPj"
              description="Label showing it is the viewing player's turn."
              defaultMessage="Your turn"
            />
          </span>
          {chevron}
        </button>
      );
    case "passed":
      return (
        <div
          data-strip={state.kind}
          className={`${styles.Strip} ${styles.quiet}`}
        >
          {state.active ? (
            <span className={styles.Segments}>
              <Segment factionId={state.active} mine={false} now showName />
            </span>
          ) : null}
          <span className={`${styles.Label} ${styles.Done}`}>
            <FormattedMessage
              id="1FJW5b"
              description="Shows that the viewing player has passed and takes no more turns this round."
              defaultMessage="Passed"
            />
          </span>
        </div>
      );
    case "watching":
      return (
        <div
          data-strip={state.kind}
          className={`${styles.Strip} ${styles.quiet}`}
        >
          <span className={styles.Segments}>
            <Segment factionId={state.active} mine={false} now showName />
          </span>
          {state.phase === "STRATEGY" || state.phase === "AGENDA" ? (
            <span className={`${styles.Label} ${styles.Done}`}>
              {state.phase === "STRATEGY" ? (
                <FormattedMessage
                  id="VNy2ze"
                  description="Phone status strip: the player has picked all their strategy cards this round."
                  defaultMessage="Done picking"
                />
              ) : (
                <FormattedMessage
                  id="IJp26X"
                  description="Phone status strip: the player has cast their votes on the current agenda."
                  defaultMessage="Voted"
                />
              )}
            </span>
          ) : null}
        </div>
      );
    case "waiting": {
      const turns = state.queue.length - 1;
      const next = turns === 1;
      return (
        <div
          data-strip={next ? "next" : state.kind}
          className={`${styles.Strip} ${styles.quiet} ${next ? styles.next : ""}`}
          style={{ "--fc": colors.color } as CSSProperties}
        >
          <span className={styles.Segments}>
            {state.queue.map((id, index) => (
              <Segment
                key={id}
                factionId={id}
                mine={index === turns}
                now={index === 0}
                showName={
                  index === 0 || (state.queue.length <= 3 && index === turns)
                }
              />
            ))}
          </span>
          <span className={styles.Label}>
            {next ? (
              <FormattedMessage
                id="nBvrHx"
                description="Shows that the viewing player's turn comes right after the active player's."
                defaultMessage="You're next"
              />
            ) : (
              <FormattedMessage
                id="hwMqQe"
                description="Shows how many turns before the viewing player's turn, counting only players who have not passed."
                defaultMessage="{count, plural, one {# turn away} other {# turns away}}"
                values={{ count: turns }}
              />
            )}
          </span>
        </div>
      );
    }
  }
}
