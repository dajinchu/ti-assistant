"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Optional } from "../../../../src/util/types/types";
import { useGameId } from "../../../../src/context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../src/context/factionDataHooks";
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
  useGameManifest(gameId, factionId);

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
  const { color } = useFactionColors(factionId as FactionId);
  const loaded = name !== "Loading Faction...";
  useEffect(() => {
    markLaunched();
    writeLastGame({
      gameId,
      factionId,
      factionName: loaded ? name : undefined,
      factionColor: loaded ? color : undefined,
    });
  }, [gameId, factionId, name, color, loaded]);
  return null;
}

// Point the page's manifest at one whose start URL names this game, so
// Add to Home Screen from here opens straight into it the first time.
function useGameManifest(gameId: string, factionId: Optional<string>) {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>(
      'link[rel="manifest"]',
    );
    if (!link || !gameId) {
      return;
    }
    const original = link.getAttribute("href");
    const params = new URLSearchParams({ game: gameId });
    if (factionId) {
      params.set("faction", factionId);
    }
    link.setAttribute("href", `/api/manifest?${params.toString()}`);
    return () => {
      if (original) {
        link.setAttribute("href", original);
      }
    };
  }, [gameId, factionId]);
}
