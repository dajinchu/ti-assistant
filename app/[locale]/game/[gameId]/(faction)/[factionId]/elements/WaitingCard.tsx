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
import { usePhase } from "../../../../../../../src/context/stateDataHooks";
import NeonWindow from "./NeonWindow";
import styles from "./OffTurn.module.scss";

function FactionWith({ factionId }: { factionId: FactionId }) {
  return <FactionLabel factionId={factionId} iconSize={22} />;
}

function Doing({ activeFactionId }: { activeFactionId: FactionId }) {
  const combat = useActiveCombat();
  const action = useSelectedAction();
  const phase = usePhase();

  if (phase === "STRATEGY") {
    return (
      <FormattedMessage
        id="Tll7rg"
        description="Phone, someone else's turn in the strategy phase: what they are doing."
        defaultMessage="Picking a strategy card"
      />
    );
  }
  if (phase === "AGENDA") {
    return (
      <FormattedMessage
        id="NWZv0J"
        description="Phone, someone else's turn to vote in the agenda phase: what they are doing."
        defaultMessage="Voting"
      />
    );
  }
  if (combat) {
    const opponent =
      combat.attacker === activeFactionId ? combat.defender : combat.attacker;
    return (
      <>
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
      </>
    );
  }
  if (!action) {
    return (
      <FormattedMessage
        id="vUeCpa"
        description="Phone, someone else's turn in the action phase before they have picked an action."
        defaultMessage="Taking their turn"
      />
    );
  }
  return <ActionLabel action={action} />;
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

// Turn tab while someone else is up: a window with who is up, in their
// colour, what they are doing (a played strategy card large), and how long
// they have had.
export default function WaitingCard({
  activeFactionId,
}: {
  activeFactionId: FactionId;
}) {
  const turnTime = useDisplayedTurnTime();
  const colors = useFactionColors(activeFactionId);
  const names = useFactionDisplayNameObject(activeFactionId);
  const phase = usePhase();
  const action = useSelectedAction();
  const combat = useActiveCombat();
  const strategyCards = useStrategyCards();
  const card =
    phase === "ACTION" &&
    !combat &&
    action &&
    !["Tactical", "Component", "Pass"].includes(action)
      ? strategyCards[action as StrategyCardId]
      : undefined;

  const tab = card ? (
    <FormattedMessage
      id="neonStrategicAction"
      description="Phone, someone else's turn: title of the window when they played a strategy card."
      defaultMessage="Strategic action"
    />
  ) : (
    <FormattedMessage
      id="neonNowUp"
      description="Phone, someone else's turn: title of the window showing who is taking their turn."
      defaultMessage="Now up"
    />
  );

  return (
    <NeonWindow label={tab} color={colors.color}>
      <div
        className={styles.WaitingHead}
        style={{ "--fc": colors.color } as CSSProperties}
      >
        <FactionIcon factionId={activeFactionId} size={36} />
        <span className={styles.WaitingName}>
          {names.playerName ?? names.shortName}
        </span>
        {names.playerName ? (
          <span className={styles.WaitingShort}>{names.shortName}</span>
        ) : null}
        {card ? (
          <span className={styles.WaitingState}>
            <FormattedMessage
              id="neonPlayed"
              description="Phone, someone else's turn: shown after their name when they played a strategy card."
              defaultMessage="Played"
            />
          </span>
        ) : null}
        {turnTime && phase !== "AGENDA" ? (
          <TimerDisplay
            time={turnTime.time}
            hideHours
            style={{
              marginLeft: "auto",
              fontSize: "1.75rem",
              lineHeight: 1,
              color: turnTime.color ?? "var(--neon-ink)",
              transition: "color 300ms",
            }}
          />
        ) : null}
      </div>
      {card ? (
        <div className={styles.BigCard}>
          <StrategyCardNumber number={strategyCardNumber(card)} />
          <span>{card.name}</span>
        </div>
      ) : (
        <div className={styles.Doing}>
          <Doing activeFactionId={activeFactionId} />
        </div>
      )}
    </NeonWindow>
  );
}
