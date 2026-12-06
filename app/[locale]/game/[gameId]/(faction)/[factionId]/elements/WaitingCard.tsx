import { CSSProperties } from "react";
import { FormattedMessage } from "react-intl";
import { CombatTypeName } from "../../../../../../../src/components/CombatSection/CombatSection";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import {
  StrategyCardNumber,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import TimerDisplay from "../../../../../../../src/components/TimerDisplay/TimerDisplay";
import { useDisplayedTurnTime } from "../../../../../../../src/components/TurnTimer/TurnTimer";
import { useSelectedAction } from "../../../../../../../src/context/actionLogDataHooks";
import {
  useActiveCombat,
  useStrategyCards,
} from "../../../../../../../src/context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import styles from "./OffTurn.module.scss";
import { useTurnsAway } from "./turnOrder";

// Emblem plus name; many players don't know the symbols.
function FactionWith({ factionId }: { factionId: FactionId }) {
  const names = useFactionDisplayNameObject(factionId);
  const colors = useFactionColors(factionId);
  return (
    <span
      className={styles.With}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <FactionIcon factionId={factionId} size={22} />
      <span style={{ color: colors.color }}>{names.shortName}</span>
    </span>
  );
}

function Doing({ activeFactionId }: { activeFactionId: FactionId }) {
  const combat = useActiveCombat();
  const action = useSelectedAction();
  const strategyCards = useStrategyCards();

  if (combat) {
    const opponent =
      combat.attacker === activeFactionId ? combat.defender : combat.attacker;
    return (
      <div className={styles.Doing}>
        <span className={styles.Muted}>
          <CombatTypeName type={combat.type} />
        </span>
        <span aria-hidden className={styles.Muted}>
          &middot;
        </span>
        <FormattedMessage
          id="BBDoHe"
          description="Shows the active player is in combat with another faction."
          defaultMessage="In combat with {faction}"
          values={{ faction: <FactionWith factionId={opponent} /> }}
        />
      </div>
    );
  }
  if (!action) {
    return null;
  }
  let label;
  switch (action) {
    case "Tactical":
      label = (
        <FormattedMessage
          id="/KXhGz"
          description="Text on a button that will select a tactical action."
          defaultMessage="Tactical"
        />
      );
      break;
    case "Component":
      label = (
        <FormattedMessage
          id="43UU69"
          description="Text on a button that will select a component action."
          defaultMessage="Component"
        />
      );
      break;
    case "Pass":
      label = (
        <FormattedMessage
          id="7ECd6J"
          description="Text on a button that will pass."
          defaultMessage="Pass"
        />
      );
      break;
    default: {
      const card = strategyCards[action];
      label = card ? (
        <>
          <StrategyCardNumber number={strategyCardNumber(card)} />
          {card.name}
        </>
      ) : (
        action
      );
    }
  }
  return <div className={styles.Doing}>{label}</div>;
}

// Top of the Turn tab while someone else is up: who, how long, what they are
// doing, and where the viewer stands in the order.
export default function WaitingCard({
  factionId,
  activeFactionId,
}: {
  factionId: FactionId;
  activeFactionId: FactionId;
}) {
  const turnTime = useDisplayedTurnTime();
  const colors = useFactionColors(activeFactionId);
  const names = useFactionDisplayNameObject(activeFactionId);
  const turnsAway = useTurnsAway(factionId);

  return (
    <div
      className={styles.Waiting}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <div className={styles.Head}>
        <FormattedMessage
          id="hAShWw"
          description="Label for the card showing whose turn it currently is."
          defaultMessage="Active Player"
        />
        {turnsAway === undefined ? null : turnsAway === "PASSED" ? (
          <span className={`${styles.Position} ${styles.passed}`}>
            <FormattedMessage
              id="1FJW5b"
              description="Shows that the viewing player has passed and takes no more turns this round."
              defaultMessage="Passed"
            />
          </span>
        ) : (
          <span
            className={`${styles.Position} ${turnsAway === 1 ? styles.next : ""}`}
          >
            {turnsAway === 1 ? (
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
                values={{ count: turnsAway }}
              />
            )}
          </span>
        )}
      </div>
      <div className={styles.Main}>
        <div className={styles.Who}>
          <FactionIcon factionId={activeFactionId} size={36} />
          <div className={styles.WhoText}>
            <span className={styles.WhoName}>{names.name}</span>
            {names.playerName ? (
              <span className={styles.WhoSub}>{names.playerName}</span>
            ) : null}
          </div>
        </div>
        {turnTime ? (
          <div className={styles.Time}>
            <TimerDisplay
              time={turnTime.time}
              hideHours
              style={{
                fontSize: "2rem",
                fontWeight: 800,
                lineHeight: 1,
                color: turnTime.color,
                transition: "color 300ms",
              }}
            />
          </div>
        ) : null}
      </div>
      <Doing activeFactionId={activeFactionId} />
    </div>
  );
}
