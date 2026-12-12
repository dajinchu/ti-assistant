import BeamSVG from "../BeamSVG";

// Propulsion: a triangle nested in a chevron.
export default function BlueTechSVG({
  color = "var(--foreground-color)",
  outline = false,
}: {
  color?: string;
  outline?: boolean;
}) {
  const stroke = outline ? color : "var(--blue-tech-color, #4fa3ff)";
  return (
    <BeamSVG viewBox="0 0 58 58" color={stroke}>
      <path d="M14 3 H44 L29 30 Z" />
      <path d="M3 14 H14.5 L29 39 L43.5 14 H55 L29 56 Z" />
    </BeamSVG>
  );
}
