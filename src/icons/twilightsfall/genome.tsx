import BeamSVG from "../BeamSVG";

// An angular double helix.
export default function GenomeSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 510 840" color={color}>
      <path d="M150 40 V250 L360 420 V610 L150 800" />
      <path d="M360 40 V250 L150 420 V610 L360 800" />
      <path d="M150 110 H360 M150 180 H360 M150 480 H360 M150 550 H360" />
    </BeamSVG>
  );
}
