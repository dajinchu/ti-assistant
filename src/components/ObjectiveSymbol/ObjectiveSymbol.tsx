import Image from "next/image";
import { CSSProperties } from "react";
import ObjectivesMenuSVG from "../../icons/ui/ObjectivesMenu";
import PromissoryMenuSVG from "../../icons/ui/PromissoryMenu";
import RelicMenuSVG from "../../icons/ui/RelicMenu";
import { StrategyCardMini } from "../StrategyCardMark/StrategyCardMark";
import styles from "./ObjectiveSymbol.module.scss";

export type SymbolKind =
  | "STAGE ONE"
  | "STAGE TWO"
  | "SECRET"
  | "CUSTODIANS"
  | "IMPERIAL"
  | "SUPPORT"
  | "ALLIANCE"
  | "RELIC";

export const STAGE_COLORS = {
  "STAGE ONE": "orange",
  "STAGE TWO": "royalblue",
  SECRET: "red",
} as const;

// The in-game symbols for each kind of scoring source, drawn from the icons
// and art the app already has: the objective card octagon (tinted per stage,
// with a numeral), the custodians token, the Imperial strategy card, and the
// promissory note card.
export default function ObjectiveSymbol({
  kind,
  size = 24,
}: {
  kind: SymbolKind;
  size?: number;
}) {
  const box = { width: size, height: size } as CSSProperties;
  switch (kind) {
    case "STAGE ONE":
    case "STAGE TWO":
    case "SECRET": {
      const color = STAGE_COLORS[kind];
      const numeral =
        kind === "STAGE ONE" ? "I" : kind === "STAGE TWO" ? "II" : null;
      return (
        <span className={styles.Symbol} style={box} aria-hidden>
          <ObjectivesMenuSVG borderColor={color} color={color} />
          {numeral ? (
            <span
              className={styles.Numeral}
              style={{ background: color, fontSize: Math.max(8, size * 0.36) }}
            >
              {numeral}
            </span>
          ) : null}
        </span>
      );
    }
    case "CUSTODIANS":
      return (
        <span className={styles.Symbol} style={box} aria-hidden>
          <Image
            src="/images/custodians.png"
            alt=""
            fill
            sizes={`${size * 2}px`}
            style={{ objectFit: "contain" }}
          />
        </span>
      );
    case "IMPERIAL":
      return (
        <span className={styles.Symbol} style={box} aria-hidden>
          <StrategyCardMini number={8} height={size} />
        </span>
      );
    case "RELIC":
      return (
        <span className={styles.Symbol} style={box} aria-hidden>
          <RelicMenuSVG color="var(--relic-color)" />
        </span>
      );
    case "SUPPORT":
    case "ALLIANCE":
      return (
        <span
          className={styles.Symbol}
          style={{ width: size * 1.25, height: size }}
          aria-hidden
        >
          <PromissoryMenuSVG color="var(--passed-text)" />
        </span>
      );
  }
}
