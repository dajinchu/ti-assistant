import { FormattedMessage } from "react-intl";
import { useSelectedAction } from "../../../../../../../src/context/actionLogDataHooks";
import { useActiveFactionId } from "../../../../../../../src/context/gameDataHooks";
import CombatBanner from "./CombatBanner";
import GiveNotes from "./GiveNotes";
import SecondaryPrompt, { isStrategyCardAction } from "./SecondaryPrompt";
import StrategyPanels, { hasPhoneStrategyPanels } from "./StrategyPanels";
import TurnBanner from "./TurnBanner";
import NeonWindow from "./NeonWindow";
import turn from "./Turn.module.scss";
import InitiativeList from "./InitiativeList";
import WaitingCard from "./WaitingCard";
import { useIsFactionPassed } from "../../../../../../../src/context/factionDataHooks";
import { useCombatHelperAutoOpen } from "../../../../../../../src/components/CombatHelper/useCombatHelperAutoOpen";
import {
  AdditionalActions,
  FactionActionButtons,
} from "../../../main/phase/action/ActionPhase";

export default function FactionActionPhase({
  factionId,
}: {
  factionId: FactionId;
}) {
  useCombatHelperAutoOpen(factionId);
  const activeFactionId = useActiveFactionId();
  const selectedAction = useSelectedAction();
  const passed = useIsFactionPassed(factionId);

  if (!activeFactionId) {
    return null;
  }

  if (factionId !== activeFactionId) {
    const prompt =
      isStrategyCardAction(selectedAction) && selectedAction ? (
        <SecondaryPrompt factionId={factionId} action={selectedAction} />
      ) : null;
    // The secondary sits under the active player's card, the round's order
    // under that. Once passed, the list replaces the card and the prompt
    // goes first.
    return (
      <>
        <CombatBanner factionId={factionId} />
        {passed ? (
          <>
            {prompt}
            <InitiativeList activeFactionId={activeFactionId} />
          </>
        ) : (
          <>
            <WaitingCard activeFactionId={activeFactionId} />
            {/* The round's order fills the wait; during a strategy card the
                secondary's own table already lists everyone. */}
            {prompt ?? (
              <InitiativeList
                activeFactionId={activeFactionId}
                showTime={false}
              />
            )}
          </>
        )}
      </>
    );
  }

  const panels =
    !!selectedAction && hasPhoneStrategyPanels(selectedAction, factionId);
  // Tactical: the steps as a 2x2 grid of big tiles, Give as the last tile.
  const tiles = selectedAction === "Tactical";

  return (
    <>
      <TurnBanner factionId={factionId} mine />
      {selectedAction ? (
        <div className={turn.Modes} data-ctx="modes">
          <FactionActionButtons factionId={factionId} />
        </div>
      ) : (
        // Nothing picked yet: the choice is the turn's one job, so it gets
        // a window in the act colour; once picked it folds into one line.
        <NeonWindow
          label={
            <FormattedMessage
              id="neonActionWindow"
              description="Title of the phone window where the player picks which kind of action to take this turn."
              defaultMessage="Action"
            />
          }
          color="var(--neon-cyan)"
          compact
        >
          <div className={turn.Modes} data-ctx="modes">
            <FactionActionButtons factionId={factionId} />
          </div>
        </NeonWindow>
      )}
      <div
        className={tiles ? turn.Tiles : turn.Steps}
        data-ctx={tiles ? "tiles" : "steps"}
      >
        {selectedAction && panels ? (
          <StrategyPanels factionId={factionId} action={selectedAction} />
        ) : (
          <AdditionalActions
            factionId={factionId}
            style={{ width: "100%", alignItems: "flex-start" }}
            primaryOnly={true}
          />
        )}
        {/* Give is the same one-line strip in every mode. */}
        <GiveNotes factionId={factionId} />
      </div>
      {/* End Turn lives in the bottom dock (FactionContent). */}
    </>
  );
}
