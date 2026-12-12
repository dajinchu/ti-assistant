import BeamSVG from "../BeamSVG";

// A trident crown.
export default function ProphecyofKingsSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 25.76 31.59" color={color}>
      <path d="M3.2 2 L1.5 16.5 L12.88 30 L24.26 16.5 L22.56 2 L19 13 L12.88 18.5 L6.76 13 Z" />
      <path d="M12.88 1.5 L10.6 9 L12.88 15 L15.16 9 Z" />
    </BeamSVG>
  );
}
