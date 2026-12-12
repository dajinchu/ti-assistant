import BeamSVG from "../BeamSVG";

// A command token (truncated triangle) with the count inside.
export default function CommandTokensSVG({ tokens }: { tokens: number }) {
  const fontSize = tokens < 10 ? "72px" : "60px";
  const fontY = tokens < 10 ? "90" : "95";

  return (
    <BeamSVG viewBox="0 0 136 116" color="var(--foreground-color)">
      <path d="m57.8 9.25-48.3 82.2 9.02 15.3h98.6l9.48-16.1-47.9-81.4z" />
      <text
        x="68"
        y={fontY}
        fill="var(--foreground-color)"
        stroke="none"
        fontFamily="var(--main-font)"
        fontSize={fontSize}
        textAnchor="middle"
      >
        {tokens}
      </text>
    </BeamSVG>
  );
}
