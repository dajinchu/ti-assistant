import BeamSVG from "../BeamSVG";

// Hazardous: a three-bladed triangle around a core.
export default function HazardousPlanetSVG() {
  return (
    <BeamSVG viewBox="0 0 31.199427 31.199427" color="var(--neon-red, #ff5a6a)">
      <path d="M2 3 H29.2 L15.6 29 Z" />
      <circle cx="15.6" cy="12.6" r="3" />
      <path d="M15.6 3 V9.6 M8.8 16 L13 14.1 M22.4 16 L18.2 14.1" />
    </BeamSVG>
  );
}
