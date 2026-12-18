"use client";

import { PropsWithChildren, use, useEffect, useRef } from "react";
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
const SAVE_AFTER_SECONDS = 120;
// Devices wait slightly different amounts. The first to save updates the
// others through the timers listener, so usually only one device writes, and
// another takes over automatically if it goes away.
const MAX_SAVE_JITTER_SECONDS = 15;

export default function TimerProvider({ children }: PropsWithChildren) {
  const databaseFns = use(DatabaseFnsContext);

  // Counted, so two components can run the same timer (e.g. the game clock)
  // without the first to unmount stopping it for the other.
  // Refs, so a re-render can't hand out a new map that tick never reads.
  const activeTimersRef = useRef<Map<string, number>>(new Map());
  const activeTimers = activeTimersRef.current;
  const lastIncreaseRef = useRef(Date.now());

  function tick() {
    const timers = databaseFns.getValue<Timers>("timers");
    const now = Date.now();
    if (!timers || timers.paused || activeTimers.size === 0) {
      lastIncreaseRef.current = now;
      return;
    }

    // Count whole elapsed seconds and carry the remainder, so the clock runs
    // at real speed however late the interval fires. After a long gap (phone
    // asleep, tab hidden) count nothing; the game clock catches up from the
    // server's anchor instead.
    const seconds = Math.floor((now - lastIncreaseRef.current) / 1000);
    if (seconds < 1) {
      return;
    }
    if (seconds > 5) {
      lastIncreaseRef.current = now;
      return;
    }
    lastIncreaseRef.current += seconds * 1000;
    databaseFns.update((storedData) => {
      const updatedTimers = structuredClone(storedData.timers ?? {});
      for (const timer of activeTimers.keys()) {
        updatedTimers[timer] = (updatedTimers[timer] ?? 0) + seconds;
      }
      storedData.timers = updatedTimers;
      return storedData;
    }, "CLIENT");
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
    const timeDiffMillis = Date.now() - lastIncreaseRef.current;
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
