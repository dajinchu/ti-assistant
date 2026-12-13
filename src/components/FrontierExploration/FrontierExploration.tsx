import { useState } from "react";
import { FormattedMessage } from "react-intl";
import {
  useCurrentTurn,
  usePlanets,
  useViewOnly,
} from "../../context/dataHooks";
import { getClaimedPlanets, getGainedRelic } from "../../util/actionLog";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import { Optional } from "../../util/types/types";
import GainRelic from "../Actions/GainRelic";
import { ClaimedPlanetRow } from "../ClaimPlanetsSection/ClaimPlanetsSection";
import Conditional from "../Conditional/Conditional";
import { rem } from "../../util/util";

// What exploring a frontier token can produce that the app records: a relic,
// or the Mirage. `collapsible` (phone) hides both behind one Explore button so
// the row doesn't read as two unexplained actions.
export default function FrontierExploration({
  factionId,
  collapsible = false,
}: {
  factionId: FactionId;
  collapsible?: boolean;
}) {
  const [open, setOpen] = useState(false);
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
  if (collapsible && !open && !gainedRelic) {
    return (
      <button
        className="outline"
        data-part="explore-frontier"
        onClick={() => setOpen(true)}
        disabled={viewOnly}
      >
        <FormattedMessage
          id="neonExploreFrontier"
          description="Button on the tactical action that reveals what exploring a frontier token can produce (a relic or the Mirage)."
          defaultMessage="Explore Frontier"
        />
      </button>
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
