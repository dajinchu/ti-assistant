import BeamSVG from "../BeamSVG";

// A promissory card with a hex seal.
export default function PromissoryMenuSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 392 297" color={color}>
      <path d="M60 24 H336 L370 58 V273 H56 L22 239 V24 Z" />
      <path d="M22 64 L60 24 M370 233 L336 273" />
      <path d="M196 98 L241 124 V176 L196 202 L151 176 V124 Z" />
    </BeamSVG>
  );
}
