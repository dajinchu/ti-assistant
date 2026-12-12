import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// Mech: a walking frame.
export default function MechSVG({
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
      <path d="M28 4 H36 V10 H28 Z" />
      <path d="M21 10 H43 V28 H21 Z" />
      <path d="M21 13 H13 V30 M43 13 H51 V30" />
      <path d="M25 28 L21 44 L24 59 M39 28 L43 44 L40 59" />
      {small ? null : <path d="M19 60 H28 M36 60 H45" />}
    </BeamSVG>
  );
}
