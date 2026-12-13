import {
  Children,
  Fragment,
  CSSProperties,
  ReactNode,
  SVGProps,
  cloneElement,
  isValidElement,
} from "react";

// Line art for the vector display (DESIGN.md §3): no fills, the stroke is a
// beam token, and every shape keeps the same line width at any size.

export type Beam = "hair" | "beam" | "heavy";

export const BEAM_WIDTH: Record<Beam, string> = {
  hair: "var(--beam-hair, 1px)",
  beam: "var(--beam, 2px)",
  heavy: "var(--beam-heavy, 3.5px)",
};

// vector-effect is not inherited, so stamp it onto every element below.
function withBeam(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement(child)) {
      return child;
    }
    if (child.type === Fragment) {
      const { children: inner } = child.props as { children?: ReactNode };
      return <>{withBeam(inner)}</>;
    }
    // Only plain SVG elements are reached: build shapes inline or with plain
    // functions, not components, or they lose the non-scaling stroke.
    if (typeof child.type !== "string") {
      return child;
    }
    const props = child.props as {
      vectorEffect?: string;
      children?: ReactNode;
    };
    return cloneElement(child as React.ReactElement<SVGProps<SVGElement>>, {
      vectorEffect: props.vectorEffect ?? "non-scaling-stroke",
      children: withBeam(props.children),
    });
  });
}

export default function BeamSVG({
  viewBox,
  color = "currentColor",
  beam = "beam",
  width = "100%",
  height = "100%",
  style,
  children,
  ...rest
}: {
  viewBox: string;
  color?: string;
  beam?: Beam;
  // null leaves the attribute off (e.g. units size by height alone).
  width?: string | number | null;
  height?: string | number | null;
  style?: CSSProperties;
  children: ReactNode;
} & Omit<
  SVGProps<SVGSVGElement>,
  | "fill"
  | "stroke"
  | "color"
  | "width"
  | "height"
  | "viewBox"
  | "style"
  | "children"
>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      width={width ?? undefined}
      height={height ?? undefined}
      fill="none"
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
      className={`beamIcon ${rest.className ?? ""}`}
      // --icon-beam-scale thins the line on small icons (neon.css).
      style={{
        strokeWidth: `calc(${BEAM_WIDTH[beam]} * var(--icon-beam-scale, 1))`,
        overflow: "visible",
        ...style,
      }}
    >
      {withBeam(children)}
    </svg>
  );
}
