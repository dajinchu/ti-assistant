import type { Metadata } from "next";
import { ReactNode, Suspense } from "react";
import InstallTakeover from "../../../../src/components/InstallPrompt/InstallTakeover";
import "server-only";
import {
  gameExists,
  getGameData,
  getGamePassword,
  getSession,
  getTimers,
  TIASession,
} from "../../../../server/util/fetch";
import DataInitializer from "../../../../src/context/DataWrapper";
import UpdateErrorToast from "../../../../src/components/UpdateErrorToast/UpdateErrorToast";
import FactionColorVars from "../../../../src/components/FactionIcon/FactionColorVars";
import { getSessionIdFromCookie } from "../../../../src/util/server";
import { Optional } from "../../../../src/util/types/types";
import DynamicSidebars from "./dynamic-sidebars";
import GameLoader from "./game-loader";
import GameNotFound from "./game-not-found";
import RememberGame from "./RememberGame";

async function fetchGameData(gameId: string, sessionId: Optional<string>) {
  const dataPromise = getGameData(gameId, "games");
  const timerPromise = getTimers(gameId, "timers");
  const passwordPromise = getGamePassword(gameId);
  let sessionPromise: Promise<Optional<TIASession>> =
    Promise.resolve(undefined);
  if (sessionId) {
    sessionPromise = getSession(sessionId);
  }

  const [storedData, timers, password, session] = await Promise.all([
    dataPromise,
    timerPromise,
    passwordPromise,
    sessionPromise,
  ]);

  storedData.timers = timers;
  storedData.gameId = gameId;
  if (password) {
    if (!session) {
      storedData.viewOnly = true;
    } else {
      storedData.viewOnly = !(session.games ?? []).includes(gameId);
    }
  }

  return storedData;
}

// Server-render the manifest link with this game in its start URL. iOS Safari
// reads the manifest when the page loads, so swapping the link after
// hydration (see RememberGame) is not reliable for Add to Home Screen.
export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]/game/[gameId]">): Promise<Metadata> {
  const { gameId } = await params;
  return { manifest: `/api/manifest?game=${encodeURIComponent(gameId)}` };
}

export default async function Layout({
  children,
  params,
}: LayoutProps<"/[locale]/game/[gameId]">) {
  const { gameId, locale } = await params;

  const sessionId = await getSessionIdFromCookie();

  return (
    <Suspense fallback={<GameLoader />}>
      <Existing gameId={gameId} locale={locale}>
        <DataInitializer
          gameId={gameId}
          data={fetchGameData(gameId, sessionId)}
        >
          <FactionColorVars />
          <DynamicSidebars />
          <RememberGame />
          <InstallTakeover />
          <UpdateErrorToast />
          {children}
        </DataInitializer>
      </Existing>
    </Suspense>
  );
}

// A game id with no game behind it gets a short message instead of an empty
// setup page.
async function Existing({
  gameId,
  locale,
  children,
}: {
  gameId: string;
  locale: string;
  children: ReactNode;
}) {
  if (!(await gameExists(gameId))) {
    return <GameNotFound gameId={gameId} locale={locale} />;
  }
  return children;
}
