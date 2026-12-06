import { useEffect } from "react";

const HIDDEN_LONG_ENOUGH_MS = 30_000;

// Development only. iOS Safari suspends background tabs and home-screen apps,
// which drops the dev server's live-update connection, so a phone keeps
// showing stale code after you come back. Reload when a touch device returns
// to the page after being hidden for a while. Does nothing in production.
export function useDevReloadOnReturn() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") {
      return;
    }
    if (!window.matchMedia("(pointer: coarse)").matches) {
      return;
    }
    let hiddenAt: number | undefined;
    function onVisibility() {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt && Date.now() - hiddenAt >= HIDDEN_LONG_ENOUGH_MS) {
        window.location.reload();
      }
      hiddenAt = undefined;
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
}
