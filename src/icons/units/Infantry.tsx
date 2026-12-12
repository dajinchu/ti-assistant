import { em } from "../../util/util";
import BeamSVG from "../BeamSVG";

// Infantry: a planted flag.
export default function InfantrySVG({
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
      <path d="M3.5 15.5 H13.5 L12 13.5 H5 Z" />
      <path d="M7.5 13.5 V2" />
      <path d="M7.5 2.5 H13.5 L12 4.75 L13.5 7 H7.5" />
    </BeamSVG>
  );
}
