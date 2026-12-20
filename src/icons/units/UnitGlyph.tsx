import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// The game's own unit silhouettes (the paths are the original artwork), drawn
// as a beam outline with phosphor bloom. Every glyph is fitted, uniformly
// scaled and centred, into the same 1.8:1 cell so ships and ground units sit
// at a consistent size and line up in columns. `box` is the path's bounding
// box [x, y, width, height] in its own coordinates.
const CELL_W = 180;
const CELL_H = 100;
const FILL = 0.94;

export default function UnitGlyph({
  d,
  transform,
  box,
  size,
  color = "var(--foreground-color)",
}: {
  d: string;
  transform?: string;
  box: [number, number, number, number];
  size: number | string;
  color?: string;
}) {
  const [x, y, w, h] = box;
  const s = Math.min((FILL * CELL_W) / w, (FILL * CELL_H) / h);
  const tx = (CELL_W - w * s) / 2 - x * s;
  const ty = (CELL_H - h * s) / 2 - y * s;
  return (
    <BeamSVG
      viewBox={`0 0 ${CELL_W} ${CELL_H}`}
      color={color}
      width={null}
      height={typeof size === "number" ? em(size) : size}
      style={{ filter: "url(#phosphor)" }}
    >
      <g transform={`translate(${tx} ${ty}) scale(${s})`}>
        <path d={d} transform={transform} />
      </g>
    </BeamSVG>
  );
}
