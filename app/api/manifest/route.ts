import { buildManifest } from "../../manifest";

// The web app manifest with a start URL that remembers the game being viewed
// when the user installs. Game pages swap their manifest link to this.
export function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const gameId = params.get("game") ?? "";
  const factionId = params.get("faction") ?? "";
  const start = new URLSearchParams({ source: "pwa" });
  if (/^[A-Za-z0-9_-]{1,40}$/.test(gameId)) {
    start.set("resume", gameId);
    if (factionId && factionId.length <= 80) {
      start.set("faction", factionId);
    }
  }
  return new Response(JSON.stringify(buildManifest(`/?${start.toString()}`)), {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
