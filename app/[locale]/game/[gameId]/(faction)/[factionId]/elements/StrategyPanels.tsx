import { ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import GainCommandTokens from "../../../../../../../src/components/Actions/GainCCs";
import Card from "../../../../../../../src/components/Card/Card";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import {
  StrategyCardMini,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import TechResearchSection from "../../../../../../../src/components/TechResearchSection/TechResearchSection";
import {
  useCurrentTurn,
  useStrategyCards,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useFactionSecondary } from "../../../../../../../src/context/factionDataHooks";
import { useOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import UndoSVG from "../../../../../../../src/icons/ui/Undo";
import { FactionSecondaryTimer } from "../../../../../../../src/Timer";
import { isPrimaryComplete } from "../../../../../../../src/util/actionLog";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import StrategicActions from "../../../main/phase/action/StrategicActions/StrategicActions";
import styles from "./Strategy.module.scss";

// Cards the phone panels cover. The Twilight's Fall cards keep the shared
// layout.
const PHONE_CARDS: Action[] = [
  "Leadership",
  "Lux",
  "Technology",
  "Politics",
  "Diplomacy",
  "Construction",
  "Trade",
  "Civitas",
  "Amicus",
  "Warfare",
  "Imperial",
];

export function hasPhoneStrategyPanels(
  action: Action | undefined,
  factionId: FactionId,
) {
  if (!action || !PHONE_CARDS.includes(action)) {
    return false;
  }
  return !(action === "Technology" && factionId === "Nekro Virus");
}

function PrimaryBody({
  action,
  factionId,
}: {
  action: Action;
  factionId: FactionId;
}): ReactNode {
  switch (action) {
    case "Leadership":
    case "Lux":
      return (
        <Conditional appSection="COMMAND_COUNTERS">
          <GainCommandTokens factionId={factionId} stepper />
        </Conditional>
      );
    case "Technology":
      return (
        <Conditional appSection="TECHS">
          <TechResearchSection
            factionId={factionId}
            numTechs={2}
            hideWrapper
            phone
          />
        </Conditional>
      );
    case "Politics":
      return <StrategicActions.Politics.Primary />;
    case "Diplomacy":
      return <StrategicActions.Diplomacy.Primary factionId={factionId} />;
    case "Warfare":
      return <StrategicActions.Warfare.Primary factionId={factionId} />;
    case "Imperial":
      return <StrategicActions.Imperial.Primary factionId={factionId} />;
  }
  return null;
}

// The card's own controls for one non-active player.
function SecondaryBody({
  action,
  factionId,
}: {
  action: Action;
  factionId: FactionId;
}): ReactNode {
  switch (action) {
    case "Leadership":
    case "Lux":
      return (
        <Conditional appSection="COMMAND_COUNTERS">
          <GainCommandTokens factionId={factionId} stepper caption={false} />
        </Conditional>
      );
    case "Technology":
      if (factionId === "Nekro Virus") {
        return null;
      }
      return (
        <Conditional appSection="TECHS">
          <TechResearchSection
            factionId={factionId}
            numTechs={factionId === "Universities of Jol-Nar" ? 2 : 1}
            hideWrapper
            phone
          />
        </Conditional>
      );
    case "Diplomacy":
      return <StrategicActions.Diplomacy.Secondary factionId={factionId} />;
  }
  return null;
}

function Done({
  done,
  onDone,
  onUndo,
}: {
  done: boolean;
  onDone: () => void;
  onUndo: () => void;
}) {
  const intl = useIntl();
  const viewOnly = useViewOnly();
  const undoLabel = intl.formatMessage({
    id: "pvqbdM",
    description:
      "Text on a button that undoes completing or skipping a strategy card secondary.",
    defaultMessage: "Not Done Yet",
  });
  if (done) {
    return (
      <div className={styles.Settled}>
        <FormattedMessage
          id="YaZIe9"
          description="Shows the viewing player's strategy card secondary is completed."
          defaultMessage="Completed"
        />
        <button
          className={styles.UndoButton}
          disabled={viewOnly}
          aria-label={undoLabel}
          title={undoLabel}
          onClick={onUndo}
        >
          <UndoSVG />
        </button>
      </div>
    );
  }
  return (
    <button className={styles.DoneButton} disabled={viewOnly} onClick={onDone}>
      <FormattedMessage
        id="9F+GVy"
        description="Text on a button for marking something completed."
        defaultMessage="Done"
      />
    </button>
  );
}

function SecondaryRow({
  action,
  factionId,
  primaryCompleted,
}: {
  action: Action;
  factionId: FactionId;
  primaryCompleted: boolean;
}) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const state = useFactionSecondary(factionId);
  const set = (next: Secondary) =>
    dataUpdate(Events.MarkSecondaryEvent(factionId, next));

  return (
    <div className={styles.Row}>
      <div className={styles.RowHead}>
        <FactionLabel factionId={factionId} iconSize={30} layout="stacked" />
      </div>
      <SecondaryBody action={action} factionId={factionId} />
      <div className={styles.Choices}>
        <FactionSecondaryTimer
          factionId={factionId}
          active={primaryCompleted && state === "PENDING"}
          style={{
            width: "auto",
            fontSize: "1rem",
            color:
              primaryCompleted && state === "PENDING"
                ? "var(--foreground-color)"
                : "var(--passed-text)",
          }}
        />
        <button
          className={`${styles.Choice} ${state === "DONE" ? styles.on : ""}`}
          aria-pressed={state === "DONE"}
          disabled={viewOnly}
          onClick={() => set(state === "DONE" ? "PENDING" : "DONE")}
        >
          <FormattedMessage
            id="9F+GVy"
            description="Text on a button for marking something completed."
            defaultMessage="Done"
          />
        </button>
        <button
          className={`${styles.Choice} ${state === "SKIPPED" ? styles.on : ""}`}
          aria-pressed={state === "SKIPPED"}
          disabled={viewOnly}
          onClick={() => set(state === "SKIPPED" ? "PENDING" : "SKIPPED")}
        >
          <FormattedMessage
            id="+elobu"
            description="Text on a button that skips the viewing player's strategy card secondary."
            defaultMessage="Skip"
          />
        </button>
      </div>
    </div>
  );
}

// The active player's strategy card: a primary card with a real Done button,
// and one secondary card with a row per other player. Same events as the main
// screen's panels.
export default function StrategyPanels({
  factionId,
  action,
}: {
  factionId: FactionId;
  action: Action;
}) {
  const dataUpdate = useDataUpdate();
  const currentTurn = useCurrentTurn();
  const card = useStrategyCards()[action as StrategyCardId];
  const orderedFactionIds = useOrderedFactionIds(
    "SPEAKER",
    undefined,
    factionId,
  );
  const primaryCompleted = isPrimaryComplete(currentTurn);
  const others = orderedFactionIds.filter((id) => id !== factionId);

  const head = (message: ReactNode) => (
    <span className={styles.Head}>
      {card ? <StrategyCardMini number={strategyCardNumber(card)} height={32} /> : null}
      {message}
    </span>
  );
  const body = <PrimaryBody action={action} factionId={factionId} />;

  return (
    <>
      <Card
        label={head(
          <FormattedMessage
            id="fwxVVe"
            description="The main ability for a strategy card, including the card name."
            defaultMessage="{cardName} Primary"
            values={{ cardName: card?.name }}
          />,
        )}
        innerStyle={{ gap: "0.625rem", padding: "0.25rem" }}
      >
        {body}
        <Done
          done={primaryCompleted}
          onDone={() => dataUpdate(Events.MarkPrimaryEvent(true))}
          onUndo={() => dataUpdate(Events.MarkPrimaryEvent(false))}
        />
      </Card>
      {others.length > 0 ? (
        <Card
          label={head(
            <FormattedMessage
              id="RnB2IL"
              description="The secondary ability for a strategy card, including the card name."
              defaultMessage="{cardName} Secondary"
              values={{ cardName: card?.name }}
            />,
          )}
          innerStyle={{ gap: "0.5rem", padding: "0.25rem" }}
        >
          {others.map((id) => (
            <SecondaryRow
              key={id}
              action={action}
              factionId={id}
              primaryCompleted={primaryCompleted}
            />
          ))}
        </Card>
      ) : null}
    </>
  );
}
