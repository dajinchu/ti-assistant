import BeamSVG from "../BeamSVG";

// Influence: a hexagon around the value.
export default function InfluenceSVG({
  color = "#72d4f7",
  influence,
}: {
  color?: string;
  influence?: number;
}) {
  const fontSize = (influence ?? 0) > 9 ? "8px" : "11px";
  const fontY = (influence ?? 0) > 9 ? "13.4" : "14.24";

  return (
    <BeamSVG viewBox="0 0 18.98 21.23" color={color}>
      <path d="M9.49 1.6 L17.28 6.1 V15.1 L9.49 19.6 L1.7 15.1 V6.1 Z" />
      <text
        x="9.28"
        y={fontY}
        fill={
          color === "var(--passed-text)"
            ? "var(--passed-text)"
            : "var(--foreground-color)"
        }
        stroke="none"
        fontFamily="var(--main-font)"
        fontSize={fontSize}
        textAnchor="middle"
      >
        {influence}
      </text>
    </BeamSVG>
  );
}
