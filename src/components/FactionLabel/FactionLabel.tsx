import { CSSProperties } from "react";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../context/factionDataHooks";
import FactionIcon from "../FactionIcon/FactionIcon";
import styles from "./FactionLabel.module.scss";

// A faction paired with its player, so people who don't know every emblem or
// faction can still tell who is who.
//   inline:  [emblem] Player · Faction
//   stacked: [emblem] Faction
//                     Player
// Without a player name it is just the faction (short name when long).
export default function FactionLabel({
  factionId,
  layout = "inline",
  iconSize,
  colored = true,
  short = false,
  className,
}: {
  factionId: FactionId;
  layout?: "inline" | "stacked";
  iconSize?: number;
  colored?: boolean;
  // Always use the short faction name, e.g. "Muaat" for Embers of Muaat.
  short?: boolean;
  className?: string;
}) {
  const names = useFactionDisplayNameObject(factionId);
  const colors = useFactionColors(factionId);
  const player = names.playerName;
  const faction =
    short || player || names.name.length > 16 ? names.shortName : names.name;
  const style = colored ? ({ "--fc": colors.color } as CSSProperties) : {};

  return (
    <span
      className={`${styles.FactionLabel} ${styles[layout]} ${className ?? ""}`}
      style={style}
      title={player ? `${player} · ${names.name}` : names.name}
    >
      {iconSize ? (
        <span className={styles.Icon} data-part="label-icon">
          <FactionIcon factionId={factionId} size={iconSize} />
        </span>
      ) : null}
      {layout === "stacked" ? (
        <span className={styles.Text} data-part="label-text">
          <span className={styles.Faction} data-part="label-faction">{faction}</span>
          {player ? <span className={styles.Player} data-part="label-player">{player}</span> : null}
        </span>
      ) : (
        <span className={styles.Text} data-part="label-text">
          {player ? (
            <>
              <span className={styles.Player} data-part="label-player">{player}</span>
              <span className={styles.Dot} data-part="label-dot">·</span>
            </>
          ) : null}
          <span className={styles.Faction} data-part="label-faction">{faction}</span>
        </span>
      )}
    </span>
  );
}
