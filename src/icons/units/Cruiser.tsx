import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// Cruiser: a long tapering wedge.
export default function CruiserSVG({
  size,
  color = "var(--foreground-color)",
}: {
  size: number | string;
  color?: string;
}) {
  // Small icons drop their detail strokes rather than clog.
  const small = typeof size === "number" && size < 20;
  return (
    <BeamSVG
      viewBox="0 0 34 17"
      color={color}
      width={null}
      height={typeof size === "number" ? em(size) : size}
    >
      <path d="M1.5 6 L9 5 L10.5 3 L32.5 6 V11 L10.5 14 L9 12 L1.5 11 Z" />
      {small ? null : <path d="M12.5 8.5 H28" />}
    </BeamSVG>
  );
}
