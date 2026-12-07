"use client";

import { useSyncExternalStore } from "react";

// Redo stack for this device only. Undo pushes the original update data of the
// entry it removed; redo pops it and sends it through the normal update path.
// `expectedTop` is the timestamp of the newest action log entry we expect to
// see (the one undo/redo left on top); if the log changes to anything else,
// someone made a new action and the stack is stale. The server stamps its own
// timestamp on an entry we added optimistically, so a top entry with the same
// action, the same log length and a nearby timestamp counts as the same one.

export interface LogTop {
  timestamp: number;
  action: string;
  length: number;
}

interface RedoState {
  gameId: string;
  stack: GameUpdateData[];
  expectedTop: LogTop | undefined;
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
  expectedTop: LogTop | undefined,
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

function sameTop(a: LogTop | undefined, b: LogTop | undefined) {
  if (!a || !b) {
    return a === b;
  }
  return (
    a.timestamp === b.timestamp ||
    (a.action === b.action &&
      a.length === b.length &&
      Math.abs(a.timestamp - b.timestamp) < 10000)
  );
}

// Called whenever the newest action log entry may have changed.
export function syncRedoWithLog(gameId: string, top: LogTop | undefined) {
  if (state.gameId !== gameId) {
    if (state.gameId !== "") {
      clearRedo();
    }
    return;
  }
  if (sameTop(top, state.expectedTop)) {
    // Keep following the server's timestamp for the same entry.
    if (top !== state.expectedTop && top) {
      state = { ...state, expectedTop: top };
    }
    return;
  }
  if (state.pending) {
    set({ ...state, pending: false, expectedTop: top });
    return;
  }
  clearRedo();
}
