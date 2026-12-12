import BeamSVG from "../BeamSVG";

// A broken column of vertical strokes.
export default function ParadigmSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 600 940" color={color}>
      <path d="M300 40 V320 M300 400 L270 430 V900" />
      <path d="M180 240 V430 M420 300 V500 M150 560 V720 M440 600 V760" />
    </BeamSVG>
  );
}
