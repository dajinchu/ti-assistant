import { useSelectedAction } from "../../../../../../../src/context/actionLogDataHooks";
import { useActiveFactionId } from "../../../../../../../src/context/gameDataHooks";
import CombatBanner from "./CombatBanner";
import GiveNotes from "./GiveNotes";
import SecondaryPrompt, { isStrategyCardAction } from "./SecondaryPrompt";
import StrategyPanels, { hasPhoneStrategyPanels } from "./StrategyPanels";
import TurnBanner from "./TurnBanner";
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
    // The secondary sits under the active player's card. Once passed, the
    // long initiative list replaces that card, so the prompt goes first.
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
            {prompt}
          </>
        )}
      </>
    );
  }

  return (
    <>
      <TurnBanner factionId={factionId} mine />
      <FactionActionButtons factionId={factionId} />
      <div
        className="flexColumn"
        style={{ width: "95%", alignItems: "flex-start" }}
      >
        {selectedAction && hasPhoneStrategyPanels(selectedAction, factionId) ? (
          <StrategyPanels factionId={factionId} action={selectedAction} />
        ) : (
          <AdditionalActions
            factionId={factionId}
            style={{ width: "100%", alignItems: "flex-start" }}
            primaryOnly={true}
          />
        )}
        <GiveNotes factionId={factionId} />
      </div>
      {/* End Turn lives in the bottom dock (FactionContent). */}
    </>
  );
}
