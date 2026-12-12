import BeamSVG from "../BeamSVG";

// The custodians token: a ring, a hex grid lens and the 6 influence to take it.
export default function CustodiansSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 100 100" color={color}>
      <circle cx="50" cy="50" r="46" />
      <path d="M50 18 L77.7 34 V66 L50 82 L22.3 66 V34 Z" strokeOpacity="0.5" />
      <path d="M50 8 V18 M50 82 V92 M86.4 29 L77.7 34 M13.6 29 L22.3 34 M86.4 71 L77.7 66 M13.6 71 L22.3 66" strokeOpacity="0.5" />
      <path d="M58 35 Q54 32 50 32 Q41 32 41 46 V54 Q41 68 50 68 Q59 68 59 59 Q59 50 50 50 Q41 50 41 57" />
    </BeamSVG>
  );
}
