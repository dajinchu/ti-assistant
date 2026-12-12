import { useOptions, useViewOnly } from "../../../context/dataHooks";
import { useAllFactionColors } from "../../../context/factionDataHooks";
import { useOrderedFactionIds } from "../../../context/gameDataHooks";
import { useObjective } from "../../../context/objectiveDataHooks";
import { useDataUpdate } from "../../../util/api/dataUpdate";
import { Events } from "../../../util/api/events";
import { rem } from "../../../util/util";
import FactionSelectRadialMenu from "../../FactionSelectRadialMenu/FactionSelectRadialMenu";
import StyxSVG from "../../../icons/ui/Styx";

export default function Styx() {
  const dataUpdate = useDataUpdate();
  const factionColors = useAllFactionColors();
  const options = useOptions();
  const orderedFactionIds = useOrderedFactionIds("MAP");
  const styx = useObjective("Styx");
  const viewOnly = useViewOnly();

  if (!options.expansions.includes("THUNDERS EDGE") || !styx) {
    return null;
  }

  const styxScorerId = (styx.scorers ?? [])[0];

  return (
    <div
      className="flexRow"
      style={{
        position: "relative",
        alignItems: "flex-start",
        width: rem(72),
        height: rem(72),
      }}
    >
      <StyxSVG />
      <div
        className="flexRow"
        style={{
          position: "absolute",
          marginLeft: "72%",
          marginTop: "44%",
        }}
      >
        <FactionSelectRadialMenu
          factions={orderedFactionIds}
          selectedFaction={styxScorerId}
          onSelect={(factionId) => {
            if (styxScorerId) {
              dataUpdate(Events.UnscoreObjectiveEvent(styxScorerId, "Styx"));
            }
            if (factionId) {
              dataUpdate(Events.ScoreObjectiveEvent(factionId, "Styx"));
            }
          }}
          borderColor={
            styxScorerId ? factionColors[styxScorerId]?.border : undefined
          }
          viewOnly={viewOnly}
        />
      </div>
    </div>
  );
}
