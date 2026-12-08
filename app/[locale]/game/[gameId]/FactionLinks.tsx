"use client";

import Link from "next/link";
import { CSSProperties } from "react";
import { FormattedMessage } from "react-intl";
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
      <div className={styles.SeatsLabel}>
        <FormattedMessage
          id="oq4y6q"
          description="Small heading above the list of players on a game's landing page, where you pick which player you are."
          defaultMessage="Play as"
        />
      </div>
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
