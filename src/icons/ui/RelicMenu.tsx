import BeamSVG from "../BeamSVG";

// A shard held in a shield.
export default function RelicMenuSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 53 53" color={color}>
      <path d="M15 2 L4 17 V31 L9 36 L15 44 L26.5 51 L38 44 L44 36 L49 31 V17 L38 2" />
      <path d="M12 12 V28 L18 34 M41 12 V28 L35 34" />
      <path d="M26.5 11 L33 18 V28 L26.5 35 L20 28 V18 Z M26.5 35 V44" />
    </BeamSVG>
  );
}
