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
}: {
  number: number;
  name: string;
  faded?: boolean;
  upper?: ReactNode;
  lower?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const nameSize = name.length > 10 ? 29 : 34;
  const body = (
    <>
      <svg className={styles.Svg} viewBox="0 0 400 500" aria-hidden="true">
        <path d="M0 0H400V100L300 500H0Z" fill="var(--bd)" />
        <path d="M12 12H388V98.4L290.6 488H12Z" fill="var(--panel-1)" />
        <path d="M12 270L22 280V300L12 310Z" fill="var(--bd)" />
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
          d={`M26 88L42 72H268L308 112H${xr(112, 24)}L${xr(286, 24)} 286H42L26 270Z`}
          fill="var(--panel-2)"
        />
        <path
          d={`M42 302H${xr(302, 24)}L${xr(476, 24)} 476H26V318Z`}
          fill="var(--panel-2)"
        />
      </svg>
      <div className={styles.Upper}>{upper}</div>
      <div className={styles.Lower}>{lower}</div>
    </>
  );
  const className = `${styles.Big} ${faded ? styles.faded : ""} ${
    onClick ? styles.clickable : ""
  }`;
  if (onClick) {
    return (
      <button
        className={className}
        style={colorVars(number)}
        onClick={onClick}
        disabled={disabled}
      >
        {body}
      </button>
    );
  }
  return (
    <div className={className} style={colorVars(number)}>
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
