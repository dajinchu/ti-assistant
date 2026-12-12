import { useViewOnly } from "../../../context/dataHooks";
import { useFactionColors } from "../../../context/factionDataHooks";
import { useOrderedFactionIds } from "../../../context/gameDataHooks";
import { useObjective } from "../../../context/objectiveDataHooks";
import { useDataUpdate } from "../../../util/api/dataUpdate";
import { Events } from "../../../util/api/events";
import { rem } from "../../../util/util";
import FactionSelectRadialMenu from "../../FactionSelectRadialMenu/FactionSelectRadialMenu";
import CustodiansSVG from "../../../icons/ui/Custodians";

export default function CustodiansToken() {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const orderedFactionIds = useOrderedFactionIds("MAP");
  const custodiansToken = useObjective("Custodians Token");
  const custodiansScorerId = (custodiansToken?.scorers ?? [])[0];
  const colors = useFactionColors(custodiansScorerId ?? "Vuil'raith Cabal");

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
      <CustodiansSVG />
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
          selectedFaction={custodiansScorerId}
          onSelect={(factionId) => {
            if (custodiansScorerId) {
              dataUpdate(
                Events.UnscoreObjectiveEvent(
                  custodiansScorerId,
                  "Custodians Token",
                ),
              );
            }
            if (factionId) {
              dataUpdate(
                Events.ScoreObjectiveEvent(factionId, "Custodians Token"),
              );
            }
          }}
          borderColor={custodiansScorerId ? colors.border : undefined}
          viewOnly={viewOnly}
        />
      </div>
    </div>
  );
}
