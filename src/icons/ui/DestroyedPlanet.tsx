import BeamSVG from "../BeamSVG";

// A planet split by cracks, with debris drifting off it.
export default function DestroyedPlanetSVG({
  color = "var(--neon-orange, #ff8a52)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 100 100" color={color}>
      <path d="M50 8 A42 42 0 0 1 92 50 M86 70 A42 42 0 0 1 30 87 M14 72 A42 42 0 0 1 22 18" />
      <path d="M22 18 L36 34 L30 50 L46 58 L42 74 L30 87" />
      <path d="M50 8 L56 28 L70 40 L92 50" />
      <path d="M46 58 L64 56 L74 68 L86 70" />
      <path d="M14 72 L24 64" />
      <circle cx="8" cy="58" r="0.6" />
      <circle cx="96" cy="64" r="0.6" />
      <circle cx="40" cy="96" r="0.6" />
      <circle cx="12" cy="40" r="0.6" />
    </BeamSVG>
  );
}
