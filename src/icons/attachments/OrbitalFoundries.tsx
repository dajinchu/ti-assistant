import BeamSVG from "../BeamSVG";

// A plain function (not a component) so BeamSVG can reach its shapes.
function foundry(x: number) {
  return (
    <g key={x} transform={`translate(${x} 17)`}>
      <path d="M-5.5 -5 L-3.5 1 H3.5 L5.5 -5 M-1.5 -4 V1 M1.5 -4 V1" />
      <ellipse cx="0" cy="3.2" rx="5" ry="1.6" />
    </g>
  );
}

// Two orbital docks.
export default function OrbitalFoundriesSVG() {
  return (
    <BeamSVG viewBox="0 0 34 34" color="var(--foreground-color)">
      {foundry(9)}
      {foundry(25)}
    </BeamSVG>
  );
}
