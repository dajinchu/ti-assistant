import { ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import GainCommandTokens from "../../../../../../../src/components/Actions/GainCCs";
import Card from "../../../../../../../src/components/Card/Card";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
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
import SecondaryRows from "../../../../../../../src/components/SecondaryRows/SecondaryRows";
import { useNewSpeaker } from "../../../../../../../src/context/actionLogDataHooks";
import { useOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import UndoSVG from "../../../../../../../src/icons/ui/Undo";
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

// Cards whose primary has choices on the phone (see PrimaryBody).
const PRIMARY_BODY_CARDS: Action[] = [
  "Leadership",
  "Lux",
  "Technology",
  "Politics",
  "Diplomacy",
  "Warfare",
  "Imperial",
];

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
      {card ? (
        <StrategyCardMini number={strategyCardNumber(card)} height={24} />
      ) : null}
      {message}
    </span>
  );
  // So the turn fits on one screen: a primary's choices fold away once it is
  // Done (undo brings them back), and the secondary row, whose timers only
  // start then, appears after it.
  const newSpeaker = useNewSpeaker();
  const hasBody = PRIMARY_BODY_CARDS.includes(action);
  // Politics can't end the turn without a new speaker, so its picker stays.
  const folded =
    primaryCompleted && !(action === "Politics" && !newSpeaker);
  const body =
    hasBody && !folded ? (
      <PrimaryBody action={action} factionId={factionId} />
    ) : null;
  const showSecondary = primaryCompleted || !hasBody;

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
      {others.length > 0 && showSecondary ? (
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
          <SecondaryRows
            factionIds={others}
            primaryCompleted={primaryCompleted}
            columns={3}
          />
        </Card>
      ) : null}
    </>
  );
}
