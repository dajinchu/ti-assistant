import { Optional } from "../../../../../../../src/util/types/types";

// Plain helpers shared by the tech graph and the game-log worker. Kept out of
// TechGraph.tsx so the worker doesn't pull in components and their styles
// (Turbopack can't load CSS chunks inside a worker).
export function getTechCountsByType(
  techs: Partial<Record<TechId, Tech>>,
  techList: Optional<TechId[]>,
): Record<TechType, number> {
  return {
    BLUE: getTechsOfType(techs, techList, "BLUE"),
    GREEN: getTechsOfType(techs, techList, "GREEN"),
    RED: getTechsOfType(techs, techList, "RED"),
    YELLOW: getTechsOfType(techs, techList, "YELLOW"),
    UPGRADE: getTechsOfType(techs, techList, "UPGRADE"),
    OTHER: getTechsOfType(techs, techList, "OTHER"),
  };
}

function getTechsOfType(
  techs: Partial<Record<TechId, Tech>>,
  techList: Optional<TechId[]>,
  type: TechType,
) {
  if (!techList) {
    return 0;
  }
  let techCount = 0;
  for (const techId of techList) {
    const tech = techs[techId];
    if (!tech || tech.type !== type) {
      continue;
    }
    techCount++;
  }
  return techCount;
}
