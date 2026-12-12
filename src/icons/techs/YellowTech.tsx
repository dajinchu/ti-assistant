import BeamSVG from "../BeamSVG";

// Cybernetic: a lens inside a falling triangle.
export default function YellowTechSVG({
  color = "var(--foreground-color)",
  outline = false,
}: {
  color?: string;
  outline?: boolean;
}) {
  const stroke = outline ? color : "var(--yellow-tech-color, #f3e739)";
  return (
    <BeamSVG viewBox="0 0 50 52" color={stroke}>
      <path d="M2.5 3 H47.5 L25 50 Z" />
      <ellipse cx="25" cy="18.5" rx="9.5" ry="11.5" />
    </BeamSVG>
  );
}
