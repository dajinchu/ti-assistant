import BeamSVG from "../BeamSVG";

// A rising rocket.
export default function UpgradeSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 440 840" color={color}>
      <path d="M220 40 L300 300 V560 L370 640 V720 H70 V640 L140 560 V300 Z" />
      <path d="M220 300 V520 M180 720 V800 H260 V720" />
    </BeamSVG>
  );
}
