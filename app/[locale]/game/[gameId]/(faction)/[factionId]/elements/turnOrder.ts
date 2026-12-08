import { useMemoizedGameDataValue } from "../../../../../../../src/context/dataHooks";
import { getCurrentTurnLogEntries } from "../../../../../../../src/util/api/actionLog";
import { getFactionVotes } from "../../../../../../../src/util/actionLog";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";
import { Optional } from "../../../../../../../src/util/types/types";

// Who plays between now and this faction's turn, starting with the active
// player and ending with this faction. Action phase: initiative order, skipping
// players who have passed; "PASSED" when this faction has passed. Strategy
// phase: speaker (pick) order, wrapping for the second pick at three or four
// players. Undefined when there is no active player or this faction has no
// turn left. Agenda phase, once voting starts: voting order, starting with
// the first player who has not voted yet.
export function useTurnQueue(factionId: FactionId) {
  return useMemoizedGameDataValue<GameData, Optional<FactionId[] | "PASSED">>(
    "",
    undefined,
    (data) => {
      if (data.state.phase === "STRATEGY") {
        return strategyQueue(data, factionId);
      }
      if (data.state.phase === "AGENDA") {
        return votingQueue(data, factionId);
      }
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

function strategyQueue(
  data: GameData,
  factionId: FactionId,
): Optional<FactionId[]> {
  const active = data.state.activeplayer;
  if (!active || active === "None" || active === factionId) {
    return undefined;
  }
  const byOrder: FactionId[] = [];
  for (const faction of Object.values(data.factions)) {
    if (faction) {
      byOrder[faction.order - 1] = faction.id;
    }
  }
  const numFactions = byOrder.length;
  if (byOrder[(data.factions[active]?.order ?? 0) - 1] !== active) {
    return undefined;
  }
  const totalPicks =
    numFactions === 3 || numFactions === 4 ? numFactions * 2 : numFactions;
  const picked = Object.values(data.strategycards ?? {}).filter(
    (card) => !!card.faction,
  ).length;
  const activeIndex = (data.factions[active]?.order ?? 1) - 1;
  const queue: FactionId[] = [active];
  for (let pick = picked + 1; pick < totalPicks; pick++) {
    const id = byOrder[(activeIndex + pick - picked) % numFactions];
    if (!id) {
      return undefined;
    }
    queue.push(id);
    if (id === factionId) {
      return queue;
    }
  }
  return undefined;
}

// Voting order: Argent Flight first, then clockwise from the speaker's left,
// with the speaker last. Same order as the main screen's voting column.
function votingOrder(data: GameData): FactionId[] {
  const speakerOrder = data.factions[data.state.speaker]?.order ?? 1;
  return Object.values(data.factions)
    .flatMap((faction) => (faction ? [faction] : []))
    .sort((a, b) => {
      if (a.id === "Argent Flight") {
        return -1;
      }
      if (b.id === "Argent Flight") {
        return 1;
      }
      if (a.order === speakerOrder) {
        return 1;
      }
      if (b.order === speakerOrder) {
        return -1;
      }
      if (a.order > speakerOrder && b.order < speakerOrder) {
        return -1;
      }
      if (a.order < speakerOrder && b.order > speakerOrder) {
        return 1;
      }
      return a.order - b.order;
    })
    .map((faction) => faction.id);
}

// Voters from the one voting now up to this faction, skipping anyone who has
// already voted.
function pendingVoters(data: GameData): FactionId[] {
  if (!data.state.votingStarted) {
    return [];
  }
  const currentTurn = getCurrentTurnLogEntries(data.actionLog ?? []);
  return votingOrder(data).filter((id) => !getFactionVotes(currentTurn, id));
}

function votingQueue(
  data: GameData,
  factionId: FactionId,
): Optional<FactionId[]> {
  const pending = pendingVoters(data);
  const index = pending.indexOf(factionId);
  if (index < 1) {
    return undefined;
  }
  return pending.slice(0, index + 1);
}

// Whoever should vote now, once voting has started.
export function useCurrentVoter() {
  return useMemoizedGameDataValue<GameData, Optional<FactionId>>(
    "",
    undefined,
    (data) =>
      data.state.phase === "AGENDA" ? pendingVoters(data)[0] : undefined,
  );
}
