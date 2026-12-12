import BeamSVG from "../BeamSVG";
export default function RedoSVG() {
  return (
    <BeamSVG viewBox="0 0 24 24" color={"var(--foreground-color)"} style={{ transform: "scaleX(-1)" }}>
      <path d="M4 9v5h5m11 2c-.497-4.5-3.367-8-8-8-2.73 0-5.929 2.268-7.294 5.5" />
    </BeamSVG>
  );
}
