// True on /game/<gameId>/<factionId>, the phone faction page (as opposed to the
// main, objectives and demo routes that also live under a game).
export function isFactionPath(pathname: string): boolean {
  const match = /\/game\/[^/]+\/([^/?#]+)\/?$/.exec(pathname);
  return !!match && !["main", "objectives", "demo"].includes(match[1]!);
}
