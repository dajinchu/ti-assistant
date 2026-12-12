import { use, useEffect } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { TimerContext } from "../../context/contexts";
import { useGameId, useTimers, useViewOnly } from "../../context/dataHooks";
import { usePhase } from "../../context/stateDataHooks";
import { useSetGlobalPause } from "../../util/api/setPause";
import { rem } from "../../util/util";
import TimerDisplay from "../TimerDisplay/TimerDisplay";
import TurnTimer from "../TurnTimer/TurnTimer";
import styles from "./GameTimer.module.scss";
import { PauseSVG, PlaySVG } from "../../icons/ui/Pause";

// Counts the game clock on this device. Every open device counts; the timers
// listener merges them by taking the larger value, so they stay in step
// instead of waiting for whichever device saves next.
export function useGameClock() {
  const phase = usePhase();
  const timerFns = use(TimerContext);
  const viewOnly = useViewOnly();
  useEffect(() => {
    if (viewOnly || phase === "END") {
      return;
    }
    return timerFns.activateTimer("game");
  }, [viewOnly, timerFns, phase]);
}

export default function GameTimer({ frozen = false }) {
  const gameId = useGameId();
  const setGlobalPause = useSetGlobalPause();
  const timers = useTimers();
  const viewOnly = useViewOnly();

  const gameTimer = timers.game ?? 0;

  useGameClock();

  const paused = timers.paused;

  function togglePause() {
    if (paused) {
      setGlobalPause(gameId, false);
    } else {
      setGlobalPause(gameId, true);
    }
  }

  return (
    <div className={styles.GameTimer}>
      <div className={styles.ClockRow} data-part="clock-row">
        <span className={styles.ClockLabel} data-part="clock-label">
          <FormattedMessage
            id="+XKsgE"
            description="Text used to identify the current game."
            defaultMessage="Game"
          />
        </span>
        <TimerDisplay
          time={!timers ? 0 : gameTimer}
          width={132}
          style={{
            fontSize: rem(28),
            fontFamily: "var(--primary-font)",
            fontWeight: 700,
            letterSpacing: "-0.01em",
          }}
        />
        {frozen || viewOnly ? null : (
          <button className={styles.PauseButton} onClick={togglePause}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              {paused ? (
                <path d="M2 1 L11 6 L2 11 Z" fill="currentColor" />
              ) : (
                <path
                  d="M2 1 H5 V11 H2 Z M7 1 H10 V11 H7 Z"
                  fill="currentColor"
                />
              )}
            </svg>
            {paused ? (
              <FormattedMessage
                id="dNmJ1r"
                description="Text shown on a button that will unpause the game."
                defaultMessage="Unpause"
              />
            ) : (
              <FormattedMessage
                id="COzTbT"
                description="Text shown on a button that will pause the game."
                defaultMessage="Pause"
              />
            )}
          </button>
        )}
      </div>
      {/* Mounted for the turn alerts; the time is shown in each phase body. */}
      {!frozen ? <TurnTimer gameTime={gameTimer} hidden /> : null}
    </div>
  );
}

// Icon-only pause / resume, for the TV header's Sys window.
export function PauseIconButton() {
  const gameId = useGameId();
  const setGlobalPause = useSetGlobalPause();
  const timers = useTimers();
  const viewOnly = useViewOnly();
  const intl = useIntl();
  if (viewOnly) {
    return null;
  }
  const paused = timers.paused;
  const label = paused
    ? intl.formatMessage({
        id: "dNmJ1r",
        description: "Text shown on a button that will unpause the game.",
        defaultMessage: "Unpause",
      })
    : intl.formatMessage({
        id: "COzTbT",
        description: "Text shown on a button that will pause the game.",
        defaultMessage: "Pause",
      });
  return (
    <button
      className={styles.PauseIcon}
      title={label}
      aria-label={label}
      aria-pressed={!!paused}
      onClick={() => setGlobalPause(gameId, !paused)}
    >
      <span
        style={{ display: "inline-flex", width: 14, height: 14 }}
        aria-hidden="true"
      >
        {paused ? <PlaySVG /> : <PauseSVG />}
      </span>
    </button>
  );
}
