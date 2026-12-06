import React from "react";
import { useSelectedAction } from "../../../../../../../src/context/actionLogDataHooks";
import { useViewOnly } from "../../../../../../../src/context/dataHooks";
import { useFactionSecondary } from "../../../../../../../src/context/factionDataHooks";
import { useActiveFactionId } from "../../../../../../../src/context/gameDataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import GiveNotes from "./GiveNotes";
import TurnBanner from "./TurnBanner";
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
    const secondary = secondaryControls(factionId, selectedAction);
    return (
      <>
        <StrategyCardColumn activeFactionId={activeFactionId} inline />
        {secondary}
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

// Off-turn controls: secondaries, while a strategy card is being resolved.
function secondaryControls(
  factionId: FactionId,
  selectedAction: ReturnType<typeof useSelectedAction>,
) {
  switch (selectedAction) {
    case "Leadership":
    case "Diplomacy":
    case "Politics":
    case "Construction":
    case "Trade":
    case "Warfare":
    case "Technology":
    case "Imperial":
    case "Lux":
    case "Noctis":
    case "Aeterna":
    case "Amicus":
    case "Calamitas":
    case "Civitas":
    case "Magus":
    case "Tyrannus":
      return (
        <>
          <SecondaryCheck factionId={factionId} />
          <AdditionalActions
            factionId={factionId}
            style={{ width: "100%" }}
            secondaryOnly={true}
          />
        </>
      );
  }
  return null;
}

function SecondaryCheck({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const secondaryState = useFactionSecondary(factionId);
  const viewOnly = useViewOnly();
  return (
    <div className="flexRow">
      {secondaryState === "PENDING" ? (
        <React.Fragment>
          <button
            onClick={() => {
              dataUpdate(Events.MarkSecondaryEvent(factionId, "DONE"));
            }}
            disabled={viewOnly}
          >
            Mark Completed
          </button>
          <button
            onClick={() => {
              dataUpdate(Events.MarkSecondaryEvent(factionId, "SKIPPED"));
            }}
            disabled={viewOnly}
          >
            Skip
          </button>
        </React.Fragment>
      ) : (
        <button
          onClick={() => {
            dataUpdate(Events.MarkSecondaryEvent(factionId, "PENDING"));
          }}
          disabled={viewOnly}
        >
          Not Done Yet
        </button>
      )}
    </div>
  );
}
