import BeamSVG from "../BeamSVG";

// A disc split by a lightning bolt.
export default function ThundersEdgeMenuSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 60 60" color={color}>
      <circle cx="30" cy="30" r="27" />
      <path d="M40 9 L21 30 H38 L19 51" />
    </BeamSVG>
  );
}
