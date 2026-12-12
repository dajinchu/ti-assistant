import BeamSVG from "../BeamSVG";

// The secret objective "S", cut by a diagonal.
// A plain function (not a component) so BeamSVG can reach its shapes.
export function secretGlyph() {
  return (
    <>
      <path d="M35 15.5 H21 Q15.5 15.5 15.5 20.25 Q15.5 25 21 25 H29 Q34.5 25 34.5 29.75 Q34.5 34.5 29 34.5 H15" />
      <path d="M17 31 L33 19" />
    </>
  );
}

export default function SecretIconSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="10 10 30 30" color={color}>
      {secretGlyph()}
    </BeamSVG>
  );
}
