import BeamSVG from "../BeamSVG";
import { secretGlyph } from "../expedition/SecretIcon";

// The objective octagon around the secret "S".
export default function ObjectivesMenuSVG({
  borderColor = "var(--foreground-color)",
  color = "var(--foreground-color)",
}: {
  borderColor?: string;
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 50 50" color={color}>
      <path
        stroke={borderColor}
        d="M 5.574685,16.954419 V 33.046151 L 16.95395,44.425318 H 33.045365 L 44.425313,33.045463 V 16.954419 L 33.045477,5.574685 H 16.954405 Z"
      />
      <g transform="translate(25 25) scale(0.8) translate(-25 -25)">
        {secretGlyph()}
      </g>
    </BeamSVG>
  );
}
