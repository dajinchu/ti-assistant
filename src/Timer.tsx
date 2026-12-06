"use client";

import { CSSProperties, use, useEffect } from "react";
import TimerDisplay from "./components/TimerDisplay/TimerDisplay";
import { TimerContext } from "./context/contexts";
import { useTimers, useViewOnly } from "./context/dataHooks";
import { Optional } from "./util/types/types";

interface FactionTimerProps {
  active: boolean;
  factionId: FactionId | "Unknown";
  style?: CSSProperties;
  width?: number;
}

export function StaticFactionTimer({
  factionId,
  style,
  width,
}: FactionTimerProps) {
  const timers = useTimers();
  const factionTimer = timers[factionId] ?? 0;
  return <TimerDisplay time={factionTimer} style={style} width={width} />;
}

export function FactionTimer({
  active,
  factionId,
  style,
  hideHours,
}: FactionTimerProps & { hideHours?: boolean }) {
  const timers = useTimers();
  const timerFns = use(TimerContext);
  const viewOnly = useViewOnly();

  const factionTimer = timers[factionId] ?? 0;

  useEffect(() => {
    if (viewOnly || !active) {
      return;
    }
    return timerFns.activateTimer(factionId);
  }, [factionId, viewOnly, timerFns, active]);

  return (
    <TimerDisplay time={factionTimer} hideHours={hideHours} style={style} />
  );
}

export function FactionSecondaryTimer({
  factionId,
  active,
  style,
}: FactionTimerProps & { active: boolean }) {
  const timers = useTimers();
  const timerFns = use(TimerContext);
  const viewOnly = useViewOnly();

  const factionTimer = timers[`${factionId}-secondary`] ?? 0;

  useEffect(() => {
    if (viewOnly || !active) {
      return;
    }
    return timerFns.activateTimer(`${factionId}-secondary`);
  }, [factionId, viewOnly, timerFns, active]);

  return <TimerDisplay time={factionTimer} hideHours style={style} />;
}

// Counts time a faction spends in combat. It's only shown at the end of the
// game, so nothing is rendered.
export function useFactionCombatTimer(
  factionId: Optional<FactionId>,
  active: boolean,
) {
  const timerFns = use(TimerContext);
  const viewOnly = useViewOnly();

  useEffect(() => {
    if (viewOnly || !active || !factionId) {
      return;
    }
    return timerFns.activateTimer(`${factionId}-combat`);
  }, [factionId, viewOnly, timerFns, active]);
}
