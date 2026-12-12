"use client";

import { useEffect, useState } from "react";
import { useGameId } from "../../../../../../src/context/dataHooks";
import { usePhase } from "../../../../../../src/context/stateDataHooks";
import { setGameId } from "../../../../../../src/util/api/util";
import ActionPhase from "./action/ActionPhase";
import AgendaPhase from "./agenda/AgendaPhase";
import EdictPhase from "./edict/EdictPhase";
import ResultsPhase from "./results/ResultsPhase";
import SetupPhase from "./setup/SetupPhase";
import StatusPhase from "./status/StatusPhase";
import StrategyPhase from "./strategy/StrategyPhase";
import PhaseBoot from "./PhaseBoot";

export default function PhaseSection() {
  const gameId = useGameId();
  const phase = usePhase();

  useEffect(() => {
    if (!!gameId && phase !== "UNKNOWN") {
      setGameId(gameId);
    }
  }, [gameId, phase]);

  const boot = usePhaseBoot(phase);

  return (
    <>
      {boot ? <PhaseBoot key={boot} /> : null}
      <InnerContent phase={phase} />
    </>
  );
}

// Counts phase changes after the first known phase. The count keys the beam
// trace overlay so it replays on each change; it clears once it has played.
function usePhaseBoot(phase: Phase) {
  const [seen, setSeen] = useState(phase);
  const [boot, setBoot] = useState<number>();

  if (phase !== seen) {
    setSeen(phase);
    if (seen !== "UNKNOWN" && phase !== "UNKNOWN") {
      setBoot((count) => (count ?? 0) + 1);
    }
  }

  useEffect(() => {
    if (!boot) {
      return;
    }
    const timeout = setTimeout(() => setBoot(undefined), 2000);
    return () => clearTimeout(timeout);
  }, [boot]);

  return boot;
}
function InnerContent({ phase }: { phase: Phase }) {
  switch (phase) {
    case "SETUP":
      return <SetupPhase />;
    case "STRATEGY":
      return <StrategyPhase />;
    case "ACTION":
      return <ActionPhase />;
    case "STATUS":
      return <StatusPhase />;
    case "AGENDA":
      return <AgendaPhase />;
    case "EDICT":
      return <EdictPhase />;
    case "END":
      return <ResultsPhase />;
  }
  return null;
}
