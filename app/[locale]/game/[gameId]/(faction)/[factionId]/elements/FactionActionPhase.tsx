import { useSelectedAction } from "../../../../../../../src/context/actionLogDataHooks";
import { useActiveFactionId } from "../../../../../../../src/context/gameDataHooks";
import CombatBanner from "./CombatBanner";
import GiveNotes from "./GiveNotes";
import SecondaryPrompt, { isStrategyCardAction } from "./SecondaryPrompt";
import StrategyPanels, { hasPhoneStrategyPanels } from "./StrategyPanels";
import TurnBanner from "./TurnBanner";
import InitiativeList from "./InitiativeList";
import WaitingCard from "./WaitingCard";
import { useActiveCombat } from "../../../../../../../src/context/dataHooks";
import { useIsFactionPassed } from "../../../../../../../src/context/factionDataHooks";
import { useCombatHelperAutoOpen } from "../../../../../../../src/components/CombatHelper/useCombatHelperAutoOpen";
import {
  AdditionalActions,
  FactionActionButtons,
  NextPlayerButtons,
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
  const combat = useActiveCombat();

  if (!activeFactionId) {
    return null;
  }

  if (factionId !== activeFactionId) {
    const secondary = isStrategyCardAction(selectedAction);
    return (
      <>
        {secondary && selectedAction ? (
          <SecondaryPrompt factionId={factionId} action={selectedAction} />
        ) : null}
        <CombatBanner factionId={factionId} />
        {/* The bottom strip already shows whose turn it is; this only adds
            what they are doing. */}
        {passed ? (
          <InitiativeList activeFactionId={activeFactionId} />
        ) : selectedAction || combat ? (
          <WaitingCard activeFactionId={activeFactionId} />
        ) : null}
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
      {selectedAction ? (
        <div className="flexRow" style={{ width: "100%" }}>
          <NextPlayerButtons activeFactionId={factionId} />
        </div>
      ) : null}
    </>
  );
}
