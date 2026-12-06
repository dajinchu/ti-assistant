"use client";

import { ReactNode, useRef, useState } from "react";
import { useIntl } from "react-intl";
import styles from "./InstallTakeover.module.scss";
import { AddIcon, DotsIcon, ShareIcon } from "./icons";

// The iOS steps. Each step draws a simple illustrated frame of the Safari UI
// (grey shapes, not Apple artwork). To use real screenshots instead, drop PNGs
// at public/images/install/ios-1.png ... ios-4.png (any phone-shaped aspect,
// about 390x560 works well). If a file loads it replaces the drawn frame for
// that step; otherwise the drawing stays. Edit STEPS to add or remove steps.
const STEPS: { id: number; image: string }[] = [
  { id: 1, image: "/images/install/ios-1.png" },
  { id: 2, image: "/images/install/ios-2.png" },
  { id: 3, image: "/images/install/ios-3.png" },
  { id: 4, image: "/images/install/ios-4.png" },
];

function Ring({
  x,
  y,
  w,
  h,
  r,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}) {
  return (
    <>
      <rect
        className={styles.RingGlow}
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
      />
      <rect className={styles.Ring} x={x} y={y} width={w} height={h} rx={r} />
    </>
  );
}

function Bars({
  y,
  widths,
  x = 16,
}: {
  y: number;
  widths: number[];
  x?: number;
}) {
  return (
    <>
      {widths.map((w, i) => (
        <rect
          key={i}
          className={styles.Bar}
          x={x}
          y={y + i * 11}
          width={w}
          height="5"
          rx="2.5"
        />
      ))}
    </>
  );
}

function Page() {
  return (
    <>
      <rect className={styles.Page} width="200" height="300" />
      <rect className={styles.Bar} x="16" y="30" width="90" height="9" rx="4" />
      <Bars y={50} widths={[168, 150, 160]} />
      <rect
        className={styles.Block}
        x="16"
        y="92"
        width="168"
        height="70"
        rx="6"
      />
      <Bars y={174} widths={[168, 140, 156, 120]} />
    </>
  );
}

function Frame({ step }: { step: number }) {
  const intl = useIntl();
  const share = intl.formatMessage({
    id: "XdgdKS",
    defaultMessage: "Share",
    description: "Name of the Share action in the iPhone browser menu.",
  });
  const more = intl.formatMessage({
    id: "Dk6c1o",
    defaultMessage: "More",
    description:
      "Name of a menu entry in the iPhone browser that may hold Add to Home Screen.",
  });
  const add = intl.formatMessage({
    id: "TMaFHI",
    defaultMessage: "Add to Home Screen",
    description:
      "Name of the iPhone menu action that installs a website as an app.",
  });
  const addButton = intl.formatMessage({
    id: "VyghAo",
    defaultMessage: "Add",
    description:
      "Name of the Add button in the iPhone Add to Home Screen dialog.",
  });

  let body: ReactNode;
  if (step === 1) {
    body = (
      <>
        <Page />
        <rect className={styles.Chrome} y="244" width="200" height="56" />
        <path className={styles.Glyph} d="M24 272l-6 6 6 6" />
        <rect
          className={styles.Pill}
          x="38"
          y="259"
          width="100"
          height="26"
          rx="13"
        />
        <rect
          className={styles.Bar}
          x="60"
          y="269"
          width="56"
          height="5"
          rx="2.5"
        />
        <g className={styles.GlyphFill}>
          <circle cx="156" cy="272" r="2.4" />
          <circle cx="166" cy="272" r="2.4" />
          <circle cx="176" cy="272" r="2.4" />
        </g>
        <Ring x={146} y={258} w={40} h={28} r={14} />
      </>
    );
  } else if (step === 2) {
    body = (
      <>
        <Page />
        <rect className={styles.Dim} width="200" height="300" />
        <rect
          className={styles.Sheet}
          x="30"
          y="120"
          width="164"
          height="170"
          rx="14"
        />
        <rect
          className={styles.Row}
          x="38"
          y="130"
          width="148"
          height="30"
          rx="8"
        />
        <g
          transform="translate(156 135) scale(0.8)"
          className={styles.GlyphStroke}
        >
          <ShareIcon width="24" height="24" />
        </g>
        <text className={styles.Label} x="48" y="149">
          {share}
        </text>
        <Bars y={172} widths={[110, 90]} x={48} />
        <Bars y={206} widths={[100, 120]} x={48} />
        <Bars y={240} widths={[90, 110]} x={48} />
        <Ring x={34} y={126} w={156} h={38} r={10} />
      </>
    );
  } else if (step === 3) {
    body = (
      <>
        <Page />
        <rect className={styles.Dim} width="200" height="300" />
        <rect
          className={styles.Sheet}
          x="0"
          y="70"
          width="200"
          height="230"
          rx="16"
        />
        <rect
          className={styles.Bar}
          x="16"
          y="86"
          width="70"
          height="7"
          rx="3.5"
        />
        {[0, 1, 2, 3].map((i) => (
          <circle
            key={i}
            className={styles.Bar}
            cx={32 + i * 46}
            cy="122"
            r="15"
          />
        ))}
        <rect
          className={styles.Row}
          x="12"
          y="152"
          width="176"
          height="122"
          rx="10"
        />
        <rect
          className={styles.Bar}
          x="26"
          y="166"
          width="70"
          height="6"
          rx="3"
        />
        <text className={styles.LabelDim} x="26" y="200">
          {more}
        </text>
        <path className={styles.GlyphDim} d="M170 193l5 5-5 5" />
        <line className={styles.Rule} x1="24" x2="176" y1="212" y2="212" />
        <text className={styles.Label} x="26" y="240">
          {add}
        </text>
        <g
          transform="translate(152 226) scale(0.75)"
          className={styles.GlyphStroke}
        >
          <AddIcon width="24" height="24" />
        </g>
        <Ring x={16} y={220} w={168} h={32} r={9} />
      </>
    );
  } else {
    body = (
      <>
        <rect className={styles.Sheet} width="200" height="300" />
        <text className={styles.LabelSmall} x="84" y="30" textAnchor="middle">
          {add}
        </text>
        <text className={styles.Label} x="184" y="30" textAnchor="end">
          {addButton}
        </text>
        <Ring x={144} y={14} w={46} h={24} r={8} />
        <rect
          className={styles.Row}
          x="12"
          y="56"
          width="176"
          height="64"
          rx="10"
        />
        <image
          href="/images/apple-touch-icon.png"
          x="22"
          y="66"
          width="44"
          height="44"
        />
        <rect
          className={styles.Bar}
          x="78"
          y="78"
          width="80"
          height="7"
          rx="3.5"
        />
        <rect
          className={styles.Bar}
          x="78"
          y="94"
          width="60"
          height="5"
          rx="2.5"
        />
        <Bars y={140} widths={[150, 120]} />
      </>
    );
  }
  return (
    <svg className={styles.Svg} viewBox="0 0 200 300" aria-hidden>
      <defs>
        <clipPath id={`frame-clip-${step}`}>
          <rect width="200" height="300" rx="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#frame-clip-${step})`}>{body}</g>
    </svg>
  );
}

function Caption({ step }: { step: number }) {
  const intl = useIntl();
  let content: ReactNode;
  if (step === 1) {
    content = (
      <>
        <DotsIcon className={styles.CapIcon} />
        <span className={styles.CapDim}>
          {intl.formatMessage({
            id: "XtEKZ5",
            defaultMessage: "or",
            description:
              "Joins two alternatives, as in: this icon or that icon.",
          })}
        </span>
        <ShareIcon className={styles.CapIcon} />
      </>
    );
  } else if (step === 2) {
    content = (
      <>
        <ShareIcon className={styles.CapIcon} />
        {intl.formatMessage({
          id: "XdgdKS",
          defaultMessage: "Share",
          description: "Name of the Share action in the iPhone browser menu.",
        })}
      </>
    );
  } else if (step === 3) {
    content = (
      <>
        <AddIcon className={styles.CapIcon} />
        {intl.formatMessage({
          id: "TMaFHI",
          defaultMessage: "Add to Home Screen",
          description:
            "Name of the iPhone menu action that installs a website as an app.",
        })}
      </>
    );
  } else {
    content = intl.formatMessage({
      id: "VyghAo",
      defaultMessage: "Add",
      description:
        "Name of the Add button in the iPhone Add to Home Screen dialog.",
    });
  }
  return (
    <div className={styles.Caption}>
      <span className={styles.Num}>{step}</span>
      {content}
    </div>
  );
}

function StepImage({ src }: { src: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`${styles.Photo} ${loaded ? styles.loaded : ""}`}
      src={src}
      alt=""
      onLoad={() => setLoaded(true)}
    />
  );
}

// Horizontal swipeable steps with dots. Returns the carousel plus the state the
// sheet needs to drive its primary button.
export function useIosSteps() {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function scrollTo(i: number) {
    const el = scroller.current;
    const child = el?.children[i] as HTMLElement | undefined;
    if (el && child) {
      el.scrollTo({
        left: child.offsetLeft - (el.clientWidth - child.clientWidth) / 2,
        behavior: "smooth",
      });
    }
  }

  const view = (
    <div className={styles.Carousel}>
      <div
        className={styles.Scroller}
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          const center = el.scrollLeft + el.clientWidth / 2;
          let best = 0;
          let bestDist = Infinity;
          Array.from(el.children).forEach((c, i) => {
            const child = c as HTMLElement;
            const dist = Math.abs(
              child.offsetLeft + child.clientWidth / 2 - center,
            );
            if (dist < bestDist) {
              bestDist = dist;
              best = i;
            }
          });
          setIndex(best);
        }}
      >
        {STEPS.map((step) => (
          <div className={styles.Step} key={step.id}>
            <div className={styles.FrameBox}>
              <Frame step={step.id} />
              <StepImage src={step.image} />
            </div>
            <Caption step={step.id} />
          </div>
        ))}
      </div>
      <div className={styles.Dots}>
        {STEPS.map((step, i) => (
          <button
            key={step.id}
            className={`${styles.Dot} ${i === index ? styles.on : ""}`}
            onClick={() => scrollTo(i)}
            aria-label={`${step.id}`}
          />
        ))}
      </div>
    </div>
  );

  return {
    view,
    index,
    last: index === STEPS.length - 1,
    next: () => scrollTo(Math.min(index + 1, STEPS.length - 1)),
  };
}
