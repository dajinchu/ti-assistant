import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// PDS: a cannon on a bunker.
export default function PDSSVG({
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
      viewBox="0 0 17 17"
      color={color}
      width={null}
      height={typeof size === "number" ? em(size) : size}
    >
      <path d="M1.5 11.5 H15.5 V15.5 H1.5 Z" />
      <path d="M7.5 11.5 L8.5 8.5 L12 2 L14.5 3.5 L11 10 L10.5 11.5" />
      {small ? null : <path d="M3.5 11.5 V8.5 H6" />}
    </BeamSVG>
  );
}
