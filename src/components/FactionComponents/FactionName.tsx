import { useFactionDisplayNameObject } from "../../context/factionDataHooks";
import styles from "./FactionName.module.scss";

// "Player - Faction". When space runs out the player name is shortened with an
// ellipsis and the faction stays whole.
export default function FactionName({ factionId }: { factionId: FactionId }) {
  const names = useFactionDisplayNameObject(factionId);

  if (!names.playerName) {
    return <>{names.name}</>;
  }

  return (
    <span className={styles.FactionName}>
      <span className={styles.Player}>{names.playerName}</span>
      <span className={styles.Faction}>&nbsp;- {names.shortName}</span>
    </span>
  );
}
