import BeamSVG from "../BeamSVG";

type RotateProps = {
  width?: number | string;
  height?: number | string;
  "aria-label"?: string;
};

function arrow() {
  return [
    <path key="arc" d="M8 4 A8.5 8.5 0 1 1 9 20.5" />,
    <path key="head" d="M11.5 1.5 L8 4 L11 7" />,
    <circle key="d1" cx="4.5" cy="15.5" r="0.3" />,
    <circle key="d2" cx="3.5" cy="11.5" r="0.3" />,
    <circle key="d3" cx="6" cy="18.8" r="0.3" />,
  ];
}

// The two map-builder rotate glyphs: an arc with trailing dots. They match the
// old images, where "clockwise" has its arrowhead turning left at the top.
export function RotateClockwiseSVG(props: RotateProps) {
  return (
    <BeamSVG viewBox="0 0 24 24" role="img" {...props}>
      {arrow()}
    </BeamSVG>
  );
}

export function RotateCounterClockwiseSVG(props: RotateProps) {
  return (
    <BeamSVG
      viewBox="0 0 24 24"
      role="img"
      style={{ transform: "scaleX(-1)" }}
      {...props}
    >
      {arrow()}
    </BeamSVG>
  );
}
