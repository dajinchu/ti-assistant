import BeamSVG from "../BeamSVG";

// A trade good: an open crate seen corner-on.
export default function TradeGoodSVG({ color }: { color?: string }) {
  return (
    <BeamSVG viewBox="0 0 9.029 9.244" color={color ?? "var(--neon-gold, #ffd166)"}>
      <path d="M4.51 0.6 L8.3 2.6 V6.7 L4.51 8.7 L0.73 6.7 V2.6 Z" />
      <path d="M0.73 2.6 L4.51 4.6 L8.3 2.6 M4.51 4.6 V8.7" />
    </BeamSVG>
  );
}
