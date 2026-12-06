import { ReactNode, use, useState } from "react";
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

// The faction's whole planet list, collapsible so that it can stay out of the
// way of the turn controls above it.
export default function PlanetTab({
  factionId,
  defaultOpen,
  title,
}: {
  factionId: FactionId;
  defaultOpen: boolean;
  title?: ReactNode;
}) {
  const [chosen, setChosen] = useState<boolean | undefined>(undefined);
  const open = chosen ?? defaultOpen;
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
        <button
          className={styles.Disclosure}
          aria-expanded={open}
          onClick={() => setChosen(!open)}
        >
          <span className={`${styles.Chevron} ${open ? styles.open : ""}`}>
            &#x25B8;
          </span>
          <h3 className={styles.SectionTitle}>
            {title ?? (
              <FormattedMessage
                id="6k8RrD"
                description="Heading of a collapsible list of the planets controlled by the faction being viewed."
                defaultMessage="Your planets"
              />
            )}
          </h3>
          <span className={styles.Totals}>
            <span className={styles.Resources}>{totalResources}</span>
            <span className={styles.Influence}>{totalInfluence}</span>
          </span>
        </button>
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
      <div className={styles.Cards} hidden={!open}>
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
