import { use, useEffect, useRef } from "react";
import { SettingsContext } from "../../context/contexts";
import { Settings } from "../../util/settings";
import {
  enableTurnAlertAudio,
  playChime,
  playTick,
  playTimeUp,
} from "../../util/turnAlertSounds";

// Clients that are not running the clock (e.g. view-only) receive timer
// updates in batches, so allow some slack when detecting threshold crossings.
// Anything larger is treated as a jump (page load, undo) and ignored.
const MAX_STEP_SECONDS = 20;

// The final seconds of the countdown use a sharper tick.
const URGENT_SECONDS = 5;

export type TurnAlertState =
  "NORMAL" | "CHIME_PASSED" | "COUNTDOWN" | "TIME_UP";

export function getCountdownWindow(settings: Settings) {
  const limit = Math.max(settings["turn-countdown-minutes"], 0) * 60;
  const tickStart = Math.max(limit - settings["turn-countdown-seconds"], 0);
  return { limit, tickStart };
}

export function getTurnAlertState(
  turnTime: number,
  settings: Settings,
): TurnAlertState {
  if (settings["turn-countdown-enabled"]) {
    const { limit, tickStart } = getCountdownWindow(settings);
    if (limit > 0 && turnTime >= limit) {
      return "TIME_UP";
    }
    if (limit > 0 && turnTime >= tickStart) {
      return "COUNTDOWN";
    }
  }
  if (
    settings["turn-chime-enabled"] &&
    settings["turn-chime-minutes"] > 0 &&
    turnTime >= settings["turn-chime-minutes"] * 60
  ) {
    return "CHIME_PASSED";
  }
  return "NORMAL";
}

export type TurnAlertSound =
  "CHIME" | "TICK" | "TOCK" | "URGENT_TICK" | "TIME_UP";

/**
 * Decides which sounds to play when the turn timer moves from `prev` to
 * `turnTime` seconds.
 */
export function getTurnAlertSounds(
  prev: number,
  turnTime: number,
  settings: Settings,
): TurnAlertSound[] {
  const step = turnTime - prev;
  // Time went backwards (new turn), stood still, or jumped (load/undo).
  if (step <= 0 || step > MAX_STEP_SECONDS) {
    return [];
  }

  const crossed = (threshold: number) =>
    threshold > 0 && prev < threshold && turnTime >= threshold;

  const sounds: TurnAlertSound[] = [];
  if (
    settings["turn-chime-enabled"] &&
    crossed(settings["turn-chime-minutes"] * 60)
  ) {
    sounds.push("CHIME");
  }

  if (settings["turn-countdown-enabled"]) {
    const { limit, tickStart } = getCountdownWindow(settings);
    if (crossed(limit)) {
      sounds.push("TIME_UP");
    } else if (limit > 0 && turnTime >= tickStart && turnTime < limit) {
      if (limit - turnTime <= URGENT_SECONDS) {
        sounds.push("URGENT_TICK");
      } else {
        sounds.push(turnTime % 2 === 0 ? "TICK" : "TOCK");
      }
    }
  }
  return sounds;
}

function playSound(sound: TurnAlertSound, volume: number) {
  switch (sound) {
    case "CHIME":
      return playChime(volume);
    case "TICK":
      return playTick(volume, false, false);
    case "TOCK":
      return playTick(volume, true, false);
    case "URGENT_TICK":
      return playTick(volume, false, true);
    case "TIME_UP":
      return playTimeUp(volume);
  }
}

/**
 * Plays sounds as the current turn runs long:
 *  - a chime once the turn passes the chime threshold
 *  - a ticking clock for the last N seconds before the turn limit, followed
 *    by a "time up" bell.
 *
 * Settings are stored per device, so only devices that opt in make noise.
 */
export function useTurnAlerts(turnTime: number, active: boolean) {
  const { settings } = use(SettingsContext);
  const prevTimeRef = useRef<number | null>(null);

  const anyEnabled =
    settings["turn-chime-enabled"] || settings["turn-countdown-enabled"];

  useEffect(() => {
    if (anyEnabled) {
      enableTurnAlertAudio();
    }
  }, [anyEnabled]);

  useEffect(() => {
    const prev = prevTimeRef.current;
    prevTimeRef.current = turnTime;

    if (!active || !anyEnabled || prev === null) {
      return;
    }
    for (const sound of getTurnAlertSounds(prev, turnTime, settings)) {
      playSound(sound, settings["turn-alert-volume"]);
    }
    // Only react to the clock moving, not to settings changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnTime, active]);
}
