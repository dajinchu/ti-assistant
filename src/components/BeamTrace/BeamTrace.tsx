"use client";

import { CSSProperties, useLayoutEffect, useState } from "react";
import styles from "./BeamTrace.module.scss";

interface Trace {
  d: string;
  color: string;
  delay: number;
}

const TV_QUERY = "(min-width: 68.76rem)";

type Point = [number, number];

// The outline of a window frame: chamfered top-left and bottom-right corners.
function frameOutline(rect: DOMRect, k: number): Point[] {
  const { left: x, top: y, width: w, height: h } = rect;
  return [
    [x + k, y],
    [x + w, y],
    [x + w, y + h - k],
    [x + w - k, y + h],
    [x, y + h],
    [x, y + k],
  ];
}

function toPath(points: Point[]) {
  return (
    points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`).join("") + "Z"
  );
}

// Start the outline at the corner nearest a point, so the beam appears to set
// off from there.
function startNearest(points: Point[], [ox, oy]: Point) {
  let best = 0;
  points.forEach(([x, y], i) => {
    const [bx, by] = points[best] as Point;
    if (Math.hypot(x - ox, y - oy) < Math.hypot(bx - ox, by - oy)) {
      best = i;
    }
  });
  return [...points.slice(best), ...points.slice(0, best)];
}

interface BeamTraceProps {
  // Elements whose frames get traced (a CSS selector).
  targets: string;
  // Trace only targets inside this element (a CSS selector); default: page.
  within?: string;
  // Black the screen first and fade the content up after (phase change).
  shade?: boolean;
  // Where the beam starts each frame: reading order from the top-left, or from
  // the centre of `within` outwards (both frames of a duel start at the VS).
  origin?: "reading" | "center";
  stagger?: number;
  zIndex?: number;
  // Custom property holding each frame's colour (falls back to `color`).
  colorVar?: string;
  // Wait this long before measuring (let an opening dialog settle).
  after?: number;
}

// TV only, decorative: the beam traces window frames in their own colour and
// the lines then decay like phosphor (DESIGN.md §6). Never blocks input.
export default function BeamTrace({
  targets,
  within,
  shade = false,
  origin = "reading",
  stagger = 0.07,
  zIndex = 70,
  colorVar = "--wc",
  after = 0,
}: BeamTraceProps) {
  const [traces, setTraces] = useState<Trace[]>();

  useLayoutEffect(() => {
    if (
      !window.matchMedia(TV_QUERY).matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const measure = () => {
      const scope = within ? document.querySelector(within) : document;
      if (!scope) {
        return;
      }
      const k =
        parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.9;
      const scopeRect =
        scope instanceof Element
          ? scope.getBoundingClientRect()
          : new DOMRect(0, 0, window.innerWidth, window.innerHeight);
      const centre: Point = [
        scopeRect.left + scopeRect.width / 2,
        scopeRect.top + scopeRect.height / 2,
      ];
      const frames = [...scope.querySelectorAll<HTMLElement>(targets)]
        .map((frame) => ({ frame, rect: frame.getBoundingClientRect() }))
        .filter(
          ({ rect }) =>
            rect.width > 40 &&
            rect.height > 30 &&
            rect.bottom > 0 &&
            rect.top < window.innerHeight,
        )
        .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);
      setTraces(
        frames.map(({ frame, rect }, index) => {
          let points = frameOutline(rect, k);
          if (origin === "center") {
            points = startNearest(points, centre);
          }
          const style = getComputedStyle(frame);
          return {
            d: toPath(points),
            color: style.getPropertyValue(colorVar).trim() || style.color,
            delay: origin === "center" ? 0 : index * stagger,
          };
        }),
      );
    };
    if (!after) {
      measure();
      return;
    }
    const timer = setTimeout(measure, after);
    return () => clearTimeout(timer);
  }, [targets, within, origin, stagger, colorVar, after]);

  if (!traces) {
    return null;
  }

  return (
    <div
      className={styles.Beam}
      style={{ zIndex }}
      aria-hidden
      data-shade={shade || undefined}
    >
      {shade ? <div className={styles.Shade} /> : null}
      <svg className={styles.Traces} width="100%" height="100%">
        {traces.map((trace, index) => (
          <path
            key={index}
            d={trace.d}
            pathLength={1}
            style={
              {
                "--c": trace.color,
                "--delay": `${trace.delay}s`,
              } as CSSProperties
            }
          />
        ))}
      </svg>
    </div>
  );
}
