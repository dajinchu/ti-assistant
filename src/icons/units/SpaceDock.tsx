import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// Space dock: a ring station around a hub.
export default function SpaceDockSVG({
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
      viewBox="0 0 64 64"
      color={color}
      width={null}
      height={typeof size === "number" ? em(size) : size}
    >
      <circle cx="32" cy="32" r="22" />
      <circle cx="32" cy="32" r="12" />
      <circle cx="32" cy="32" r="3.5" />
      {small ? null : <path d="M32 20 V28.5 M42.4 38 L35 34 M21.6 38 L29 34" />}
      <path d="M10.5 52 A29 29 0 0 1 24 4" />
    </BeamSVG>
  );
}
