import { CSSProperties, ReactNode } from "react";
import { Optional } from "../../util/types/types";
import styles from "./VectorSystemTile.module.scss";

// A system tile drawn as vector line art (DESIGN.md §3): a schematic,
// instrument-style chart of the system rather than the printed tile art.
// Everything is stroked (fill="none") at a beam width; text is the only fill.
//
// Geometry: the same flat-topped hexagon as EmptyHex (viewBox -1 -1 102 88.6).
// Planets sit where PlanetOverlay puts its markers: a marker is centred at
// (50%, 50%) of the tile plus half of planet.position (as a percentage of the
// tile width), so in viewBox units the centre is 50 + 0.51x, 43.3 + 0.51y.

const VIEW_W = 102;
const CX = 50;
const CY = 43.3;
const SQRT3 = Math.sqrt(3);
const POS_SCALE = VIEW_W / 200;

export type AnomalyKind =
  | "GRAVITY RIFT"
  | "NEBULA"
  | "SUPERNOVA"
  | "ASTEROID FIELD"
  | "ENTROPIC SCAR";

// Anomaly kinds for systems whose kind isn't in the system data. Red-backed
// systems listed with [] are empty space. Unlisted red systems without planets
// draw as a generic anomaly.
const ANOMALIES: Record<string, AnomalyKind[]> = {
  // Base game
  "41": ["GRAVITY RIFT"],
  "42": ["NEBULA"],
  "43": ["SUPERNOVA"],
  "44": ["ASTEROID FIELD"],
  "45": ["ASTEROID FIELD"],
  "39": [],
  "40": [],
  "46": [],
  "47": [],
  "48": [],
  "49": [],
  "50": [],
  // Prophecy of Kings
  "67": ["GRAVITY RIFT"],
  "68": ["NEBULA"],
  "77": [],
  "78": [],
  "79": ["ASTEROID FIELD"],
  "80": ["SUPERNOVA"],
  "81": ["SUPERNOVA"],
  // Thunder's Edge
  "94": [],
  "113": ["GRAVITY RIFT"],
  "114": ["ENTROPIC SCAR"],
  "115": ["ASTEROID FIELD"],
  "116": ["ENTROPIC SCAR"],
  "117": ["GRAVITY RIFT", "ASTEROID FIELD"],
  // Discordant Stars
  "1011": [],
  "4269": ["NEBULA"],
  "4270": [],
  "4271": [],
  "4272": ["NEBULA"],
  "4273": ["ASTEROID FIELD"],
  "4274": ["GRAVITY RIFT", "ASTEROID FIELD"],
  "4275": ["GRAVITY RIFT"],
  "4276": ["SUPERNOVA"],
};

// Faction systems without a home planet to read the faction from.
const SYSTEM_FACTIONS: Record<string, FactionId> = {
  "17": "Ghosts of Creuss",
  "94": "Crimson Rebellion",
  "1011": "Ghoti Wayfarers",
};

const WORMHOLE_LETTERS: Record<Wormhole, string> = {
  ALPHA: "α",
  BETA: "β",
  GAMMA: "γ",
  DELTA: "δ",
  EPSILON: "ε",
};

const DIRECTION_POINTS: Record<Direction, Point> = {
  UP: [50, 0],
  "TOP RIGHT": [87.5, 21.65],
  "BOTTOM RIGHT": [87.5, 64.95],
  DOWN: [50, 86.6],
  "BOTTOM LEFT": [12.5, 64.95],
  "TOP LEFT": [12.5, 21.65],
};

type Point = [number, number];

// Every stroked shape keeps its beam width at any tile size.
const NS = { vectorEffect: "non-scaling-stroke" } as const;

export interface TilePlanet {
  id: PlanetId;
  name: string;
  position?: { x: number; y: number };
  resources: number;
  influence: number;
  types: PlanetType[];
  attributes: PlanetAttribute[];
  faction?: FactionId;
}

interface Occupant {
  x: number;
  y: number;
  r: number;
}

function hexPoints(cx: number, cy: number, r: number) {
  const points: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    points.push(
      `${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`,
    );
  }
  return points.join(" ");
}

// Vertical beam sweeps (the neon.raster shading) clipped to a hexagon.
function hatchPath(cx: number, cy: number, r: number, step: number) {
  let d = "";
  for (let x = cx - r + step / 2; x < cx + r; x += step) {
    const dx = Math.abs(x - cx);
    const half = dx <= r / 2 ? (r * SQRT3) / 2 : SQRT3 * (r - dx);
    if (half < 1) {
      continue;
    }
    d += `M${x.toFixed(2)} ${(cy - half).toFixed(2)}V${(cy + half).toFixed(2)}`;
  }
  return d;
}

function distance(a: Point, b: Occupant) {
  return Math.hypot(a[0] - b.x, a[1] - b.y) - b.r;
}

// Picks the first preferred spot with room for a shape of radius r, or the
// roomiest spot if none has enough.
function pickSpot(candidates: Point[], occupants: Occupant[], r: number) {
  let best = candidates[0] ?? [CX, CY];
  let bestScore = -Infinity;
  for (const candidate of candidates) {
    const score = Math.min(
      Infinity,
      ...occupants.map((occupant) => distance(candidate, occupant)),
    );
    if (score >= r + 2) {
      return candidate;
    }
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best;
}

const WORMHOLE_SPOTS: Point[] = [
  [CX, CY],
  [64, 62],
  [36, 62],
  [70, 43.3],
  [30, 43.3],
  [64, 24],
  [36, 24],
  [50, 70],
  [50, 16],
];
const EMBLEM_SPOTS: Point[] = [
  [27, 64],
  [73, 64],
  [50, 71],
  [27, 22],
  [73, 22],
  [CX, CY],
];
const GLYPH_SPOTS: Point[] = [
  [CX, CY],
  [62, 62],
  [36, 62],
  [70, 40],
  [30, 40],
  [64, 24],
  [36, 24],
];

function planetRadius(planet: TilePlanet, mecatol: boolean) {
  if (mecatol) {
    return 15;
  }
  const value = Math.min(planet.resources + planet.influence, 7);
  return 8.5 + value * 0.45;
}

function typeHue(type: PlanetType) {
  switch (type) {
    case "CULTURAL":
      return "var(--vt-cultural)";
    case "HAZARDOUS":
      return "var(--vt-hazardous)";
    case "INDUSTRIAL":
      return "var(--vt-industrial)";
  }
}

const SKIP_HUES: Partial<Record<PlanetAttribute, string>> = {
  "red-skip": "var(--red-tech-color)",
  "blue-skip": "var(--blue-tech-color)",
  "green-skip": "var(--green-tech-color)",
  "yellow-skip": "var(--yellow-tech-color)",
};

function Planet({
  planet,
  x,
  y,
  r,
  home,
  mecatol,
}: {
  planet: TilePlanet;
  x: number;
  y: number;
  r: number;
  home: boolean;
  mecatol: boolean;
}) {
  const station = planet.attributes.includes("space-station");
  const legendary = planet.attributes.includes("legendary");
  const [first, second] = planet.types;
  const hue = first
    ? typeHue(first)
    : home
      ? "var(--vt-hue)"
      : mecatol
        ? "var(--neon-gold)"
        : "var(--neon-ink)";

  let body: ReactNode;
  if (station) {
    const s = r * 0.95;
    body = (
      <polygon
        {...NS}
        className={styles.Body}
        style={{ stroke: hue }}
        points={`${x},${y - s} ${x + s},${y} ${x},${y + s} ${x - s},${y}`}
      />
    );
  } else if (first && second) {
    // Two traits: each half of the ring in its own colour.
    body = (
      <>
        <path
          {...NS}
          className={styles.Body}
          style={{ stroke: typeHue(first) }}
          d={`M${x} ${y - r}A${r} ${r} 0 0 0 ${x} ${y + r}`}
        />
        <path
          {...NS}
          className={styles.Body}
          style={{ stroke: typeHue(second) }}
          d={`M${x} ${y + r}A${r} ${r} 0 0 0 ${x} ${y - r}`}
        />
      </>
    );
  } else {
    body = (
      <circle
        {...NS}
        className={styles.Body}
        style={{ stroke: hue }}
        cx={x}
        cy={y}
        r={r}
      />
    );
  }

  const skips = Array.from(
    new Set(planet.attributes.filter((attribute) => SKIP_HUES[attribute])),
  );

  const fontSize = Math.min(7.5, r * 0.78);
  const dx = fontSize * 0.42;
  return (
    <g className={styles.Planet}>
      {body}
      {mecatol ? (
        <circle
          {...NS}
          className={styles.Ring}
          style={{ stroke: "var(--neon-gold)" }}
          cx={x}
          cy={y}
          r={r + 3}
        />
      ) : null}
      {legendary ? (
        <>
          <circle
            {...NS}
            className={styles.Legend}
            cx={x}
            cy={y}
            r={r + 2.6}
          />
          <path
            {...NS}
            className={styles.LegendStar}
            d={starPath(x - (r + 2.6) * 0.7071, y - (r + 2.6) * 0.7071, 3.4)}
          />
        </>
      ) : null}
      {skips.map((skip, index) => {
        const angle = -Math.PI / 4 + index * (Math.PI / 7);
        const sx = x + Math.cos(angle) * r;
        const sy = y + Math.sin(angle) * r;
        const s = 2.4;
        return (
          <polygon
            key={skip}
            {...NS}
            className={styles.Skip}
            style={{ stroke: SKIP_HUES[skip] }}
            points={`${sx},${sy - s} ${sx + s},${sy} ${sx},${sy + s} ${sx - s},${sy}`}
          />
        );
      })}
      <g className={styles.Values} style={{ fontSize }}>
        <text className={styles.Res} x={x - dx} y={y} textAnchor="middle">
          {planet.resources}
        </text>
        <text className={styles.Inf} x={x + dx} y={y} textAnchor="middle">
          {planet.influence}
        </text>
      </g>
      <text
        className={styles.Name}
        x={x}
        y={y + r + (mecatol ? 8.4 : legendary ? 7.6 : 5.2)}
        textAnchor="middle"
      >
        {planet.name}
      </text>
    </g>
  );
}

function starPath(x: number, y: number, s: number) {
  // A four-point star with pinched sides.
  const k = s * 0.28;
  return `M${x} ${y - s}L${x + k} ${y - k}L${x + s} ${y}L${x + k} ${y + k}L${x} ${y + s}L${x - k} ${y + k}L${x - s} ${y}L${x - k} ${y - k}Z`;
}

function WormholeMark({
  wormhole,
  x,
  y,
  r,
}: {
  wormhole: Wormhole;
  x: number;
  y: number;
  r: number;
}) {
  return (
    <g className={styles.Wormhole} data-wormhole={wormhole}>
      <circle {...NS} className={styles.WormholeRing} cx={x} cy={y} r={r} />
      <circle
        {...NS}
        className={styles.WormholeHalo}
        cx={x}
        cy={y}
        r={r + 2.6}
      />
      <text
        className={styles.WormholeLetter}
        x={x}
        y={y}
        textAnchor="middle"
        style={{ fontSize: r * 1.45 }}
      >
        {WORMHOLE_LETTERS[wormhole]}
      </text>
    </g>
  );
}

function AnomalyGlyph({
  kind,
  x,
  y,
  s,
  avoid = [],
}: {
  kind: AnomalyKind | "UNKNOWN";
  x: number;
  y: number;
  s: number;
  avoid?: Occupant[];
}) {
  switch (kind) {
    case "GRAVITY RIFT": {
      // A spiral winding into a point.
      const points: string[] = [];
      const turns = 2.6;
      const steps = 90;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = t * turns * Math.PI * 2;
        const radius = s * (0.12 + 0.88 * t);
        points.push(
          `${(x + Math.cos(angle) * radius).toFixed(2)},${(y + Math.sin(angle) * radius * 0.92).toFixed(2)}`,
        );
      }
      return (
        <g className={styles.Glyph}>
          <polyline {...NS} points={points.join(" ")} />
          <circle {...NS} className={styles.GlyphCore} cx={x} cy={y} r={s * 0.12} />
        </g>
      );
    }
    case "NEBULA": {
      // Cloud contour lines.
      const rows = [-0.55, -0.18, 0.18, 0.55];
      return (
        <g className={styles.Glyph}>
          {rows.map((row, index) => {
            const w = s * (index % 3 === 0 ? 0.8 : 1.05);
            const yy = y + row * s;
            const a = s * 0.16;
            return (
              <path
                key={row}
                {...NS}
                d={`M${x - w} ${yy}c${w * 0.33} ${-a * 2} ${w * 0.66} ${a * 2} ${w} 0s${w * 0.66} ${-a * 2} ${w} 0`}
              />
            );
          })}
        </g>
      );
    }
    case "SUPERNOVA": {
      const core = s * 0.42;
      const rays: string[] = [];
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI / 6) * i + Math.PI / 12;
        const inner = core + s * 0.12;
        const outer = core + s * (i % 2 === 0 ? 0.55 : 0.35);
        rays.push(
          `M${(x + Math.cos(angle) * inner).toFixed(2)} ${(y + Math.sin(angle) * inner).toFixed(2)}L${(x + Math.cos(angle) * outer).toFixed(2)} ${(y + Math.sin(angle) * outer).toFixed(2)}`,
        );
      }
      return (
        <g className={styles.Glyph}>
          <circle {...NS} cx={x} cy={y} r={core} />
          <circle {...NS} className={styles.GlyphFaint} cx={x} cy={y} r={core * 0.55} />
          <path {...NS} d={rays.join("")} />
        </g>
      );
    }
    case "ASTEROID FIELD": {
      // Scattered rocks: small irregular polygons.
      const rocks: [number, number, number][] = [
        [-0.62, -0.38, 0.16],
        [-0.1, -0.62, 0.11],
        [0.5, -0.45, 0.19],
        [-0.42, 0.22, 0.13],
        [0.08, 0.02, 0.17],
        [0.66, 0.18, 0.12],
        [-0.05, 0.6, 0.14],
        [0.42, 0.62, 0.1],
        [-0.72, 0.62, 0.09],
      ];
      const shape = [1, 0.72, 0.95, 0.66, 1.05, 0.8];
      return (
        <g className={styles.Glyph}>
          {rocks.map(([rx, ry, rr], index) => {
            // Rocks give way to planets and wormholes in the field.
            const rock: Point = [x + rx * s, y + ry * s];
            if (avoid.some((other) => distance(rock, other) < rr * s + 1.5)) {
              return null;
            }
            const points = shape.map((k, i) => {
              const angle = (Math.PI / 3) * i + index;
              const radius = rr * s * k;
              return `${(x + rx * s + Math.cos(angle) * radius).toFixed(2)},${(y + ry * s + Math.sin(angle) * radius).toFixed(2)}`;
            });
            return <polygon key={index} {...NS} points={points.join(" ")} />;
          })}
        </g>
      );
    }
    case "ENTROPIC SCAR": {
      // Jagged fractures.
      const crack = (points: Point[]) =>
        points
          .map(
            ([px, py], i) =>
              `${i ? "L" : "M"}${(x + px * s).toFixed(2)} ${(y + py * s).toFixed(2)}`,
          )
          .join("");
      return (
        <g className={styles.Glyph}>
          <path
            {...NS}
            d={crack([
              [-0.95, -0.3],
              [-0.5, -0.1],
              [-0.3, -0.45],
              [0.05, -0.05],
              [0.3, -0.35],
              [0.55, 0.05],
              [0.95, -0.1],
            ])}
          />
          <path
            {...NS}
            className={styles.GlyphFaint}
            d={crack([
              [-0.7, 0.35],
              [-0.35, 0.2],
              [-0.1, 0.5],
              [0.2, 0.25],
              [0.45, 0.55],
              [0.75, 0.3],
            ])}
          />
        </g>
      );
    }
    case "UNKNOWN":
      // A hazard mark: a triangle with a bar and a point.
      return (
        <g className={styles.Glyph}>
          <polygon
            {...NS}
            points={`${x},${y - s * 0.55} ${x + s * 0.55},${y + s * 0.4} ${x - s * 0.55},${y + s * 0.4}`}
          />
          <path {...NS} d={`M${x} ${y - s * 0.22}V${y + s * 0.08}`} />
          <circle {...NS} cx={x} cy={y + s * 0.24} r={0.4} />
        </g>
      );
  }
}

function Emblem({
  factionId,
  x,
  y,
  size,
}: {
  factionId: FactionId;
  x: number;
  y: number;
  size: number;
}) {
  const href = `/images/factions-svg/${encodeURIComponent(factionId.replace("'", ""))}.svg`;
  return (
    <svg
      className={styles.Emblem}
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      overflow="visible"
    >
      <use href={`${href}#b`} />
      <use className={styles.EmblemDetail} href={`${href}#d`} />
    </svg>
  );
}

function hyperlanePath({ a, b }: Hyperlane) {
  const [ax, ay] = DIRECTION_POINTS[a];
  const [bx, by] = DIRECTION_POINTS[b];
  // Lanes bend through the middle of the tile; opposite edges run straight.
  return `M${ax} ${ay}Q${CX} ${CY} ${bx} ${by}`;
}

// The fracture pieces (Thunder's Edge) span several hexes. Hex positions are
// the top-left of each hex's 100x86.6 box inside the piece.
const FRACTURE_HEXES: Record<string, { width: number; hexes: Point[] }> = {
  "666": {
    width: 175,
    hexes: [
      [0, 43.3],
      [75, 0],
    ],
  },
  "667": {
    width: 250,
    hexes: [
      [0, 43.3],
      [75, 0],
      [150, 43.3],
    ],
  },
  "668": {
    width: 175,
    hexes: [
      [0, 0],
      [75, 43.3],
    ],
  },
};

function FractureTile({
  systemId,
  planets,
}: {
  systemId: string;
  planets: TilePlanet[];
}) {
  const piece = FRACTURE_HEXES[systemId];
  if (!piece) {
    return null;
  }
  const height = 129.9;
  const scale = piece.width / 200;
  const style = { "--vt-hue": "var(--neon-pink)" } as CSSProperties;
  return (
    <div className={styles.VectorTile} style={style}>
      <svg
        className={styles.Svg}
        viewBox={`0 0 ${piece.width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`System ${systemId} Tile`}
      >
        {piece.hexes.map(([hx, hy], index) => (
          <g key={index}>
            <path
              {...NS}
              className={styles.Hatch}
              d={hatchPath(hx + 50, hy + 43.3, 46, 4)}
            />
            <polygon
              {...NS}
              className={styles.Hex}
              points={hexPoints(hx + 50, hy + 43.3, 47.5)}
            />
          </g>
        ))}
        {planets.map((planet) => {
          const x = piece.width / 2 + (planet.position?.x ?? 0) * scale;
          const y = height / 2 + (planet.position?.y ?? 0) * scale;
          return (
            <Planet
              key={planet.id}
              planet={planet}
              x={x}
              y={y}
              r={planetRadius(planet, false)}
              home={false}
              mecatol={false}
            />
          );
        })}
      </svg>
    </div>
  );
}

export function isFractureTile(systemId: string) {
  return !!FRACTURE_HEXES[systemId];
}

interface TileStyle extends CSSProperties {
  "--vt-hue"?: string;
}

// The anomalies a system holds, for the tile and its hover card.
export function systemAnomalies(
  systemId: string,
  system: Optional<BaseSystem>,
  planetCount: number,
): (AnomalyKind | "UNKNOWN")[] {
  const mecatol = system?.type === "MECATOL" || systemId === "112";
  return (
    ANOMALIES[systemId] ??
    (system?.type === "RED" && planetCount === 0 && !mecatol
      ? ["UNKNOWN"]
      : [])
  );
}

export default function VectorSystemTile({
  systemId,
  system,
  planets,
}: {
  systemId: string;
  system: Optional<BaseSystem>;
  planets: TilePlanet[];
}) {
  if (isFractureTile(systemId)) {
    return <FractureTile systemId={systemId} planets={planets} />;
  }

  const mecatol = system?.type === "MECATOL" || systemId === "112";
  const factionId =
    SYSTEM_FACTIONS[systemId] ??
    planets.find((planet) => planet.faction)?.faction;
  const homeLike = system?.type === "HOME" || !!factionId;
  const anomalies = systemAnomalies(systemId, system, planets.length);
  const red = system?.type === "RED" && !mecatol && !factionId;
  const hazard = red && anomalies.length > 0;
  const nexus = system?.type === "NEXUS";
  const hyperlane = system?.type === "HYPERLANE";

  let kind = "Blue";
  let hue = "var(--neon-violet)";
  if (mecatol) {
    kind = "Mecatol";
    hue = "var(--neon-gold)";
  } else if (homeLike) {
    kind = "Home";
    hue = "var(--emblem, var(--neon-ink))";
  } else if (hazard) {
    kind = "Anomaly";
    hue = "var(--neon-red)";
  } else if (red) {
    kind = "Red";
    hue = "var(--neon-red)";
  } else if (nexus) {
    kind = "Nexus";
    hue = "var(--neon-blue)";
  } else if (hyperlane) {
    kind = "Hyperlane";
    hue = "var(--neon-dim)";
  } else if (systemId === "299") {
    kind = "Placeholder";
    hue = "var(--neon-dim)";
  }

  const occupants: Occupant[] = [];
  const drawnPlanets = planets.map((planet) => {
    const x = CX + (planet.position?.x ?? 0) * POS_SCALE;
    const y = CY + (planet.position?.y ?? 0) * POS_SCALE;
    const r = planetRadius(planet, mecatol);
    // Leave room for PlanetOverlay's marker (24% of the tile) as well.
    occupants.push({ x, y, r: Math.max(r + 2, 12.5) });
    return { planet, x, y, r };
  });

  const wormholeR = 6.5;
  // A wormhole beside a rift, nebula or star leaves it the middle; one in an
  // asteroid field sits among the rocks.
  const bigAnomaly =
    planets.length === 0 &&
    anomalies.some((anomaly) => anomaly !== "ASTEROID FIELD");
  const wormholeSpots = bigAnomaly ? WORMHOLE_SPOTS.slice(1) : WORMHOLE_SPOTS;
  // Big anomalies (rift, nebula, star) take the middle of an empty tile,
  // nudged up-left when a wormhole shares it; otherwise they fit around.
  const glyphSize =
    planets.length > 0
      ? 11
      : occupants.length > 0 || anomalies.length > 1
        ? 15
        : (system?.wormholes ?? []).length > 0
          ? 17
          : 21;
  const glyphSpots: Point[] =
    bigAnomaly && (system?.wormholes ?? []).length > 0
      ? [[44, 36], ...GLYPH_SPOTS]
      : GLYPH_SPOTS;
  const glyphs: {
    anomaly: AnomalyKind | "UNKNOWN";
    x: number;
    y: number;
    s: number;
    avoid?: Occupant[];
  }[] = [];
  const placeGlyphs = () => {
    for (const anomaly of anomalies) {
      if (anomaly === "ASTEROID FIELD") {
        continue;
      }
      const [x, y] = pickSpot(glyphSpots, occupants, glyphSize);
      occupants.push({ x, y, r: glyphSize });
      glyphs.push({ anomaly, x, y, s: glyphSize });
    }
  };
  if (bigAnomaly) {
    placeGlyphs();
  }

  const wormholes = (system?.wormholes ?? []).map((wormhole) => {
    const [x, y] = pickSpot(wormholeSpots, occupants, wormholeR + 2.6);
    occupants.push({ x, y, r: wormholeR + 2.6 });
    return { wormhole, x, y };
  });

  const emblemSize = 19;
  let emblem: Optional<{ x: number; y: number }>;
  if (factionId) {
    const [x, y] = pickSpot(EMBLEM_SPOTS, occupants, emblemSize / 2);
    occupants.push({ x, y, r: emblemSize / 2 });
    emblem = { x, y };
  }

  if (!bigAnomaly) {
    placeGlyphs();
  }
  if (anomalies.includes("ASTEROID FIELD")) {
    // The field fills the tile around everything else.
    glyphs.push({
      anomaly: "ASTEROID FIELD",
      x: CX,
      y: CY,
      s: 30,
      avoid: [...occupants],
    });
  }

  const style: TileStyle = { "--vt-hue": hue };

  return (
    <div
      className={`${styles.VectorTile} ${styles[kind] ?? ""}`}
      style={style}
      data-faction={factionId}
    >
      <svg
        className={styles.Svg}
        viewBox="-1 -1 102 88.6"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`System ${systemId} Tile`}
      >
        {hazard ? (
          <path {...NS} className={styles.Hatch} d={hatchPath(CX, CY, 46, 4)} />
        ) : null}
        <polygon
          {...NS}
          className={styles.Hex}
          points={hexPoints(CX, CY, 47.5)}
        />
        {homeLike || mecatol || nexus ? (
          <polygon
            {...NS}
            className={styles.Inner}
            points={hexPoints(CX, CY, 44)}
          />
        ) : null}
        {hyperlane
          ? (system?.hyperlanes ?? []).map((lane, index) => (
              <g key={index} className={styles.Lane}>
                <path {...NS} d={hyperlanePath(lane)} />
                <circle
                  {...NS}
                  className={styles.LaneEnd}
                  cx={DIRECTION_POINTS[lane.a][0]}
                  cy={DIRECTION_POINTS[lane.a][1]}
                  r={0.6}
                />
                <circle
                  {...NS}
                  className={styles.LaneEnd}
                  cx={DIRECTION_POINTS[lane.b][0]}
                  cy={DIRECTION_POINTS[lane.b][1]}
                  r={0.6}
                />
              </g>
            ))
          : null}
        {systemId === "299" ? (
          <g className={styles.Seat}>
            <circle {...NS} cx={CX} cy={CY} r={12} />
            <circle {...NS} className={styles.GlyphFaint} cx={CX} cy={CY} r={20} />
          </g>
        ) : null}
        {glyphs.map(({ anomaly, x, y, s, avoid }) => (
          <AnomalyGlyph
            key={anomaly}
            kind={anomaly}
            x={x}
            y={y}
            s={s}
            avoid={avoid}
          />
        ))}
        {emblem && factionId ? (
          <Emblem
            factionId={factionId}
            x={emblem.x}
            y={emblem.y}
            size={emblemSize}
          />
        ) : null}
        {drawnPlanets.map(({ planet, x, y, r }) => (
          <Planet
            key={planet.id}
            planet={planet}
            x={x}
            y={y}
            r={r}
            home={homeLike}
            mecatol={mecatol}
          />
        ))}
        {wormholes.map(({ wormhole, x, y }) => (
          <WormholeMark
            key={wormhole}
            wormhole={wormhole}
            x={x}
            y={y}
            r={wormholeR}
          />
        ))}
        {systemId !== "299" ? (
          // The printed tile number, small along the bottom edge.
          <text className={styles.Num} x={CX} y={83} textAnchor="middle">
            {systemId}
          </text>
        ) : null}
      </svg>
    </div>
  );
}
