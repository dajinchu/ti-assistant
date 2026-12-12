import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// War sun: a sphere banded with weapons and crowned by spires.
export default function WarSunSVG({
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
      <circle cx="32" cy="36" r="20" />
      {small ? null : <path d="M12.5 32 H51.5 M13 40 H51" />}
      <path d="M32 16 V3 M25 17.5 V8 M39 17.5 V8 M27 55.5 V61 M37 55.5 V61" />
    </BeamSVG>
  );
}
