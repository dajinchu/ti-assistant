import BeamSVG from "../BeamSVG";

// A ringed point with "+5".
export default function CouncilPreserveSVG() {
  return (
    <BeamSVG viewBox="0 0 34 34" color="var(--foreground-color)">
      <circle cx="9" cy="17" r="6.5" strokeDasharray="3 2.1" />
      <circle cx="9" cy="17" r="2.5" />
      <path d="M17 17 H22.5 M19.75 14.25 V19.75" />
      <path d="M31 12.5 H26.5 V16.5 H29 Q31.2 16.5 31.2 19 Q31.2 21.5 29 21.5 H26.3" />
    </BeamSVG>
  );
}
