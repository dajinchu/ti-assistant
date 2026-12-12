import BeamSVG from "../BeamSVG";

// Resources: a ring with three notches around the value.
export default function ResourcesSVG({
  color = "#fad54d",
  resources,
}: {
  color?: string;
  resources: number;
}) {
  const fontSize = resources > 9 ? "8px" : "11px";
  const fontY = resources > 9 ? "13.9" : "14.74";
  return (
    <BeamSVG viewBox="0 0 20.5 21.75" color={color}>
      <path d="M1.47 8.88 L3.38 8.42 A7.3 7.3 0 0 1 4.68 6.16 L4.13 4.28 A9 9 0 0 1 16.37 4.28 L15.82 6.16 A7.3 7.3 0 0 1 17.12 8.42 L19.03 8.88 A9 9 0 0 1 12.91 19.48 L11.56 18.06 A7.3 7.3 0 0 1 8.94 18.06 L7.59 19.48 A9 9 0 0 1 1.47 8.88 Z" />
      <text
        x="9.45"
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
        {resources}
      </text>
    </BeamSVG>
  );
}
