// Remembers the most recently opened game on this device so the installed
// (home screen) app can resume it, and parses pasted/scanned game links.

const STORAGE_KEY = "tia.lastGame";
const LAUNCH_KEY = "tia.launched";

// Auto-resume only applies to a game opened within this window (one game night).
export const RESUME_WINDOW_MS = 6 * 60 * 60 * 1000;

// Routes under /game/[gameId]/ that are not faction pages.
export const NON_FACTION_SEGMENTS = new Set(["main", "objectives", "demo"]);

export interface LastGame {
  gameId: string;
  factionId?: string;
  factionName?: string;
  // CSS colour value (a var(--*-faction-color) token) for the faction.
  factionColor?: string;
  timestamp: number;
}

export function gamePath(gameId: string, factionId?: string) {
  return `/game/${gameId}${factionId ? `/${encodeURIComponent(factionId)}` : ""}`;
}

export function readLastGame(): LastGame | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return undefined;
    }
    const parsed = JSON.parse(raw);
    if (typeof parsed?.gameId !== "string" || !parsed.gameId) {
      return undefined;
    }
    return parsed as LastGame;
  } catch {
    return undefined;
  }
}

export function writeLastGame(game: Omit<LastGame, "timestamp">) {
  try {
    const prev = readLastGame();
    // Keep the faction name if we are still on the same faction page.
    const factionName =
      game.factionName ??
      (prev?.gameId === game.gameId && prev.factionId === game.factionId
        ? prev.factionName
        : undefined);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...game, factionName, timestamp: Date.now() }),
    );
  } catch {
    // Storage unavailable (private mode etc.); resume is a convenience only.
  }
}

export function isStandalone() {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

// True once per app launch (sessionStorage lives as long as the app session).
// Anything that loads first in a session calls markLaunched() so that a later,
// deliberate trip to the home page is never treated as a launch.
export function hasLaunched() {
  try {
    return sessionStorage.getItem(LAUNCH_KEY) === "1";
  } catch {
    return true;
  }
}

export function markLaunched() {
  try {
    sessionStorage.setItem(LAUNCH_KEY, "1");
  } catch {
    // ignore
  }
}

export interface ParsedGameLink {
  gameId: string;
  factionId?: string;
}

// Accepts a bare 6 character game id or any TI Assistant game URL, such as the
// one in the in-game QR code (https://host[/locale]/game/<id>[/<faction>]).
export function parseGameInput(input: string): ParsedGameLink | undefined {
  const text = input.trim();
  if (/^[A-Za-z0-9]{6}$/.test(text)) {
    return { gameId: text };
  }
  const match = text.match(/\/game\/([A-Za-z0-9_-]+)(?:\/([^/?#]+))?/);
  if (!match) {
    return undefined;
  }
  const gameId = match[1] as string;
  const segment = match[2];
  let factionId: string | undefined;
  if (segment && !NON_FACTION_SEGMENTS.has(segment)) {
    try {
      factionId = decodeURIComponent(segment);
    } catch {
      factionId = undefined;
    }
  }
  return { gameId, factionId };
}

// Path segment after the game id for the current pathname, if it is a faction.
export function factionFromPathname(pathname: string, gameId: string) {
  const match = pathname.match(/\/game\/([^/]+)(?:\/([^/?#]+))?/);
  if (!match || match[1] !== gameId || !match[2]) {
    return undefined;
  }
  if (NON_FACTION_SEGMENTS.has(match[2])) {
    return undefined;
  }
  try {
    return decodeURIComponent(match[2]);
  } catch {
    return undefined;
  }
}
