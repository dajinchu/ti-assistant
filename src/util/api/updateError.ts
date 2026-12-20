import { useSyncExternalStore } from "react";

// Set when an update could not be saved even after retrying. The card the
// player just changed reverts, so the device says so.
let failedAt = 0;
const listeners = new Set<() => void>();
let clearTimer: ReturnType<typeof setTimeout> | undefined;

function emit() {
  listeners.forEach((l) => l());
}

// A 409 means the server decided the action no longer applies (someone else
// got there first); that is not a failure to report.
export function reportUpdateFailed(error?: unknown) {
  if ((error as { status?: number } | undefined)?.status === 409) {
    return;
  }
  failedAt = Date.now();
  emit();
  if (clearTimer) {
    clearTimeout(clearTimer);
  }
  clearTimer = setTimeout(() => {
    failedAt = 0;
    emit();
  }, 6000);
}

export function useUpdateFailedAt() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => failedAt,
    () => 0,
  );
}
