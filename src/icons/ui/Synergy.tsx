import BeamSVG from "../BeamSVG";
// Two arrows passing round a loop.
export default function SynergySVG() {
  return (
    <BeamSVG viewBox="0 0 40 30" color={"var(--foreground-color)"}>
      <path d="M2 12 L10 4 H31 L35.5 8.5 M36.5 2.5 V9.5 H29.5" />
      <path d="M38 18 L30 26 H9 L4.5 21.5 M3.5 27.5 V20.5 H10.5" />
    </BeamSVG>
  );
}
