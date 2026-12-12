import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// Destroyer: a dart with two fins.
export default function DestroyerSVG({
  size,
  color = "var(--foreground-color)",
}: {
  size: number | string;
  color?: string;
}) {
  return (
    <BeamSVG
      viewBox="0 0 22 17"
      color={color}
      width={null}
      height={typeof size === "number" ? em(size) : size}
    >
      <path d="M1.5 7 L6 6 L11 4.5 L17 5.5 L21 8.5 L17 11.5 L11 12.5 L6 11 L1.5 10 Z" />
      <path d="M9 4.9 L7 1.5 H11 L13.5 4.8 M9 12.1 L7 15.5 H11 L13.5 12.2" />
    </BeamSVG>
  );
}
