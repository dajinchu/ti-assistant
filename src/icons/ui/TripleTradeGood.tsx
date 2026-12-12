import BeamSVG from "../BeamSVG";

// A plain function (not a component) so BeamSVG can reach its shapes.
function crate(x: number, y: number) {
  return (
    <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
      <path d="M0 -3.6 L3.4 -1.8 V1.8 L0 3.6 L-3.4 1.8 V-1.8 Z" />
      <path d="M-3.4 -1.8 L0 0 L3.4 -1.8 M0 0 V3.6" />
    </g>
  );
}

// Three trade goods stacked in a pyramid.
export default function TripleTradeGoodSVG({ color }: { color?: string }) {
  return (
    <BeamSVG viewBox="0 0 16.43 15.71" color={color ?? "var(--neon-gold, #ffd166)"}>
      {crate(8.215, 4.1)}
      {crate(4.1, 11.5)}
      {crate(12.33, 11.5)}
    </BeamSVG>
  );
}
