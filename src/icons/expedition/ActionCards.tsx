import BeamSVG from "../BeamSVG";

// An open hexagon with an arrow breaking out of it.
export default function ActionCardsSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 60 75" color={color}>
      <path d="M30 8 L52 20.5 V50 L30 62.5 L26 60.2" />
      <path d="M23 10.5 L8 19 V45 L14 48.5" />
      <path d="M18 54 L38 30 M29 29.5 H38.5 V39" />
    </BeamSVG>
  );
}
