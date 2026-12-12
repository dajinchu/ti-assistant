import BeamSVG from "../BeamSVG";

// A four-point star around a diamond.
export default function AbilitySVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 840 840" color={color}>
      <path d="M420 40 Q470 370 800 420 Q470 470 420 800 Q370 470 40 420 Q370 370 420 40 Z" />
      <path d="M420 340 L500 420 L420 500 L340 420 Z" />
    </BeamSVG>
  );
}
