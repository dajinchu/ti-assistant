import { CSSProperties } from "react";
import { SymbolX } from "../../icons/svgs";
import { em } from "../../util/util";
import SiteLogo from "../SiteLogo/SiteLogo";
import styles from "./FactionIcon.module.scss";

type Size = `${number}%` | number;

interface FactionIconProps {
  factionId?: FactionId | "None";
  size: Size;
}

interface FactionIconCSS extends CSSProperties {
  "--size": string;
}

// Faction emblems are stroked SVG line art (DESIGN.md §3: a vector display).
// Each file in /images/factions-svg has a base group (#b, the silhouette) and
// a detail group (#d) that only draws when the icon is large enough. Strokes
// take the player's colour (--emblem, published per faction by
// FactionColorVars) at the --beam width at every size. Most files are traced
// by ti-assistant-redesigns/pw/emblem-svg.js; emblems whose overlapping shapes
// don't trace cleanly are drawn by hand in pw/emblems-hand/draw.py (run it
// after the tracer).
export default function FactionIcon({ factionId, size }: FactionIconProps) {
  const style: FactionIconCSS = {
    "--size": typeof size === "string" ? size : em(size),
  };

  if (!factionId) {
    return (
      <div className={styles.FactionIcon} style={style}>
        <SiteLogo />
      </div>
    );
  }
  if (factionId === "None") {
    return (
      <div className={styles.FactionIcon} style={style}>
        <SymbolX />
      </div>
    );
  }

  const href = `/images/factions-svg/${encodeURIComponent(factionId.replace("'", ""))}.svg`;

  return (
    <div
      className={styles.FactionIcon}
      style={style}
      data-faction={factionId}
      role="img"
      aria-label={`${factionId} Icon`}
    >
      <svg className={styles.Line} viewBox="0 0 100 100" aria-hidden>
        <use href={`${href}#b`} />
        <use className={styles.Detail} href={`${href}#d`} />
      </svg>
    </div>
  );
}
