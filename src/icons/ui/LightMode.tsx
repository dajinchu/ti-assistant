import BeamSVG from "../BeamSVG";
export default function LightModeSVG() {
  return (
    <BeamSVG viewBox="0 0 64 64" color={"var(--foreground-color)"}>
      <circle cx="32" cy="32" r="11" />
      <path d="M50 32L56 32M44.73 44.73L48.97 48.97M32 50L32 56M19.27 44.73L15.03 48.97M14 32L8 32M19.27 19.27L15.03 15.03M32 14L32 8M44.73 19.27L48.97 15.03" />
    </BeamSVG>
  );
}
