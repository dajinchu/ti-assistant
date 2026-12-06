import { useMemoizedGameDataValue } from "../../../../../../../src/context/dataHooks";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";
import { Optional } from "../../../../../../../src/util/types/types";

// How many turns until this faction plays, in the action phase: 1 means they
// are next. Follows the same initiative order as the main screen, skipping
// players who have passed. "PASSED" when this faction has passed.
export function useTurnsAway(factionId: FactionId) {
  return useMemoizedGameDataValue<GameData, Optional<number | "PASSED">>(
    "",
    undefined,
    (data) => {
      if (data.factions[factionId]?.passed) {
        return "PASSED";
      }
      const active = data.state.activeplayer;
      if (!active || active === "None" || active === factionId) {
        return undefined;
      }
      const order: FactionId[] = [];
      for (const card of sortStrategyCards(
        Object.values(data.strategycards ?? {}),
      )) {
        if (card.faction && !order.includes(card.faction)) {
          order.push(card.faction);
        }
      }
      const activeIndex = order.indexOf(active);
      if (activeIndex === -1 || !order.includes(factionId)) {
        return undefined;
      }
      let turns = 0;
      for (let step = 1; step < order.length; step++) {
        const id = order[(activeIndex + step) % order.length] as FactionId;
        if (id !== factionId && data.factions[id]?.passed) {
          continue;
        }
        turns++;
        if (id === factionId) {
          return turns;
        }
      }
      return undefined;
    },
  );
}
