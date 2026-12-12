import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// Fighter: a pod between two long wings.
export default function FighterSVG({
  size,
  color = "var(--foreground-color)",
}: {
  size: number | string;
  color?: string;
}) {
  return (
    <BeamSVG
      viewBox="0 0 17 17"
      color={color}
      width={null}
      height={typeof size === "number" ? em(size) : size}
    >
      <path d="M2.5 8.5 L5 6.5 H13 L15 8.5 L13 10.5 H5 Z" />
      <path d="M3 3 H13 M5.5 3 L7 6.5 M3 14 H13 M5.5 14 L7 10.5" />
    </BeamSVG>
  );
}
