import { CSSProperties } from "react";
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

// The printed card's silhouette, small: for lists and headers. The front is
// the card still to be played; the back (`played`) is its mirror, muted, for a
// card whose primary has been used this round.
export function StrategyCardMini({
  number,
  height = 36,
  faded = false,
  played = false,
  label,
}: {
  number: number;
  height?: number;
  faded?: boolean;
  played?: boolean;
  label?: string;
}) {
  const ring = height >= 32;
  return (
    <svg
      className={`${styles.Mini} ${faded ? styles.faded : ""} ${
        played ? styles.played : ""
      }`}
      style={colorVars(number)}
      width={Math.round(height * 0.8)}
      height={height}
      viewBox="0 0 40 50"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {played ? (
        <>
          <path
            className={styles.Outline}
            d="M38.6 1.4H3.9L1.4 3.9L17.3 48.6H38.6Z"
            fill="var(--panel-1)"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {ring ? (
            <circle
              className={styles.Outline}
              cx="24.5"
              cy="19"
              r="10"
              fill="none"
              strokeWidth="1.6"
            />
          ) : null}
          <text
            x="24.5"
            y="19.5"
            textAnchor="middle"
            dominantBaseline="central"
            className={styles.BackNumber}
            fontSize={ring ? 15 : 21}
          >
            {number}
          </text>
        </>
      ) : (
        <>
          <path
            className={styles.Outline}
            d="M1.4 1.4H36.1L38.6 3.9L22.7 48.6H1.4Z"
            fill="var(--panel-1)"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            className={styles.Corner}
            d="M14 0H36.5L40 3.5L33.3 22.5H19.5L14 17Z"
          />
          <text
            x="26"
            y="11.5"
            textAnchor="middle"
            dominantBaseline="central"
            className={styles.MiniNumber}
          >
            {number}
          </text>
        </>
      )}
    </svg>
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
