import BeamSVG from "../BeamSVG";

// Four falling blades.
export default function TwilightsFallSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 128 108" color={color}>
      <path d="M12 36 L24 26 V82 L12 72 Z M116 36 L104 26 V82 L116 72 Z" />
      <path d="M36 8 L50 20 V46 L58 54 L50 62 V100 L36 88 Z" />
      <path d="M92 8 L78 20 V46 L70 54 L78 62 V100 L92 88 Z" />
    </BeamSVG>
  );
}
