import Image from "next/image";
import { use, useMemo } from "react";
import { DatabaseFnsContext, SettingsContext } from "../../context/contexts";
import { MapTiles } from "../../util/settings";
import { Optional } from "../../util/types/types";
import { rem } from "../../util/util";
import VectorSystemTile, { TilePlanet } from "./VectorSystemTile";

// Which tile art the map draws, a device preference (Settings → Map tiles).
export function useMapTiles(): MapTiles {
  const { settings } = use(SettingsContext);
  return settings["map-tiles"] ?? "VECTOR";
}

export function getTilePlanets(
  systemNumber: string,
  systems: Partial<Record<string, BaseSystem>>,
  planets: Partial<Record<PlanetId, BasePlanet>>,
): TilePlanet[] {
  // The system lists its planets (some planets don't name their system).
  const listed = systems[systemNumber === "112" ? "18" : systemNumber]?.planets;
  if (listed) {
    return listed
      .map((planetId) => planets[planetId])
      .filter((planet): planet is BasePlanet => !!planet);
  }
  return Object.values(planets).filter(
    (planet) => planet.system !== undefined && `${planet.system}` === systemNumber,
  );
}

// The picture of one system tile: vector line art by default, or the printed
// tile artwork. systemNumber is the bare tile id (no rotation prefix/suffix).
export default function SystemTileArt({
  systemNumber,
  className,
  priority,
}: {
  systemNumber: string;
  className?: string;
  priority?: boolean;
}) {
  const mapTiles = useMapTiles();
  const databaseFns = use(DatabaseFnsContext);
  const baseSystems = databaseFns.getBaseValue("systems") as Optional<
    Partial<Record<string, BaseSystem>>
  >;
  const basePlanets = databaseFns.getBaseValue("planets");

  const planets = useMemo(
    () => getTilePlanets(systemNumber, baseSystems ?? {}, basePlanets ?? {}),
    [systemNumber, baseSystems, basePlanets],
  );

  if (mapTiles === "ARTWORK") {
    return (
      <Image
        className={className}
        src={`/images/systems/ST_${systemNumber}.png`}
        alt={`System ${systemNumber} Tile`}
        sizes={rem(256)}
        fill
        style={{ objectFit: "contain" }}
        priority={priority}
      />
    );
  }

  const system = baseSystems?.[systemNumber];
  const tile = (
    <VectorSystemTile
      systemId={systemNumber}
      system={system}
      planets={planets}
    />
  );
  if (className) {
    return (
      <div className={className} style={{ position: "absolute", inset: 0 }}>
        {tile}
      </div>
    );
  }
  return tile;
}
