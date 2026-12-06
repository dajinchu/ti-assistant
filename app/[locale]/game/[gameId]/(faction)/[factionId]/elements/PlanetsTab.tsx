import { FormattedMessage } from "react-intl";
import { useCompleteOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import { FactionPlanetsBlock } from "./FactionPlanets";
import PlanetTab from "./PlanetTab";
import styles from "./Tabs.module.scss";

// Your planets, with every control, then everyone else's to look at.
export default function PlanetsTab({ factionId }: { factionId: FactionId }) {
  const order = useCompleteOrderedFactionIds("SPEAKER");
  return (
    <div className={styles.Stack}>
      <PlanetTab factionId={factionId} defaultOpen />
      <h3 className={styles.GroupTitle}>
        <FormattedMessage
          id="PwWX4L"
          description="Heading above the read-only planet lists of the other players."
          defaultMessage="Other Players' Planets"
        />
      </h3>
      {order
        .filter((id) => id !== factionId)
        .map((id) => (
          <FactionPlanetsBlock key={id} factionId={id} />
        ))}
    </div>
  );
}
