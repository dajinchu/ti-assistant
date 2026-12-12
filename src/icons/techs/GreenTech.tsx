import BeamSVG from "../BeamSVG";

// Biotic: two stacked cells with side lobes.
export default function GreenTechSVG({
  color = "var(--foreground-color)",
  outline = false,
}: {
  color?: string;
  outline?: boolean;
}) {
  const stroke = outline ? color : "var(--green-tech-color, #3ddc84)";
  return (
    <BeamSVG viewBox="0 0 58 58" color={stroke}>
      <path d="M17.6 24 A12.5 12.5 0 1 1 40.4 24" />
      <circle cx="29" cy="41" r="14" />
      <path className="beamDetail" d="M15.5 25.5 Q5 28 6.5 33.5 Q7.5 36.5 15 36.5 M42.5 25.5 Q53 28 51.5 33.5 Q50.5 36.5 43 36.5" />
    </BeamSVG>
  );
}
