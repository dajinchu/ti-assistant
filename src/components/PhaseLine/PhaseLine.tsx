"use client";

import { FormattedMessage, useIntl } from "react-intl";
import { useActionLog, useTimers } from "../../context/dataHooks";
import { usePhase, useRound } from "../../context/stateDataHooks";
import { getNthMostRecentAction } from "../../util/api/actionLog";
import { phaseString } from "../../util/strings";
import TimerDisplay from "../TimerDisplay/TimerDisplay";
import styles from "./PhaseLine.module.scss";

// Compact "Round 3 · Action 0:34:12" line for the pages that have no top bar
// of their own (faction and objectives pages). `docked` is the smaller version
// that sits in the phone faction page's bottom strip.
export default function PhaseLine({ docked = false }: { docked?: boolean }) {
  const actionLog = useActionLog();
  const intl = useIntl();
  const phase = usePhase();
  const round = useRound();
  const timers = useTimers();

  const showTimer = phase !== "SETUP" && phase !== "END";
  const phaseStart = getNthMostRecentAction(actionLog, "ADVANCE_PHASE", 1);
  const phaseSeconds = Math.max(
    (timers.game ?? 0) - (phaseStart?.gameSeconds ?? 0),
    0,
  );

  return (
    <div
      className={`${styles.PhaseLine} ${docked ? styles.docked : ""}`}
      data-part="phase-line"
      data-phase-docked={docked ? "" : undefined}
    >
      {phase !== "SETUP" ? (
        <span>
          <FormattedMessage
            id="hhm3kX"
            description="The current round of the game."
            defaultMessage="Round {value}"
            values={{ value: round }}
          />
        </span>
      ) : null}
      {phase !== "SETUP" ? <span className={styles.Dot}>·</span> : null}
      <span className={styles.Phase}>{phaseString(phase, intl)}</span>
      {showTimer ? (
        <TimerDisplay
          time={phaseSeconds}
          width={docked ? 60 : 72}
          style={{
            fontSize: docked ? "0.8125rem" : "1rem",
            color: "var(--muted-text)",
            marginLeft: docked ? "auto" : undefined,
          }}
        />
      ) : null}
    </div>
  );
}
