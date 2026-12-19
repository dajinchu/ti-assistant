"use client";

import { useEffect } from "react";

const CONTROL =
  'button:not(:disabled), a[href], label:not(:has(> input:disabled)), summary, [role="button"]:not([aria-disabled="true"]), [role="tab"], [role="option"]:not([aria-disabled="true"])';

// The press flare in public/states.css keys off data-pressed, set here from
// pointer events (touch, mouse, a TV remote's pointer) and from Enter/Space.
// iOS's :active fires twice per tap (on the touch, then again for the
// simulated mouse press after it), which read as a double flash; pointer
// events fire once. A press that turns into a scroll drops the flare.
export default function TouchActive() {
  useEffect(() => {
    let pressed: Element | null = null;
    let startX = 0;
    let startY = 0;
    function press(target: EventTarget | null) {
      release();
      pressed = (target as Element | null)?.closest?.(CONTROL) ?? null;
      pressed?.setAttribute("data-pressed", "");
    }
    function release() {
      pressed?.removeAttribute("data-pressed");
      pressed = null;
    }
    function onDown(event: PointerEvent) {
      if (event.button !== 0) {
        return;
      }
      press(event.target);
      startX = event.clientX;
      startY = event.clientY;
    }
    // A finger always jitters a little; only a real drag drops the flare.
    function onMove(event: PointerEvent) {
      if (
        pressed &&
        Math.hypot(event.clientX - startX, event.clientY - startY) > 10
      ) {
        release();
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (!event.repeat && (event.key === "Enter" || event.key === " ")) {
        press(event.target);
      }
    }
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerup", release, { passive: true });
    document.addEventListener("pointercancel", release, { passive: true });
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", release);
    return () => {
      release();
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", release);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", release);
    };
  }, []);
  return null;
}
