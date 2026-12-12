import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// Flagship: a long capital ship with dorsal and ventral fins.
export default function FlagshipSVG({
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
      viewBox="0 0 128 64"
      color={color}
      width={null}
      height={typeof size === "number" ? em(size) : size}
    >
      <path d="M10 26 H30 L38 20 H70 L100 26 L120 32 L100 38 L70 44 H38 L30 38 H10 Z" />
      {small ? null : <path d="M4 27 V37 M42 32 H96" />}
      <path d="M48 20 L56 11 H66 L70 20 M48 44 L56 53 H66 L70 44" />
    </BeamSVG>
  );
}
