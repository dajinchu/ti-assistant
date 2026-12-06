"use client";

import { useEffect } from "react";
import { useGameId } from "../../../../../../src/context/dataHooks";
import { useFaction } from "../../../../../../src/context/factionDataHooks";
import InstallPrompt from "../../../../../../src/components/InstallPrompt/InstallPrompt";
import { setGameId } from "../../../../../../src/util/api/util";
import FactionContent from "./elements/FactionContent";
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
      <InstallPrompt />
      <FactionContent factionId={factionId} />
    </div>
  );
}
