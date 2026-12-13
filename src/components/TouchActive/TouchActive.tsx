"use client";

import { useEffect } from "react";

// iOS Safari only applies :active to a pressed element when the page listens
// for touchstart. The touch flare in public/states.css relies on :active, so
// this registers a passive no-op listener once.
export default function TouchActive() {
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);
  return null;
}
