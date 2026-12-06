import {
  useCurrentTurn,
  useOptions,
  usePlanets,
} from "../../../../../../../src/context/dataHooks";
import { useFaction } from "../../../../../../../src/context/factionDataHooks";
import { useObjectives } from "../../../../../../../src/context/objectiveDataHooks";
import { usePhase } from "../../../../../../../src/context/stateDataHooks";
import { getScoredObjectives } from "../../../../../../../src/util/actionLog";

// What this player has scored this status phase, and whether they can score a
// public at all. Same rules as the main screen's "finished" check.
export function useStatusScoring(factionId: FactionId) {
  const currentTurn = useCurrentTurn();
  const faction = useFaction(factionId);
  const objectives = useObjectives();
  const planets = usePlanets();

  const scored = getScoredObjectives(currentTurn, factionId);
  const scoredPublic = scored.find((id) => {
    const type = objectives[id]?.type;
    return type === "STAGE ONE" || type === "STAGE TWO";
  });
  const scoredSecret = scored.find((id) => objectives[id]?.type === "SECRET");

  // Your home system is held by someone else. Clan of Saar is exempt, and
  // Council Keleres uses the home of the faction it picked.
  let homeFaction: FactionId = factionId;
  if (factionId === "Council Keleres") {
    homeFaction = faction?.startswith?.faction ?? homeFaction;
  }
  const blocked =
    factionId !== "Clan of Saar" &&
    Object.values(planets ?? {}).some(
      (planet) =>
        planet.home &&
        planet.faction === homeFaction &&
        planet.owner !== factionId &&
        !planet.attributes.includes("space-station"),
    );

  return {
    scoredPublic,
    scoredSecret,
    blocked,
    publicDone: !!scoredPublic || blocked,
    secretDone: !!scoredSecret,
  };
}

// Whether the strip should ask this player to score.
export function useNeedsScoring(factionId: FactionId) {
  const phase = usePhase();
  const options = useOptions();
  const { publicDone, secretDone } = useStatusScoring(factionId);
  return (
    phase === "STATUS" &&
    !options.hide?.includes("OBJECTIVES") &&
    !(publicDone && secretDone)
  );
}
