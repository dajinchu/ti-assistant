import { use } from "react";
import { FormattedMessage } from "react-intl";
import { AddPlanetList } from "../../../../../../../src/AddPlanetList";
import { ModalContent } from "../../../../../../../src/components/Modal/Modal";
import PlanetRow from "../../../../../../../src/components/PlanetRow/PlanetRow";
import { ModalContext } from "../../../../../../../src/context/contexts";
import {
  useAttachments,
  useGameId,
  usePlanets,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import {
  applyAllPlanetAttachments,
  filterToClaimedPlanets,
} from "../../../../../../../src/util/planets";
import styles from "./Lists.module.scss";

export default function PlanetTab({ factionId }: { factionId: FactionId }) {
  const attachments = useAttachments();
  const dataUpdate = useDataUpdate();
  const gameId = useGameId();
  const planets = usePlanets();
  const viewOnly = useViewOnly();
  const { openModal } = use(ModalContext);

  const claimedPlanets = filterToClaimedPlanets(planets, factionId);
  const updatedPlanets = applyAllPlanetAttachments(claimedPlanets, attachments);

  let totalResources = 0;
  let totalInfluence = 0;
  for (const planet of updatedPlanets) {
    totalResources += planet.resources;
    totalInfluence += planet.influence;
  }

  return (
    <div className={styles.Section}>
      <div className={styles.SectionHead}>
        <h3 className={styles.SectionTitle}>
          <FormattedMessage
            id="1fNqTf"
            description="Planets."
            defaultMessage="Planets"
          />
        </h3>
        <div className={styles.Totals}>
          <span className={styles.Resources}>{totalResources}</span>
          <span className={styles.Influence}>{totalInfluence}</span>
        </div>
        <button
          className={styles.HeadAction}
          onClick={() =>
            openModal(
              <ModalContent
                title={
                  <FormattedMessage
                    id="PrGqwQ"
                    description="Label for adding a planet."
                    defaultMessage="Add Planet"
                  />
                }
              >
                <AddPlanetList
                  factionId={factionId}
                  planets={planets}
                  addPlanet={(planetId) =>
                    dataUpdate(Events.ClaimPlanetEvent(factionId, planetId))
                  }
                />
              </ModalContent>,
            )
          }
          disabled={viewOnly}
        >
          <FormattedMessage
            id="PrGqwQ"
            description="Label for adding a planet."
            defaultMessage="Add Planet"
          />
        </button>
      </div>
      <div className={styles.Cards}>
        {updatedPlanets.map((planet) => {
          return (
            <div key={planet.id} className={styles.Card}>
              <PlanetRow
                factionId={factionId}
                planet={planet}
                removePlanet={(planetId) =>
                  dataUpdate(Events.UnclaimPlanetEvent(factionId, planetId))
                }
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
