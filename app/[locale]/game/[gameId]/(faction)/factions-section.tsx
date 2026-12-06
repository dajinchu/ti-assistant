"use client";

import {
  FactionOrdering,
  useCompleteOrderedFactionIds,
} from "../../../../../src/context/gameDataHooks";
import {
  useFinalPhase,
  usePhase,
} from "../../../../../src/context/stateDataHooks";
import { Optional } from "../../../../../src/util/types/types";

// Ordering used by the nav bar's faction switcher.
export function useFactionSwitcherOrder() {
  const phase = usePhase();
  const finalPhase = useFinalPhase();

  let ordering: FactionOrdering = "SPEAKER";
  let tieBreak: Optional<FactionOrdering>;
  switch (phase) {
    case "ACTION":
    case "STATUS":
      ordering = "INITIATIVE";
      break;
    case "AGENDA":
      ordering = "VOTING";
      break;
    case "END":
      ordering = "VICTORY_POINTS";
      switch (finalPhase) {
        case "ACTION":
        case "STATUS":
          tieBreak = "INITIATIVE";
          break;
        default:
          tieBreak = "SPEAKER";
          break;
      }
      break;
  }

  return useCompleteOrderedFactionIds(ordering, tieBreak);
}
