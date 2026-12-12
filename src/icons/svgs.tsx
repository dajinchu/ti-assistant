import BeamSVG from "./BeamSVG";

export function SymbolX({ color = "var(--selected-bg)" }: { color?: string }) {
  return (
    <BeamSVG viewBox="0 0 100 100" color={color} beam="heavy">
      <path d="M 22 22 L 78 78" />
      <path d="M 78 22 L 58 42 M 42 58 L 22 78" />
    </BeamSVG>
  );
}
