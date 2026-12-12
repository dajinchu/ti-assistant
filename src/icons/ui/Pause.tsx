import BeamSVG from "../BeamSVG";

// Two bars.
export function PauseSVG() {
  return (
    <BeamSVG viewBox="0 0 12 12">
      <path d="M3.5 1.5 V10.5 M8.5 1.5 V10.5" />
    </BeamSVG>
  );
}

// A triangle pointing right.
export function PlaySVG() {
  return (
    <BeamSVG viewBox="0 0 12 12">
      <path d="M2.5 1.5 L10.5 6 L2.5 10.5 Z" />
    </BeamSVG>
  );
}
