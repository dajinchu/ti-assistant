"use client";

import { useSyncExternalStore } from "react";

// Redo stack for this device only. Undo pushes the original update data of the
// entry it removed; redo pops it and sends it through the normal update path.
// `expectedTop` is the timestamp of the newest action log entry we expect to
// see (the one undo/redo left on top); if the log changes to anything else,
// someone made a new action and the stack is stale.

interface RedoState {
  gameId: string;
  stack: GameUpdateData[];
  expectedTop: number | undefined;
  // A redo was sent and its new log entry has not shown up yet.
  pending: boolean;
}

const EMPTY: RedoState = {
  gameId: "",
  stack: [],
  expectedTop: undefined,
  pending: false,
};
let state: RedoState = EMPTY;
const listeners = new Set<() => void>();

function set(next: RedoState) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useRedoCount(gameId: string): number {
  return useSyncExternalStore(
    subscribe,
    () => (state.gameId === gameId ? state.stack.length : 0),
    () => 0,
  );
}

export function pushRedo(
  gameId: string,
  data: GameUpdateData,
  expectedTop: number | undefined,
) {
  const stack = state.gameId === gameId ? state.stack : [];
  set({
    gameId,
    stack: [...stack, structuredClone(data)],
    expectedTop,
    pending: false,
  });
}

export function popRedo(gameId: string): GameUpdateData | undefined {
  if (state.gameId !== gameId || state.stack.length === 0) {
    return undefined;
  }
  const stack = state.stack.slice(0, -1);
  const data = state.stack[state.stack.length - 1];
  set({ ...state, stack, pending: true });
  return data;
}

export function clearRedo() {
  if (state !== EMPTY && (state.stack.length > 0 || state.gameId !== "")) {
    set(EMPTY);
  }
}

// Called whenever the newest action log timestamp may have changed.
export function syncRedoWithLog(
  gameId: string,
  newestTimestamp: number | undefined,
) {
  if (state.gameId !== gameId) {
    if (state.gameId !== "") {
      clearRedo();
    }
    return;
  }
  if (state.pending) {
    if (newestTimestamp !== state.expectedTop) {
      set({ ...state, pending: false, expectedTop: newestTimestamp });
    }
    return;
  }
  if (newestTimestamp !== state.expectedTop) {
    clearRedo();
  }
}
