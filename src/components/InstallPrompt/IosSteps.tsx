"use client";

import { ReactNode } from "react";
import { useIntl } from "react-intl";
import { safariMajorVersion } from "../../util/install";
import styles from "./InstallTakeover.module.scss";
import { AddIcon, PageMenuIcon, ShareIcon } from "./icons";

// The iOS Safari steps, all visible at once as a stack. iOS 26 moved Share
// into the address bar's page menu; older versions have it in the toolbar. Each
// step has a small drawing of the control to tap (grey shapes, not Apple
// artwork) and its name.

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

function Thumb({ children }: { children: ReactNode }) {
  return (
    <svg className={styles.Thumb} viewBox="0 0 160 64" aria-hidden>
      {children}
    </svg>
  );
}

// 1. The page menu button at the left of the address bar.
function AddressBar() {
  return (
    <Thumb>
      <rect className={styles.Page} width="160" height="64" />
      <circle className={styles.Pill} cx="20" cy="34" r="15" />
      <path className={styles.Glyph} d="M23 28l-6 6 6 6" />
      <rect
        className={styles.Pill}
        x="42"
        y="19"
        width="88"
        height="30"
        rx="15"
      />
      <g transform="translate(49 25)" className={styles.GlyphStroke}>
        <PageMenuIcon width="18" height="18" />
      </g>
      <rect className={styles.Bar} x="74" y="31" width="44" height="6" rx="3" />
      <circle className={styles.Pill} cx="146" cy="34" r="15" />
      <Ring x={44} y={21} w={26} h={26} r={13} />
    </Thumb>
  );
}

// 2. Share in that menu.
function MenuShare({ label }: { label: string }) {
  return (
    <Thumb>
      <rect className={styles.Sheet} width="160" height="64" rx="12" />
      <g transform="translate(14 8)" className={styles.GlyphStroke}>
        <ShareIcon width="18" height="18" />
      </g>
      <text className={styles.Label} x="40" y="22">
        {label}
      </text>
      <rect
        className={styles.Bar}
        x="14"
        y="42"
        width="16"
        height="12"
        rx="3"
      />
      <rect className={styles.Bar} x="40" y="45" width="84" height="6" rx="3" />
      <Ring x={6} y={4} w={148} h={28} r={9} />
    </Thumb>
  );
}

// 3. View More: the last round button in the share sheet's action row.
function ViewMore() {
  return (
    <Thumb>
      <rect className={styles.Sheet} width="160" height="64" rx="12" />
      {[22, 60, 98, 136].map((cx) => (
        <circle key={cx} className={styles.Row} cx={cx} cy="27" r="15" />
      ))}
      <g className={styles.Glyph}>
        <rect x="17" y="21" width="9" height="11" rx="2" />
        <path d="M20 21v-2h7v10h-1" />
        <path d="M56 20v14l4-4 4 4v-14z" />
        <circle cx="94" cy="28" r="3.5" />
        <circle cx="102" cy="28" r="3.5" />
        <path d="M130 25l6 6 6-6" />
      </g>
      {[22, 60, 98, 136].map((cx) => (
        <rect
          key={cx}
          className={styles.Bar}
          x={cx - 12}
          y="50"
          width="24"
          height="5"
          rx="2.5"
        />
      ))}
      <Ring x={119} y={10} w={34} h={34} r={17} />
    </Thumb>
  );
}

// 4. Add to Home Screen in the list below.
function AddRow({ label }: { label: string }) {
  return (
    <Thumb>
      <rect className={styles.Sheet} width="160" height="64" rx="12" />
      <rect className={styles.Bar} x="14" y="8" width="16" height="12" rx="3" />
      <rect className={styles.Bar} x="40" y="11" width="70" height="6" rx="3" />
      <line className={styles.Rule} x1="40" x2="152" y1="28" y2="28" />
      <g transform="translate(13 36)" className={styles.GlyphStroke}>
        <AddIcon width="18" height="18" />
      </g>
      <text
        className={styles.Label}
        x="38"
        y="50"
        textLength="110"
        lengthAdjust="spacingAndGlyphs"
      >
        {label}
      </text>
      <Ring x={6} y={32} w={148} h={27} r={9} />
    </Thumb>
  );
}

// 5. The Add button, with Open as Web App left on.
function AddButton({ label }: { label: string }) {
  return (
    <Thumb>
      <rect className={styles.Sheet} width="160" height="64" rx="12" />
      <circle className={styles.Row} cx="20" cy="18" r="11" />
      <path className={styles.GlyphDim} d="M16 14l8 8M24 14l-8 8" />
      <rect className={styles.Bar} x="42" y="15" width="56" height="6" rx="3" />
      <rect
        className={styles.AddPill}
        x="110"
        y="7"
        width="42"
        height="22"
        rx="11"
      />
      <text className={styles.AddText} x="131" y="22" textAnchor="middle">
        {label}
      </text>
      <Ring x={107} y={4} w={48} h={28} r={14} />
      <rect className={styles.Bar} x="14" y="45" width="70" height="6" rx="3" />
      <rect
        className={styles.Toggle}
        x="118"
        y="39"
        width="30"
        height="18"
        rx="9"
      />
      <circle className={styles.Knob} cx="139" cy="48" r="7" />
    </Thumb>
  );
}

// Before iOS 26: the Share button in the bottom toolbar.
function Toolbar() {
  return (
    <Thumb>
      <rect className={styles.Page} width="160" height="64" />
      <rect className={styles.Chrome} y="20" width="160" height="44" />
      <path className={styles.Glyph} d="M22 36l-6 6 6 6" />
      <path className={styles.GlyphDim} d="M46 36l6 6-6 6" />
      <g transform="translate(69 30)" className={styles.GlyphStroke}>
        <ShareIcon width="22" height="22" />
      </g>
      <path className={styles.GlyphDim} d="M106 35h14v14h-14zM113 35v14" />
      <path className={styles.GlyphDim} d="M138 37h10v10h-10zM141 34h10v10" />
      <Ring x={65} y={26} w={30} h={30} r={8} />
    </Thumb>
  );
}

// Before iOS 26: the Add button, plain text, no Web App switch.
function LegacyAdd({ label }: { label: string }) {
  return (
    <Thumb>
      <rect className={styles.Sheet} width="160" height="64" rx="12" />
      <rect className={styles.Bar} x="14" y="15" width="34" height="6" rx="3" />
      <rect className={styles.Bar} x="60" y="15" width="56" height="6" rx="3" />
      <text className={styles.AddLink} x="146" y="22" textAnchor="end">
        {label}
      </text>
      <Ring x={118} y={6} w={36} h={24} r={8} />
      <rect
        className={styles.Row}
        x="10"
        y="38"
        width="20"
        height="20"
        rx="5"
      />
      <rect className={styles.Bar} x="40" y="45" width="70" height="6" rx="3" />
    </Thumb>
  );
}

export function IosSteps() {
  const intl = useIntl();
  const share = intl.formatMessage({
    id: "XdgdKS",
    defaultMessage: "Share",
    description: "Name of the Share action in the iPhone browser menu.",
  });
  const viewMore = intl.formatMessage({
    id: "QYbjDt",
    defaultMessage: "View More",
    description:
      "Name of the button in the iPhone share sheet that shows more actions.",
  });
  const addToHome = intl.formatMessage({
    id: "TMaFHI",
    defaultMessage: "Add to Home Screen",
    description:
      "Name of the iPhone menu action that installs a website as an app.",
  });
  const add = intl.formatMessage({
    id: "VyghAo",
    defaultMessage: "Add",
    description:
      "Name of the Add button in the iPhone Add to Home Screen dialog.",
  });

  const version = safariMajorVersion();
  const legacy = version !== undefined && version < 26;
  const shareStep = {
    thumb: legacy ? <Toolbar /> : <MenuShare label={share} />,
    caption: (
      <>
        <ShareIcon className={styles.CapIcon} />
        {share}
      </>
    ),
  };
  const addToHomeStep = {
    thumb: <AddRow label={addToHome} />,
    caption: (
      <>
        <AddIcon className={styles.CapIcon} />
        {addToHome}
      </>
    ),
  };
  const steps: { thumb: ReactNode; caption: ReactNode }[] = legacy
    ? [
        shareStep,
        addToHomeStep,
        { thumb: <LegacyAdd label={add} />, caption: add },
      ]
    : [
        {
          thumb: <AddressBar />,
          caption: <PageMenuIcon className={styles.CapIcon} />,
        },
        shareStep,
        { thumb: <ViewMore />, caption: viewMore },
        addToHomeStep,
        { thumb: <AddButton label={add} />, caption: add },
      ];

  return (
    <ol className={styles.Stack}>
      {steps.map((step, i) => (
        <li className={styles.StackStep} key={i}>
          <span className={styles.Num}>{i + 1}</span>
          <span className={styles.ThumbBox}>{step.thumb}</span>
          <span className={styles.StackCaption}>{step.caption}</span>
        </li>
      ))}
    </ol>
  );
}
