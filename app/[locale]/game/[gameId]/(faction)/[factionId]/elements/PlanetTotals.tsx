import InfluenceSVG from "../../../../../../../src/icons/planets/Influence";
import ResourcesSVG from "../../../../../../../src/icons/planets/Resources";
import styles from "./Lists.module.scss";

// Total resources and influence, drawn with the game's own symbols.
export default function PlanetTotals({
  resources,
  influence,
  compact,
}: {
  resources: number;
  influence: number;
  compact?: boolean;
}) {
  return (
    <span className={`${styles.Totals} ${compact ? styles.compact : ""}`}>
      <span className={styles.TotalSymbol}>
        <ResourcesSVG resources={resources} />
      </span>
      <span className={styles.TotalSymbol}>
        <InfluenceSVG influence={influence} />
      </span>
    </span>
  );
}
