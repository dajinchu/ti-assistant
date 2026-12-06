"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useGameId } from "../../../../src/context/dataHooks";
import { useFactionDisplayNameObject } from "../../../../src/context/factionDataHooks";
import {
  factionFromPathname,
  markLaunched,
  writeLastGame,
} from "../../../../src/util/lastGame";
import { useDevReloadOnReturn } from "../../../../src/util/useDevReloadOnReturn";

// Stores the game (and faction page) being viewed so the home page can offer
// to resume it. Renders nothing.
export default function RememberGame() {
  useDevReloadOnReturn();
  const pathname = usePathname();
  const gameId = useGameId();
  const factionId = gameId ? factionFromPathname(pathname, gameId) : undefined;

  if (factionId) {
    return <RememberFaction gameId={gameId} factionId={factionId} />;
  }
  return <Remember gameId={gameId} />;
}

function Remember({ gameId }: { gameId: string }) {
  useEffect(() => {
    markLaunched();
    if (gameId) {
      writeLastGame({ gameId });
    }
  }, [gameId]);
  return null;
}

function RememberFaction({
  gameId,
  factionId,
}: {
  gameId: string;
  factionId: string;
}) {
  const { name } = useFactionDisplayNameObject(factionId as FactionId);
  const loaded = name !== "Loading Faction...";
  useEffect(() => {
    markLaunched();
    writeLastGame({
      gameId,
      factionId,
      factionName: loaded ? name : undefined,
    });
  }, [gameId, factionId, name, loaded]);
  return null;
}
