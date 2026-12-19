"use client";

import { useEffect } from "react";

const CONTROL =
  'button:not(:disabled), a[href], label:not(:has(> input:disabled)), summary, [role="button"]:not([aria-disabled="true"]), [role="tab"], [role="option"]:not([aria-disabled="true"])';

// The touch flare in public/states.css keys off data-pressed, set here from
// real touch events. iOS's :active fires twice per tap (on the touch, then
// again for the simulated mouse press after it), which read as a double
// flash. A touch that turns into a scroll drops the flare.
export default function TouchActive() {
  useEffect(() => {
    let pressed: Element | null = null;
    let startX = 0;
    let startY = 0;
    function release() {
      pressed?.removeAttribute("data-pressed");
      pressed = null;
    }
    function onStart(event: TouchEvent) {
      release();
      const target = event.target as Element | null;
      pressed = target?.closest?.(CONTROL) ?? null;
      pressed?.setAttribute("data-pressed", "");
      startX = event.touches[0]?.clientX ?? 0;
      startY = event.touches[0]?.clientY ?? 0;
    }
    // A finger always jitters a little; only a real drag drops the flare.
    function onMove(event: TouchEvent) {
      const touch = event.touches[0];
      if (
        pressed &&
        touch &&
        Math.hypot(touch.clientX - startX, touch.clientY - startY) > 10
      ) {
        release();
      }
    }
    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchend", release, { passive: true });
    document.addEventListener("touchcancel", release, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    return () => {
      release();
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchend", release);
      document.removeEventListener("touchcancel", release);
      document.removeEventListener("touchmove", onMove);
    };
  }, []);
  return null;
}
