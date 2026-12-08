"use client";

import { PropsWithChildren, use, useEffect } from "react";
import {
  getKnownServerTimers,
  getUnsavedSeconds,
  markTimersSaved,
} from "../util/timerSync";
import { DatabaseFnsContext, TimerContext } from "./contexts";

// How far any local timer may get ahead of the server before saving. Every
// connected device reads every save, so saving rarely keeps database reads low
// on long games. Turn actions record the game time separately, so this only
// bounds how much time is lost if every device disconnects at once.
const SAVE_AFTER_SECONDS = 60;
// Devices wait slightly different amounts. The first to save updates the
// others through the timers listener, so usually only one device writes, and
// another takes over automatically if it goes away.
const MAX_SAVE_JITTER_SECONDS = 15;

export default function TimerProvider({ children }: PropsWithChildren) {
  const databaseFns = use(DatabaseFnsContext);

  // Counted, so two components can run the same timer (e.g. the game clock)
  // without the first to unmount stopping it for the other.
  const activeTimers: Map<string, number> = new Map();
  let lastIncrease: number = Date.now();

  function updateTimers(storedData: StoredGameData) {
    const updatedTimers = structuredClone(storedData.timers ?? {});

    for (const timer of activeTimers.keys()) {
      const prevTimer = updatedTimers[timer] ?? 0;
      updatedTimers[timer] = prevTimer + 1;
    }
    storedData.timers = updatedTimers;
    return storedData;
  }

  function tick() {
    const timers = databaseFns.getValue<Timers>("timers");
    if (!timers || timers.paused) {
      return;
    }

    const timeDiffMillis = Date.now() - lastIncrease;
    if (timeDiffMillis / 1000 > 1 && activeTimers.size > 0) {
      lastIncrease = Date.now();
      databaseFns.update(updateTimers, "CLIENT");
    }
  }

  function activateTimer(timer: string) {
    activeTimers.set(timer, (activeTimers.get(timer) ?? 0) + 1);
    return () => {
      const count = (activeTimers.get(timer) ?? 1) - 1;
      if (count > 0) {
        activeTimers.set(timer, count);
      } else {
        activeTimers.delete(timer);
      }
    };
  }

  const saveJitter = Math.floor(Math.random() * (MAX_SAVE_JITTER_SECONDS + 1));

  function saveTimers(force: boolean) {
    // Don't update if we haven't updated the timers in over 10 seconds.
    const timeDiffMillis = Date.now() - lastIncrease;
    if (timeDiffMillis / 1000 > 10) {
      return;
    }
    const localTimers = databaseFns.getValue<Timers>("timers");
    const unsaved = getUnsavedSeconds(localTimers, getKnownServerTimers());
    if (unsaved <= 0) {
      return;
    }
    if (!force && unsaved < SAVE_AFTER_SECONDS + saveJitter) {
      return;
    }
    markTimersSaved(localTimers);
    databaseFns.saveTimers();
  }

  useEffect(() => {
    const timeoutIds: NodeJS.Timeout[] = [];
    timeoutIds.push(setInterval(tick, 100));

    // Local check only; a request is sent when far enough ahead.
    timeoutIds.push(setInterval(() => saveTimers(false), 1000));

    // Save anything unsaved when the tab is hidden (phone locked, tab switched
    // or closed).
    function onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        saveTimers(true);
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      for (const timeoutId of timeoutIds) {
        clearInterval(timeoutId);
      }
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <TimerContext.Provider value={{ activateTimer }}>
      {children}
    </TimerContext.Provider>
  );
}
