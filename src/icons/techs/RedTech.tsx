import BeamSVG from "../BeamSVG";

// Warfare: two arrowheads over a shell, split by a rod.
export default function RedTechSVG({
  color = "var(--foreground-color)",
  outline = false,
}: {
  color?: string;
  outline?: boolean;
}) {
  const stroke = outline ? color : "var(--red-tech-color, #ff6070)";
  return (
    <BeamSVG viewBox="0 0 61 61" color={stroke}>
      <path d="M8.6 16.5 L26.7 2.5 V30.5 Z M52.4 16.5 L34.3 30.5 V2.5 Z" />
      <path d="M19 30 C15 43 18.5 58 30.5 58 C42.5 58 46 43 42 30" />
      <path className="beamDetail" d="M30.5 6 V36" />
    </BeamSVG>
  );
}
