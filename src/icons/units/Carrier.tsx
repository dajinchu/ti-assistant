import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// Carrier: a long hull with rows of cargo pods.
export default function CarrierSVG({
  size,
  color = "var(--foreground-color)",
}: {
  size: number | string;
  color?: string;
}) {
  return (
    <BeamSVG
      viewBox="0 0 33 17"
      color={color}
      width={null}
      height={typeof size === "number" ? em(size) : size}
    >
      <path d="M1.5 4.5 H7.5 V6.5 H24 L26 4.5 H29 L32 8.5 L29 12.5 H26 L24 10.5 H7.5 V12.5 H1.5 Z" />
      <path d="M11 2.5 V6.5 M14 2.5 V6.5 M17 2.5 V6.5 M20 2.5 V6.5 M11 10.5 V14.5 M14 10.5 V14.5 M17 10.5 V14.5 M20 10.5 V14.5" />
    </BeamSVG>
  );
}
