import BeamSVG from "../BeamSVG";

// Styx: a dark world wrapped in drifting bands.
export default function StyxSVG({
  color = "var(--neon-violet, #b48cff)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 100 100" color={color}>
      <circle cx="50" cy="50" r="44" />
      <path d="M10 36 Q30 30 48 36 T90 34" />
      <path d="M6 52 Q26 46 44 54 T94 50" />
      <path d="M12 70 Q30 64 52 70 T88 68" />
      <circle cx="30" cy="22" r="0.6" />
      <circle cx="68" cy="84" r="0.6" />
    </BeamSVG>
  );
}
