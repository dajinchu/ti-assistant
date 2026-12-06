import { useMemoizedGameDataValue } from "../../../../../../../src/context/dataHooks";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";
import { Optional } from "../../../../../../../src/util/types/types";

// Who plays between now and this faction's turn in the action phase, in
// initiative order, starting with the active player and ending with this
// faction. Players who have passed are skipped. "PASSED" when this faction has
// passed; undefined when there is no active player or no order to follow.
export function useTurnQueue(factionId: FactionId) {
  return useMemoizedGameDataValue<GameData, Optional<FactionId[] | "PASSED">>(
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
      const queue: FactionId[] = [active];
      for (let step = 1; step < order.length; step++) {
        const id = order[(activeIndex + step) % order.length] as FactionId;
        if (id !== factionId && data.factions[id]?.passed) {
          continue;
        }
        queue.push(id);
        if (id === factionId) {
          return queue;
        }
      }
      return undefined;
    },
  );
}
