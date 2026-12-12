import BeamSVG from "../BeamSVG";
export default function QRCodeSVG() {
  return (
    <BeamSVG viewBox="0 0 28 28" color={"var(--foreground-color)"}>
      <path d="M3 3 H11 V11 H3 Z M17 3 H25 V11 H17 Z M3 17 H11 V25 H3 Z" />
      <path d="M6.5 6.5 H7.5 V7.5 H6.5 Z M20.5 6.5 H21.5 V7.5 H20.5 Z M6.5 20.5 H7.5 V21.5 H6.5 Z" />
      <path d="M17 17 H21 V21 H17 Z M21 21 H25 V25 H21 Z M24.5 17.5 V17.5 M17.5 24.5 V24.5" />
    </BeamSVG>
  );
}
