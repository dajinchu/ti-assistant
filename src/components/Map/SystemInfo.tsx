import { use, useMemo } from "react";
import { DatabaseFnsContext } from "../../context/contexts";
import { Optional } from "../../util/types/types";
import styles from "./SystemInfo.module.scss";
import { getTilePlanets } from "./SystemTileArt";
import { systemAnomalies } from "./VectorSystemTile";

const WORMHOLE_LETTERS: Record<Wormhole, string> = {
  ALPHA: "α",
  BETA: "β",
  GAMMA: "γ",
  DELTA: "δ",
  EPSILON: "ε",
};

const SKIPS: Partial<Record<PlanetAttribute, string>> = {
  "red-skip": "Red",
  "yellow-skip": "Yellow",
  "blue-skip": "Blue",
  "green-skip": "Green",
};

function title(text: string) {
  return text.charAt(0) + text.slice(1).toLowerCase();
}

// What's on a system tile, shown while the pointer is over it: the number,
// its planets (resources / influence, traits, skips) and its anomalies and
// wormholes. Only on devices with a real pointer (see the stylesheet).
export default function SystemInfo({ systemNumber }: { systemNumber: string }) {
  const databaseFns = use(DatabaseFnsContext);
  const systems = databaseFns.getBaseValue("systems") as Optional<
    Partial<Record<string, BaseSystem>>
  >;
  const basePlanets = databaseFns.getBaseValue("planets");
  const planets = useMemo(
    () => getTilePlanets(systemNumber, systems ?? {}, basePlanets ?? {}),
    [systemNumber, systems, basePlanets],
  );
  if (systemNumber === "299" || systemNumber === "0") {
    return null;
  }
  const system = systems?.[systemNumber];
  const anomalies = systemAnomalies(systemNumber, system, planets.length)
    .filter((anomaly) => anomaly !== "UNKNOWN")
    .map(title);
  const wormholes = (system?.wormholes ?? []).map(
    (wormhole) => WORMHOLE_LETTERS[wormhole],
  );
  if (
    planets.length === 0 &&
    anomalies.length === 0 &&
    wormholes.length === 0 &&
    !system?.hyperlanes
  ) {
    return null;
  }

  return (
    <div className={styles.Info} aria-hidden>
      <div className={styles.Head}>
        <span className={styles.Num}>{systemNumber}</span>
        {anomalies.length > 0 ? (
          <span className={styles.Tags}>{anomalies.join(" · ")}</span>
        ) : null}
        {wormholes.length > 0 ? (
          <span className={styles.Wormholes}>{wormholes.join(" ")}</span>
        ) : null}
      </div>
      {planets.map((planet) => {
        const notes = [
          ...planet.types.map(title),
          ...planet.attributes.flatMap((attribute) => {
            const skip = SKIPS[attribute];
            if (skip) {
              return [`${skip} skip`];
            }
            if (attribute === "legendary") {
              return ["Legendary"];
            }
            return [];
          }),
        ];
        return (
          <div key={planet.id} className={styles.Planet}>
            <span className={styles.Name}>{planet.name}</span>
            <span className={styles.Res}>{planet.resources}</span>
            <span className={styles.Inf}>{planet.influence}</span>
            {notes.length > 0 ? (
              <span className={styles.Notes}>{notes.join(" · ")}</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
