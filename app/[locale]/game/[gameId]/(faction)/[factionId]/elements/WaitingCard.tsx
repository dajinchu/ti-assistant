import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import { CSSProperties } from "react";
import { FormattedMessage } from "react-intl";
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

function FactionWith({ factionId }: { factionId: FactionId }) {
  return <FactionLabel factionId={factionId} iconSize={22} />;
}

function Doing({ activeFactionId }: { activeFactionId: FactionId }) {
  const combat = useActiveCombat();
  const action = useSelectedAction();

  if (combat) {
    const opponent =
      combat.attacker === activeFactionId ? combat.defender : combat.attacker;
    return (
      <span className={styles.Doing}>
        <span aria-hidden className={styles.Muted}>
          &middot;
        </span>
        {action ? (
          <>
            <ActionLabel action={action} />
            <span aria-hidden className={styles.Muted}>
              &middot;
            </span>
          </>
        ) : null}
        <FormattedMessage
          id="BBDoHe"
          description="Shows the active player is in combat with another faction."
          defaultMessage="In combat with {faction}"
          values={{ faction: <FactionWith factionId={opponent} /> }}
        />
      </span>
    );
  }
  if (!action) {
    return null;
  }
  return (
    <span className={styles.Doing}>
      <span aria-hidden className={styles.Muted}>
        &middot;
      </span>
      <ActionLabel action={action} />
    </span>
  );
}

function ActionLabel({ action }: { action: Action }) {
  const strategyCards = useStrategyCards();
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
  return <span className={styles.With}>{label}</span>;
}

// One line under the action cards while someone else is up: who, what they
// are doing, and how long they have had.
export default function WaitingCard({
  activeFactionId,
  showTime = true,
}: {
  activeFactionId: FactionId;
  showTime?: boolean;
}) {
  const turnTime = useDisplayedTurnTime();
  const colors = useFactionColors(activeFactionId);

  return (
    <div
      className={styles.Waiting}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <FactionLabel factionId={activeFactionId} iconSize={26} />
      <Doing activeFactionId={activeFactionId} />
      {showTime && turnTime ? (
        <TimerDisplay
          time={turnTime.time}
          hideHours
          style={{
            marginLeft: "auto",
            fontSize: "1rem",
            fontWeight: 700,
            color: turnTime.color,
            transition: "color 300ms",
          }}
        />
      ) : null}
    </div>
  );
}
