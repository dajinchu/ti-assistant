"use client";

import Link from "next/link";
import { CSSProperties } from "react";
import FactionIcon from "../../../../src/components/FactionIcon/FactionIcon";
import { useGameId } from "../../../../src/context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../src/context/factionDataHooks";
import { useOrderedFactionIds } from "../../../../src/context/gameDataHooks";
import styles from "./game-page.module.scss";

export default function FactionLinks() {
  const orderedFactionIds = useOrderedFactionIds("MAP");
  return (
    <div className={styles.Seats}>
      {orderedFactionIds.map((factionId) => {
        return <FactionLink key={factionId} factionId={factionId} />;
      })}
    </div>
  );
}

// One row per seat: emblem, faction name in its colour, player name below.
function FactionLink({ factionId }: { factionId: FactionId }) {
  const gameId = useGameId();
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);

  return (
    <Link
      className={styles.Seat}
      href={`/game/${gameId}/${factionId}`}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <span className={styles.SeatIcon}>
        <FactionIcon factionId={factionId} size="100%" />
      </span>
      <span className={styles.SeatNames}>
        <span className={styles.SeatFaction}>{names.name}</span>
        {names.playerName ? (
          <span className={styles.SeatPlayer}>{names.playerName}</span>
        ) : null}
      </span>
      <span className={styles.SeatChevron} aria-hidden="true" />
    </Link>
  );
}
