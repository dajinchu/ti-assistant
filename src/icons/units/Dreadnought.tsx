import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// Dreadnought: a heavy hull with an armoured stern.
export default function DreadnoughtSVG({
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
      viewBox="0 0 33 17"
      color={color}
      width={null}
      height={typeof size === "number" ? em(size) : size}
    >
      <path d="M1.5 5 H5.5 V2.5 H9 V5.5 L26 6 L32 8.5 L26 11 L9 11.5 V14.5 H5.5 V12 H1.5 Z" />
      {small ? null : <path d="M12 8.5 H24" />}
    </BeamSVG>
  );
}
