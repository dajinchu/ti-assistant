// Helpers for syncing timers between devices without every device writing to
// the database on its own schedule.
//
// Timers only ever count up (apart from explicit deletes), so merging two
// copies is simply "take the larger value for each timer". That lets any single
// device save on behalf of everyone without overwriting time that another
// device counted.

export type TimerValues = Record<string, number>;

// Keys in the timers document that are not timers.
const NON_TIMER_KEYS = new Set(["paused", "deleteAt", "gameSavedAt"]);

export function getTimerValues(timers: Partial<Timers> | undefined) {
  const values: TimerValues = {};
  for (const [key, value] of Object.entries(timers ?? {})) {
    if (NON_TIMER_KEYS.has(key) || typeof value !== "number") {
      continue;
    }
    values[key] = value;
  }
  return values;
}

// Longest gap between game clock saves while any device is counting (save
// interval plus jitter), with room to spare. An older anchor means nobody was
// counting, so the clock does not run on from it.
// Saves come every 120-135 s (TimerProvider), so allow two missed saves.
const MAX_ANCHOR_AGE_MILLIS = 270 * 1000;

/**
 * The game clock as every device should show it: the last saved value plus the
 * whole seconds since it was saved. Undefined when paused or when there is no
 * recent save to count from.
 */
export function projectGameTime(
  timers: Partial<Timers> | undefined,
  nowMillis: number,
): number | undefined {
  const savedAt = timers?.gameSavedAt;
  const game = timers?.game;
  if (
    timers?.paused ||
    typeof savedAt !== "number" ||
    typeof game !== "number"
  ) {
    return undefined;
  }
  const elapsed = nowMillis - savedAt;
  if (elapsed > MAX_ANCHOR_AGE_MILLIS) {
    return undefined;
  }
  return game + Math.max(0, Math.floor(elapsed / 1000));
}

/**
 * Merge a timers snapshot from the server into the local timers.
 *
 * - Timers on both sides take the larger value.
 * - Timers only known locally are kept (they have not been saved yet), unless
 *   the previous server snapshot had them, which means they were deleted.
 * - Non-timer fields (e.g. paused) come from the server.
 * - The game clock is projected from the server's anchor when it has one.
 */
export function mergeServerTimers(
  local: Partial<Timers> | undefined,
  server: Partial<Timers> | undefined,
  prevServer: TimerValues,
): Timers {
  const merged: Timers = { ...(server ?? {}) };
  const serverValues = getTimerValues(server);
  for (const [key, localValue] of Object.entries(getTimerValues(local))) {
    const serverValue = serverValues[key];
    if (serverValue !== undefined) {
      merged[key] = Math.max(localValue, serverValue);
    } else if (!(key in prevServer)) {
      merged[key] = localValue;
    }
  }
  // The game clock follows the shared anchor rather than whichever device
  // counted furthest, so devices that connected at different times agree.
  const projected = projectGameTime(server, Date.now());
  if (projected !== undefined) {
    merged.game = projected;
  }
  return merged;
}

/**
 * Timer updates to write on the server: only timers where the client is ahead.
 * A save can therefore never move a timer backwards.
 */
export function getServerTimerUpdates(
  server: Partial<Timers> | undefined,
  client: Partial<Timers> | undefined,
): TimerValues {
  const serverValues = getTimerValues(server);
  const updates: TimerValues = {};
  for (const [key, clientValue] of Object.entries(getTimerValues(client))) {
    if (clientValue > (serverValues[key] ?? 0)) {
      updates[key] = clientValue;
    }
  }
  return updates;
}

/** Largest amount any local timer is ahead of the server's copy. */
export function getUnsavedSeconds(
  local: Partial<Timers> | undefined,
  server: TimerValues,
) {
  let unsaved = 0;
  for (const [key, value] of Object.entries(getTimerValues(local))) {
    unsaved = Math.max(unsaved, value - (server[key] ?? 0));
  }
  return unsaved;
}

// The latest timer values this client knows the server has. Shared between the
// database listener (which learns them) and the timer provider (which saves).
let knownServerTimers: TimerValues = {};

export function resetKnownServerTimers() {
  knownServerTimers = {};
}

export function getKnownServerTimers() {
  return knownServerTimers;
}

/** Records a server snapshot; returns the previous known values. */
export function setKnownServerTimers(server: Partial<Timers> | undefined) {
  const prev = knownServerTimers;
  knownServerTimers = getTimerValues(server);
  return prev;
}

/** After sending a save, assume it landed until the listener confirms. */
export function markTimersSaved(local: Partial<Timers> | undefined) {
  const updated = { ...knownServerTimers };
  for (const [key, value] of Object.entries(getTimerValues(local))) {
    updated[key] = Math.max(updated[key] ?? 0, value);
  }
  knownServerTimers = updated;
}
