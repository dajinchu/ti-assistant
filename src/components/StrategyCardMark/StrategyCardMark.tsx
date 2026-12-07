import { CSSProperties, ReactNode } from "react";
import styles from "./StrategyCardMark.module.scss";

// Strategy card colours are keyed by initiative number (1-8).
export function strategyCardNumber(card: {
  id: string;
  order: number;
}): number {
  const base = STRATEGY_NUMBER[card.id];
  return base ?? card.order;
}

const STRATEGY_NUMBER: Record<string, number> = {
  Leadership: 1,
  Lux: 1,
  Diplomacy: 2,
  Noctis: 2,
  Politics: 3,
  Tyrannus: 3,
  Construction: 4,
  Civitas: 4,
  Trade: 5,
  Amicus: 5,
  Warfare: 6,
  Calamitas: 6,
  Technology: 7,
  Magus: 7,
  Imperial: 8,
  Aeterna: 8,
};

function colorVars(n: number): CSSProperties {
  const valid = n >= 1 && n <= 8;
  return {
    "--cc": valid ? `var(--sc-${n})` : "var(--passed-text)",
    "--ctx": valid ? `var(--sc-${n}-fg)` : "var(--background-color)",
  } as CSSProperties;
}

// The printed card's silhouette, small: for lists and headers.
export function StrategyCardMini({
  number,
  height = 36,
  faded = false,
  label,
}: {
  number: number;
  height?: number;
  faded?: boolean;
  label?: string;
}) {
  return (
    <svg
      className={`${styles.Mini} ${faded ? styles.faded : ""}`}
      style={colorVars(number)}
      width={Math.round(height * 0.8)}
      height={height}
      viewBox="0 0 40 50"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d="M0 0H40V25L31 50H0Z" fill="var(--bd)" />
      <path d="M3.2 3.2H36.8V24.4L28.7 46.8H3.2Z" fill="var(--panel-1)" />
      <path
        d="M3 10.5H8.5L13 6"
        stroke="var(--bd)"
        strokeWidth="2.2"
        fill="none"
      />
      <path d="M6 28.5H32.1L27 43H6Z" fill="var(--panel-3)" />
      <path d="M13 0H40V25H19L13 19Z" fill="var(--bd)" />
      <text
        x="27.3"
        y="12.8"
        textAnchor="middle"
        dominantBaseline="central"
        className={styles.MiniNumber}
      >
        {number}
      </text>
    </svg>
  );
}

// XR gives the x of the card's slanted right edge at height y.
function xr(y: number, inset: number) {
  return (400 - inset * 1.0308 - (y - 100) / 4).toFixed(1);
}

// The large card: name tab, number box, and two inner panels that hold
// whatever the caller passes (trade goods, the holder).
export function StrategyCardBig({
  number,
  name,
  faded = false,
  upper,
  lower,
  onClick,
  disabled,
  extra = 0,
}: {
  number: number;
  name: string;
  faded?: boolean;
  upper?: ReactNode;
  lower?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  // Extra height in viewBox units (the card is 400 wide, 500 tall at 0),
  // shared between the two inner panels.
  extra?: number;
}) {
  const nameSize = name.length > 10 ? 29 : 34;
  const h = 500 + extra;
  const half = extra / 2;
  const pct = (n: number) => `${((n / h) * 100).toFixed(3)}%`;
  const body = (
    <>
      <svg className={styles.Svg} viewBox={`0 0 400 ${h}`} aria-hidden="true">
        <path d={`M0 0H400V100L${xr(h, 0)} ${h}H0Z`} fill="var(--bd)" />
        <path
          d={`M12 12H388V98.4L${xr(h - 12, 12)} ${h - 12}H12Z`}
          fill="var(--panel-1)"
        />
        <path
          d={`M12 ${270 + half}L22 ${280 + half}V${300 + half}L12 ${310 + half}Z`}
          fill="var(--bd)"
        />
        <path
          d="M12 60H262L290 32"
          fill="none"
          stroke="var(--bd)"
          strokeWidth="6"
        />
        <path d="M284 0H400V100H310L284 74Z" fill="var(--bd)" />
        <path d="M296 12H388V88H315L296 69Z" fill="var(--panel-1)" />
        <text
          x="343"
          y="52"
          textAnchor="middle"
          dominantBaseline="central"
          className={styles.BigNumber}
        >
          {number}
        </text>
        <text x="28" y="47" className={styles.BigName} fontSize={nameSize}>
          {name.toUpperCase()}
        </text>
        <path
          d={`M26 88L42 72H268L308 112H${xr(112, 24)}L${xr(286 + half, 24)} ${286 + half}H42L26 ${270 + half}Z`}
          fill="var(--panel-2)"
        />
        <path
          d={`M42 ${302 + half}H${xr(302 + half, 24)}L${xr(476 + extra, 24)} ${476 + extra}H26V${318 + half}Z`}
          fill="var(--panel-2)"
        />
      </svg>
      <div
        className={styles.Upper}
        style={extra ? { top: pct(112), height: pct(174 + half) } : undefined}
      >
        {upper}
      </div>
      <div
        className={styles.Lower}
        style={
          extra ? { top: pct(302 + half), height: pct(174 + half) } : undefined
        }
      >
        {lower}
      </div>
    </>
  );
  const className = `${styles.Big} ${faded ? styles.faded : ""} ${
    onClick ? styles.clickable : ""
  }`;
  const style = {
    ...colorVars(number),
    ...(extra ? { aspectRatio: `400 / ${h}` } : null),
  };
  if (onClick) {
    return (
      <button
        className={className}
        style={style}
        onClick={onClick}
        disabled={disabled}
      >
        {body}
      </button>
    );
  }
  return (
    <div className={className} style={style}>
      {body}
    </div>
  );
}

// The simplest mark: the card number in a box filled with the card colour.
// Legible at button size.
export function StrategyCardNumber({ number }: { number: number }) {
  return (
    <span className={styles.NumberTag} style={colorVars(number)}>
      {number}
    </span>
  );
}
