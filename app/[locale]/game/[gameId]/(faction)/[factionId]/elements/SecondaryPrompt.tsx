import { FormattedMessage, useIntl } from "react-intl";
import UndoSVG from "../../../../../../../src/icons/ui/Undo";
import {
  StrategyCardMini,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import {
  useStrategyCards,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useFactionSecondary } from "../../../../../../../src/context/factionDataHooks";
import { Optional } from "../../../../../../../src/util/types/types";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import TechResearchSection from "../../../../../../../src/components/TechResearchSection/TechResearchSection";
import StrategicActions from "../../../main/phase/action/StrategicActions/StrategicActions";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import NeonWindow from "./NeonWindow";
import SecondaryTable from "./SecondaryTable";
import styles from "./OffTurn.module.scss";

// Whether the selected action is a strategy card, whose secondary the other
// players may use.
export function isStrategyCardAction(action: Optional<Action>) {
  return !!action && !["Tactical", "Component", "Pass"].includes(action);
}

// The card's own secondary controls for one faction, where it has any.
function CardSecondary({
  factionId,
  action,
}: {
  factionId: FactionId;
  action: Action;
}) {
  switch (action) {
    case "Leadership":
    case "Lux":
      return (
        <StrategicActions.Leadership.Secondary factionId={factionId} bare />
      );
    case "Diplomacy":
      return <StrategicActions.Diplomacy.Secondary factionId={factionId} />;
    case "Noctis":
      return <StrategicActions.Noctis.Secondary factionId={factionId} bare />;
    case "Calamitas":
      return (
        <StrategicActions.Calamitas.Secondary factionId={factionId} bare />
      );
    case "Magus":
      return <StrategicActions.Magus.Secondary factionId={factionId} bare />;
    case "Aeterna":
      return <StrategicActions.Aeterna.Secondary factionId={factionId} bare />;
  }
  return null;
}

// The viewer's turn to use (or skip) the active player's secondary. Same
// events as the main screen's secondary toggles, as a prompt at the top of the
// Turn tab. Once answered it settles into a quiet row with a way back.
export default function SecondaryPrompt({
  factionId,
  action,
}: {
  factionId: FactionId;
  action: Action;
}) {
  const intl = useIntl();
  const dataUpdate = useDataUpdate();
  const secondaryState = useFactionSecondary(factionId);
  const viewOnly = useViewOnly();
  const card = useStrategyCards()[action as StrategyCardId];
  const pending = secondaryState === "PENDING";
  const undoLabel = intl.formatMessage({
    id: "pvqbdM",
    description:
      "Text on a button that undoes completing or skipping a strategy card secondary.",
    defaultMessage: "Not Done Yet",
  });

  return (
    <>
      <NeonWindow
        color={pending ? "var(--neon-cyan)" : "var(--neon-violet)"}
        label={
          <FormattedMessage
            id="neonYourSecondary"
            description="Phone: title of the window where the viewing player uses or skips another player's strategy card secondary."
            defaultMessage="Your secondary"
          />
        }
      >
        <div className={styles.PromptHead}>
          {card ? (
            <StrategyCardMini number={strategyCardNumber(card)} height={28} />
          ) : null}
          <FormattedMessage
            id="RnB2IL"
            description="The secondary ability for a strategy card, including the card name."
            defaultMessage="{cardName} Secondary"
            values={{ cardName: card?.name }}
          />
          {pending ? null : (
            <span className={styles.PromptState}>
              {secondaryState === "DONE" ? (
                <FormattedMessage
                  id="YaZIe9"
                  description="Shows the viewing player's strategy card secondary is completed."
                  defaultMessage="Completed"
                />
              ) : (
                <FormattedMessage
                  id="UbdHz9"
                  description="Shows the viewing player's strategy card secondary was skipped."
                  defaultMessage="Skipped"
                />
              )}
            </span>
          )}
          {pending ? null : (
            <button
              className={styles.PromptUndo}
              disabled={viewOnly}
              aria-label={undoLabel}
              title={undoLabel}
              onClick={() =>
                dataUpdate(Events.MarkSecondaryEvent(factionId, "PENDING"))
              }
            >
              <UndoSVG />
            </button>
          )}
        </div>
        {pending && card?.secondary ? (
          <div className={styles.PromptText}>
            <FormattedDescription description={card.secondary} />
          </div>
        ) : null}
        {action === "Technology" && factionId !== "Nekro Virus" ? (
          <Conditional appSection="TECHS">
            <TechResearchSection
              factionId={factionId}
              numTechs={factionId === "Universities of Jol-Nar" ? 2 : 1}
              hideWrapper
              phone
            />
          </Conditional>
        ) : null}
        <CardSecondary factionId={factionId} action={action} />
        {pending ? (
          <div className={styles.PromptButtons}>
            <button
              className={styles.Primary}
              disabled={viewOnly}
              onClick={() =>
                dataUpdate(Events.MarkSecondaryEvent(factionId, "DONE"))
              }
            >
              <FormattedMessage
                id="G4Btu5"
                description="Text on a button that marks the viewing player's strategy card secondary as completed."
                defaultMessage="Mark Completed"
              />
            </button>
            <button
              disabled={viewOnly}
              onClick={() =>
                dataUpdate(Events.MarkSecondaryEvent(factionId, "SKIPPED"))
              }
            >
              <FormattedMessage
                id="+elobu"
                description="Text on a button that skips the viewing player's strategy card secondary."
                defaultMessage="Skip"
              />
            </button>
          </div>
        ) : null}
      </NeonWindow>
      <SecondaryTable viewerId={factionId} />
    </>
  );
}
