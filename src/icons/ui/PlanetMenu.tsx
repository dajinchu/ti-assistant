import BeamSVG from "../BeamSVG";

// A ringed planet with a moon and a few stars.
export default function PlanetMenuSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 64 64" color={color}>
      <circle cx="32" cy="33" r="13" />
      <ellipse cx="32" cy="33" rx="25" ry="7" transform="rotate(-25 32 33)" />
      <circle cx="15" cy="52" r="4" />
      <circle cx="50" cy="13" r="0.6" />
      <circle cx="56" cy="47" r="0.6" />
      <circle cx="10" cy="20" r="0.6" />
    </BeamSVG>
  );
}
