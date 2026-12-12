import BeamSVG from "../BeamSVG";

// Three busts: a leader flanked by two others.
export default function LeaderSVG({
  color = "var(--foreground-color)",
}: {
  color?: string;
}) {
  return (
    <BeamSVG viewBox="0 0 512 512" color={color}>
      <circle cx="256" cy="180" r="72" />
      <path d="M110 414 Q118 300 256 290 Q394 300 402 414 Z" />
      <circle cx="108" cy="196" r="52" />
      <path d="M8 392 Q14 300 108 290 Q140 291 162 304" />
      <circle cx="404" cy="196" r="52" />
      <path d="M504 392 Q498 300 404 290 Q372 291 350 304" />
    </BeamSVG>
  );
}
