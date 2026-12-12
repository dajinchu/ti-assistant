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

// Neon: the card is its number, glowing in the card colour. A played card
// (`played`) or one out of reach (`faded`) drops to a dim outline digit.
// Width and height match the old card silhouette so layouts keep their slots.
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
  const dim = faded || played;
  return (
    <span
      className={`${styles.Mini} ${dim ? styles.dim : ""}`}
      style={{
        ...colorVars(number),
        width: Math.round(height * 0.8),
        height,
        fontSize: Math.round(height * 0.92),
      }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {number}
    </span>
  );
}

// The simplest mark: the card number in the card colour, for inline use.
export function StrategyCardNumber({ number }: { number: number }) {
  return (
    <span className={styles.NumberTag} style={colorVars(number)}>
      {number}
    </span>
  );
}
