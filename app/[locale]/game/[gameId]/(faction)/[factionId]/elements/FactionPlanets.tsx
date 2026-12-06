import { CSSProperties, useState } from "react";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import PlanetRow from "../../../../../../../src/components/PlanetRow/PlanetRow";
import {
  useAttachments,
  usePlanets,
} from "../../../../../../../src/context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import {
  applyAllPlanetAttachments,
  filterToClaimedPlanets,
} from "../../../../../../../src/util/planets";
import lists from "./Lists.module.scss";
import styles from "./Tabs.module.scss";

export function useFactionPlanets(factionId: FactionId) {
  const attachments = useAttachments();
  const planets = usePlanets();
  const updated = applyAllPlanetAttachments(
    filterToClaimedPlanets(planets, factionId),
    attachments,
  );
  let resources = 0;
  let influence = 0;
  for (const planet of updated) {
    resources += planet.resources;
    influence += planet.influence;
  }
  return { planets: updated, resources, influence };
}

// Another faction's planets: look, do not touch. Playing as that faction is
// how its planets get edited.
export function ReadOnlyPlanetCards({ factionId }: { factionId: FactionId }) {
  const { planets } = useFactionPlanets(factionId);
  return (
    <div className={lists.Cards}>
      {planets.map((planet) => (
        <div key={planet.id} className={lists.Card}>
          <PlanetRow
            factionId={factionId}
            planet={planet}
            opts={{ hideAttachButton: true }}
          />
        </div>
      ))}
    </div>
  );
}

// A collapsible per-faction block of read-only planets.
export function FactionPlanetsBlock({
  factionId,
  defaultOpen = false,
}: {
  factionId: FactionId;
  defaultOpen?: boolean;
}) {
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const { planets, resources, influence } = useFactionPlanets(factionId);
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section
      className={styles.Block}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <button
        className={lists.Disclosure}
        style={{ width: "100%" }}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className={`${lists.Chevron} ${open ? lists.open : ""}`}>
          &#x25B8;
        </span>
        <FactionIcon factionId={factionId} size={26} />
        <span className={styles.BlockTitle}>
          {names.playerName ? `${names.playerName} · ` : ""}
          <span className={styles.FactionWord}>{names.name}</span>
        </span>
        <span className={lists.Totals}>
          <span className={lists.Resources}>{resources}</span>
          <span className={lists.Influence}>{influence}</span>
        </span>
      </button>
      {open && planets.length > 0 ? (
        <div style={{ paddingTop: "0.5rem" }}>
          <ReadOnlyPlanetCards factionId={factionId} />
        </div>
      ) : null}
    </section>
  );
}
