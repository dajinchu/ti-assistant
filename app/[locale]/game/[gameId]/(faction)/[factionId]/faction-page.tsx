"use client";

import { useEffect } from "react";
import { useGameId } from "../../../../../../src/context/dataHooks";
import { useFaction } from "../../../../../../src/context/factionDataHooks";
import { setGameId } from "../../../../../../src/util/api/util";
import FactionContent from "./elements/FactionContent";
import FactionHeader from "./elements/FactionHeader";
import styles from "./faction-page.module.scss";

export default function FactionPage({ factionId }: { factionId: FactionId }) {
  const faction = useFaction(factionId);
  const gameId = useGameId();

  useEffect(() => {
    setGameId(gameId);
  }, [gameId]);

  if (!faction) {
    return null;
  }

  return (
    <div className={styles.Page}>
      <FactionHeader factionId={factionId} />
      <FactionContent factionId={factionId} />
    </div>
  );
}
