import BeamSVG from "../BeamSVG";
export default function ScanQRSVG() {
  return (
    <BeamSVG viewBox="0 0 24 24" color={"currentColor"}>
      <path d="M3 3 H10 V10 H3 Z M14 3 H21 V10 H14 Z M3 14 H10 V21 H3 Z" />
      <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
    </BeamSVG>
  );
}
