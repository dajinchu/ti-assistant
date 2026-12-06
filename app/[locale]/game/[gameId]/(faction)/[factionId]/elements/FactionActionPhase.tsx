import { useSelectedAction } from "../../../../../../../src/context/actionLogDataHooks";
import { useActiveFactionId } from "../../../../../../../src/context/gameDataHooks";
import CombatBanner from "./CombatBanner";
import GiveNotes from "./GiveNotes";
import styles from "./OffTurn.module.scss";
import SecondaryPrompt, { isStrategyCardAction } from "./SecondaryPrompt";
import TurnBanner from "./TurnBanner";
import WaitingCard from "./WaitingCard";
import { useCombatHelperAutoOpen } from "../../../../../../../src/components/CombatHelper/useCombatHelperAutoOpen";
import {
  AdditionalActions,
  FactionActionButtons,
  NextPlayerButtons,
  StrategyCardColumn,
} from "../../../main/phase/action/ActionPhase";

export default function FactionActionPhase({
  factionId,
}: {
  factionId: FactionId;
}) {
  useCombatHelperAutoOpen(factionId);
  const activeFactionId = useActiveFactionId();
  const selectedAction = useSelectedAction();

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
        <WaitingCard factionId={factionId} activeFactionId={activeFactionId} />
        <div style={{ width: "95%" }}>
          <GiveNotes factionId={factionId} onlyTo={activeFactionId} />
        </div>
        {secondary && selectedAction !== "Technology" ? (
          <AdditionalActions
            factionId={factionId}
            style={{ width: "100%" }}
            secondaryOnly={true}
          />
        ) : null}
        <div className={styles.Rail}>
          <StrategyCardColumn activeFactionId={activeFactionId} inline small />
        </div>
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
        <AdditionalActions
          factionId={factionId}
          style={{ width: "100%", alignItems: "flex-start" }}
          primaryOnly={true}
        />
      </div>
      <div style={{ width: "95%" }}>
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
