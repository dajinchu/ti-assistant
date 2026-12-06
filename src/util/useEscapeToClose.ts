import { useEffect, useRef } from "react";

// Open modals, innermost last. Escape only closes the top one.
const stack: symbol[] = [];

// Closes a modal with the Escape key while it is visible. An open hover menu
// takes the first Escape (it closes itself), so the modal under it stays.
export function useEscapeToClose(visible: boolean, close?: () => void) {
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (!visible || !closeRef.current) {
      return;
    }
    const token = Symbol("modal");
    stack.push(token);
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || stack.at(-1) !== token) {
        return;
      }
      if (
        event.defaultPrevented ||
        document.querySelector(".hoverParent.hover")
      ) {
        return;
      }
      closeRef.current?.();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      const index = stack.indexOf(token);
      if (index >= 0) {
        stack.splice(index, 1);
      }
    };
  }, [visible]);
}
