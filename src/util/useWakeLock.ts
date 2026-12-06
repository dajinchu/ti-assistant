import { useEffect } from "react";

// Keeps the screen awake while the page is open, so a phone lying on the
// table doesn't lock between turns. Browsers drop the lock when the tab is
// hidden, so it is asked for again whenever the page becomes visible.
// Needs a secure context (HTTPS or localhost); elsewhere this does nothing.
export function useWakeLock() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) {
      return;
    }
    let lock: WakeLockSentinel | undefined;
    let cancelled = false;

    async function request() {
      if (cancelled || document.visibilityState !== "visible") {
        return;
      }
      try {
        lock = await navigator.wakeLock.request("screen");
      } catch {
        // Denied (low battery, not allowed); the phone just sleeps as usual.
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        request();
      }
    }

    request();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      lock?.release().catch(() => {});
    };
  }, []);
}
