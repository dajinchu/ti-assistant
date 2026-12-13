import { FormattedMessage } from "react-intl";
import {
  useCurrentTurn,
  useOptions,
  usePlanets,
  useRelics,
  useViewOnly,
} from "../../context/dataHooks";
import { getClaimedPlanets, getGainedRelic } from "../../util/actionLog";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import { Optional } from "../../util/types/types";
import GainRelic from "../Actions/GainRelic";
import { ClaimedPlanetRow } from "../ClaimPlanetsSection/ClaimPlanetsSection";
import Conditional from "../Conditional/Conditional";
import { PickerSheet } from "../PickerSheet/PickerSheet";
import { rem } from "../../util/util";

// What exploring a frontier token can produce that the app records: a relic,
// or the Mirage. `collapsible` (phone): one "Explore Frontier" row that opens
// a sheet of what was found, instead of two bare buttons.
export default function FrontierExploration({
  factionId,
  collapsible = false,
}: {
  factionId: FactionId;
  collapsible?: boolean;
}) {
  const options = useOptions();
  const relics = useRelics();
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const planets = usePlanets();
  const viewOnly = useViewOnly();

  const gainedRelic = getGainedRelic(currentTurn);
  const claimedPlanets = getClaimedPlanets(currentTurn, factionId);
  const mirageClaimed: Optional<ClaimPlanetEvent> = claimedPlanets.reduce(
    (event, planet) => {
      if (planet.planet === "Mirage") {
        return planet;
      }
      return event;
    },
    undefined as Optional<ClaimPlanetEvent>,
  );
  const mirage = planets["Mirage"];

  if (mirageClaimed) {
    return <ClaimedPlanetRow event={mirageClaimed} />;
  }

  const mirageFound = mirage?.owner;
  if (collapsible && !gainedRelic) {
    const found: { id: string; label: string }[] = [];
    if (!mirageFound && !options.hide?.includes("PLANETS")) {
      found.push({ id: "Mirage", label: "Mirage" });
    }
    if (!options.hide?.includes("RELICS")) {
      Object.values(relics)
        .filter((relic) => !relic.owner)
        .sort((a, b) => a.name.localeCompare(b.name))
        .forEach((relic) => found.push({ id: relic.id, label: relic.name }));
    }
    if (found.length === 0) {
      return null;
    }
    return (
      <PickerSheet
        label={
          <FormattedMessage
            id="neonExploreFrontier"
            description="Button on the tactical action that reveals what exploring a frontier token can produce (a relic or the Mirage)."
            defaultMessage="Explore Frontier"
          />
        }
        items={found}
        onSelect={(id) =>
          id === "Mirage"
            ? dataUpdate(Events.ClaimPlanetEvent(factionId, "Mirage"))
            : dataUpdate(Events.GainRelicEvent(factionId, id as RelicId))
        }
        disabled={viewOnly}
      />
    );
  }
  return (
    <div className="flexRow" style={{ width: "100%", fontSize: rem(14) }}>
      <GainRelic factionId={factionId} />
      <Conditional appSection="PLANETS">
        {!mirageFound && !gainedRelic ? (
          <button
            className="outline"
            onClick={() => {
              dataUpdate(Events.ClaimPlanetEvent(factionId, "Mirage"));
            }}
            disabled={viewOnly}
          >
            <FormattedMessage
              id="iFF5UN"
              description="Text on a button that allows a player to claim a planet."
              defaultMessage="Claim {planet}"
              values={{ planet: "Mirage" }}
            />
          </button>
        ) : null}
      </Conditional>
    </div>
  );
}
