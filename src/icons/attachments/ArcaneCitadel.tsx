import BeamSVG from "../BeamSVG";

// A spired citadel between two swept wings.
export default function ArcaneCitadelSVG() {
  return (
    <BeamSVG viewBox="0 0 34 34" color="var(--foreground-color)">
      <path d="M17 7 L13 11 V25 M17 7 L21 11 V25" />
      <path d="M15 25 V16 L17 13.5 L19 16 V25" />
      <path d="M3 18 Q8 15.5 13 15 M31 18 Q26 15.5 21 15" />
      <path d="M9 21 L13 19 M25 21 L21 19" />
    </BeamSVG>
  );
}
