import { createIntl, createIntlCache, IntlShape } from "react-intl";
import {
  COMBAT_HINTS,
  COMBAT_PROMISSORIES,
  CombatHintData,
  CombatStep,
  getGenericUnits,
} from "../../server/data/combat";
import { getFactions } from "../../server/data/factions";
import { getLeaders } from "../../server/data/leaders";
import { getTechs } from "../../server/data/techs";
import { buildMergeFunction } from "./expansions";
import { hasTech } from "./api/techs";
import {
  antiFighterBarrage,
  bombardment,
  planetaryShield,
  spaceCannon,
} from "./strings";
import { Optional } from "./types/types";
import { objectKeys } from "./util";

export interface CombatHint {
  key: string;
  kind: CombatHintData["kind"] | "PROMISSORY";
  name: string;
  description?: string;
  leaderType?: LeaderType;
  // Set for another player's commander used through an alliance.
  fromFaction?: FactionId;
  techType?: TechType;
  unit?: Unit;
}

export type CombatHints = Partial<Record<CombatStep, CombatHint[]>>;

export const SPACE_UNIT_TYPES: UnitType[] = [
  "Flagship",
  "War Sun",
  "Dreadnought",
  "Carrier",
  "Cruiser",
  "Destroyer",
  "Fighter",
  "PDS",
];
const UNIT_ABILITY_STEPS: CombatStep[] = [
  "SPACE_CANNON_OFFENSE",
  "SPACE_CANNON_DEFENSE",
  "BOMBARDMENT",
  "ANTI_FIGHTER_BARRAGE",
];

export const GROUND_UNIT_TYPES: UnitType[] = ["Mech", "Infantry", "PDS"];

let englishData: Optional<{
  factions: Record<FactionId, BaseFaction>;
  leaders: Record<LeaderId, BaseLeader>;
  techs: Record<TechId, BaseTech>;
}>;
// Hints name faction abilities and units in English, since they have no ids,
// and match them by their position in the faction's data. The English data
// also lists every version of each card.
function getEnglishData() {
  if (!englishData) {
    const intl = createIntl({ locale: "en" }, createIntlCache());
    englishData = {
      factions: getFactions(intl),
      leaders: getLeaders(intl),
      techs: getTechs(intl),
    };
  }
  return englishData;
}

// The expansion whose version of a card's text is in use, matching how game
// data applies each enabled expansion's version in order. Versions that only
// rename a card keep the earlier text, so they don't count.
function getActiveVersion(
  item: Optional<{ omegas?: { expansion: Expansion }[] }>,
  expansions: Expansion[],
) {
  let version: Optional<Expansion>;
  for (const omega of item?.omegas ?? []) {
    const changesCard = Object.keys(omega).some(
      (key) => key !== "expansion" && key !== "name",
    );
    if (changesCard && expansions.includes(omega.expansion)) {
      version = omega.expansion;
    }
  }
  return version;
}

function getBaseItem(
  data: CombatHintData,
  englishFaction: Optional<BaseFaction>,
): Optional<{ omegas?: { expansion: Expansion }[] }> {
  const english = getEnglishData();
  switch (data.kind) {
    case "TECH":
      return english.techs[data.id as TechId];
    case "LEADER":
      return english.leaders[data.id as LeaderId];
    case "ABILITY":
      return englishFaction?.abilities?.find(
        (ability) => ability.name === data.id,
      );
    case "UNIT":
      return englishFaction?.units.find((unit) => unit.name === data.id);
    case "BREAKTHROUGH":
      return undefined;
  }
}

function upgradeToUnit(tech: Tech): Optional<Unit> {
  if (tech.type !== "UPGRADE") {
    return undefined;
  }
  return {
    abilities: tech.abilities,
    description: tech.description,
    expansion: tech.expansion,
    name: tech.name,
    stats: tech.stats,
    type: tech.unitType,
  };
}

// The version of each unit type the faction is currently using.
export function getFactionUnits(
  faction: Faction,
  techs: Partial<Record<TechId, Tech>>,
  intl: IntlShape,
) {
  const units: Partial<Record<UnitType, Unit>> = {};
  const genericUnits = getGenericUnits(intl);
  for (const type of objectKeys(genericUnits)) {
    const unit = genericUnits[type];
    if (!unit) {
      continue;
    }
    const upgrade = unit.upgrade ? techs[unit.upgrade] : undefined;
    units[type] = (hasTech(faction, upgrade) && upgrade
      ? upgradeToUnit(upgrade)
      : undefined) ?? { ...unit, upgrade: undefined };
  }
  // War Suns need to be researched.
  const warSun = techs["War Sun"];
  if (warSun && hasTech(faction, warSun)) {
    units["War Sun"] = upgradeToUnit(warSun);
  }
  for (const unit of faction.units) {
    const upgrade = unit.upgrade ? techs[unit.upgrade] : undefined;
    units[unit.type] =
      (hasTech(faction, upgrade) && upgrade
        ? upgradeToUnit(upgrade)
        : undefined) ?? unit;
  }
  return units;
}

function addHint(hints: CombatHints, step: CombatStep, hint: CombatHint) {
  const stepHints = hints[step] ?? [];
  if (!stepHints.some((existing) => existing.key === hint.key)) {
    stepHints.push(hint);
  }
  hints[step] = stepHints;
}

export function getCombatHints({
  combatType,
  expansions,
  faction,
  intl,
  isAttacker,
  leaders,
  techs,
}: {
  combatType: CombatType;
  expansions: Expansion[];
  faction: Faction;
  intl: IntlShape;
  isAttacker: boolean;
  leaders: Partial<Record<LeaderId, Leader>>;
  techs: Partial<Record<TechId, Tech>>;
}) {
  const hints: CombatHints = {};

  // Unit abilities that happen at a specific step.
  const units = getFactionUnits(faction, techs, intl);
  const spaceCannonText = spaceCannon("", intl).trim();
  const bombardmentText = bombardment("", intl).trim();
  const planetaryShieldText = planetaryShield(intl);
  const antiFighterBarrageText = antiFighterBarrage("", intl).trim();
  // Units that roll a combat die every round, in the order of the Units tab.
  const rollTypes =
    combatType === "SPACE" ? SPACE_UNIT_TYPES : GROUND_UNIT_TYPES;
  for (const type of rollTypes) {
    const unit = units[type];
    const combat = unit?.stats.combat;
    if (!unit || combat === undefined) {
      continue;
    }
    addHint(hints, "ROLL_DICE", {
      key: `unit-${unit.type}-combat`,
      kind: "UNIT",
      name: `${unit.name} · ${combat}`,
      description: unit.description,
      unit,
    });
  }
  for (const unit of Object.values(units)) {
    for (const ability of unit.abilities ?? []) {
      const hint: CombatHint = {
        key: `unit-${unit.type}-${ability}`,
        kind: "UNIT",
        name: `${unit.name} · ${ability}`,
        description: unit.description,
        unit,
      };
      if (ability.startsWith(spaceCannonText)) {
        if (combatType === "SPACE") {
          addHint(hints, "SPACE_CANNON_OFFENSE", hint);
        } else if (!isAttacker) {
          addHint(hints, "SPACE_CANNON_DEFENSE", hint);
        }
      } else if (ability.startsWith(antiFighterBarrageText)) {
        if (combatType === "SPACE") {
          addHint(hints, "ANTI_FIGHTER_BARRAGE", hint);
        }
      } else if (ability.startsWith(bombardmentText)) {
        if (combatType === "GROUND" && isAttacker) {
          addHint(hints, "BOMBARDMENT", hint);
        }
      } else if (ability === planetaryShieldText) {
        if (combatType === "GROUND" && !isAttacker) {
          addHint(hints, "BOMBARDMENT", hint);
        }
      }
    }
  }

  const baseFaction = getEnglishData().factions[faction.id];
  const englishFaction = baseFaction
    ? buildMergeFunction(expansions)(baseFaction)
    : undefined;
  for (const data of COMBAT_HINTS) {
    // Techs only need to be owned: Nekro can gain other factions' techs.
    // Commanders can also be used through an alliance.
    const viaAlliance =
      data.kind === "LEADER" &&
      !!data.faction &&
      (faction.alliances ?? []).includes(data.faction);
    if (
      data.kind !== "TECH" &&
      data.faction &&
      data.faction !== faction.id &&
      !viaAlliance
    ) {
      continue;
    }
    if (data.role === "ATTACKER" && !isAttacker) {
      continue;
    }
    if (data.role === "DEFENDER" && isAttacker) {
      continue;
    }
    // Each entry describes one version of the card.
    const baseItem = getBaseItem(data, englishFaction);
    if (getActiveVersion(baseItem, expansions) !== data.expansion) {
      continue;
    }
    const steps = combatType === "SPACE" ? data.space : data.ground;
    if (steps.length === 0) {
      continue;
    }
    const hint = getHint(data, faction, englishFaction, leaders, techs);
    if (!hint) {
      continue;
    }
    for (const step of steps) {
      // Unit abilities already cover these steps.
      if (
        hint.unit &&
        UNIT_ABILITY_STEPS.includes(step) &&
        (step !== "ANTI_FIGHTER_BARRAGE" ||
          (hint.unit.abilities ?? []).some((ability) =>
            ability.startsWith(antiFighterBarrageText),
          ))
      ) {
        continue;
      }
      addHint(hints, step, hint);
    }
  }

  return hints;
}

function getHint(
  data: CombatHintData,
  faction: Faction,
  englishFaction: Optional<BaseFaction>,
  leaders: Partial<Record<LeaderId, Leader>>,
  techs: Partial<Record<TechId, Tech>>,
): Optional<CombatHint> {
  switch (data.kind) {
    case "TECH": {
      const tech = techs[data.id as TechId];
      if (!tech || !hasTech(faction, tech)) {
        return undefined;
      }
      return {
        key: `tech-${tech.id}`,
        kind: "TECH",
        name: tech.name,
        description: tech.description,
        techType: tech.type,
        unit: upgradeToUnit(tech),
      };
    }
    case "LEADER": {
      const leader = leaders[data.id as LeaderId];
      if (!leader) {
        return undefined;
      }
      const fromAlliance =
        leader.faction !== faction.id &&
        leader.type === "COMMANDER" &&
        (faction.alliances ?? []).includes(leader.faction);
      if (leader.faction !== faction.id && !fromAlliance) {
        return undefined;
      }
      // Agents start readied; commanders and heroes need to be unlocked.
      const state =
        leader.state ?? (leader.type === "AGENT" ? "readied" : "locked");
      if (state !== "readied") {
        return undefined;
      }
      return {
        key: `leader-${leader.id}`,
        kind: "LEADER",
        name: leader.name,
        description: leader.description,
        leaderType: leader.type,
        fromFaction: fromAlliance ? leader.faction : undefined,
      };
    }
    case "ABILITY": {
      const index = (englishFaction?.abilities ?? []).findIndex(
        (ability) => ability.name === data.id,
      );
      const ability = faction.abilities?.[index];
      if (!ability) {
        return undefined;
      }
      return {
        key: `ability-${data.id}`,
        kind: "ABILITY",
        name: ability.name,
        description: ability.description,
      };
    }
    case "UNIT": {
      const index = (englishFaction?.units ?? []).findIndex(
        (unit) => unit.name === data.id,
      );
      const unit = faction.units[index];
      if (!unit) {
        return undefined;
      }
      const upgrade = unit.upgrade ? techs[unit.upgrade] : undefined;
      const current =
        (hasTech(faction, upgrade) && upgrade
          ? upgradeToUnit(upgrade)
          : undefined) ?? unit;
      return {
        key: `unit-${data.id}`,
        kind: "UNIT",
        name: current.name,
        description: current.description,
        unit: current,
      };
    }
    case "BREAKTHROUGH": {
      const breakthrough = faction.breakthrough;
      if (
        !breakthrough ||
        breakthrough.id !== data.id ||
        !breakthrough.state ||
        breakthrough.state === "locked"
      ) {
        return undefined;
      }
      return {
        key: `breakthrough-${breakthrough.id}`,
        kind: "BREAKTHROUGH",
        name: breakthrough.name,
        description: breakthrough.description,
      };
    }
  }
}

// Combat-relevant promissory notes of the factions in this game. Players can't
// play their own notes, and who holds which note isn't tracked, so these are
// notes either player might have.
export function getCombatPromissories({
  attacker,
  combatType,
  defender,
  expansions,
  factions,
}: {
  attacker: FactionId;
  combatType: CombatType;
  defender: FactionId;
  expansions: Expansion[];
  factions: Partial<Record<FactionId, Faction>>;
}) {
  const hints: CombatHints = {};
  for (const data of COMBAT_PROMISSORIES) {
    const owner = factions[data.faction];
    if (!owner) {
      continue;
    }
    const steps = combatType === "SPACE" ? data.space : data.ground;
    if (steps.length === 0) {
      continue;
    }
    if (
      data.ownerInCombat &&
      data.faction !== attacker &&
      data.faction !== defender
    ) {
      continue;
    }
    const baseFaction = getEnglishData().factions[data.faction];
    const index = (baseFaction?.promissories ?? []).findIndex(
      (note) => note.name === data.id,
    );
    if (
      getActiveVersion(baseFaction?.promissories?.[index], expansions) !==
      data.expansion
    ) {
      continue;
    }
    const note = owner.promissories?.[index];
    if (!note) {
      continue;
    }
    for (const step of steps) {
      addHint(hints, step, {
        key: `promissory-${data.id}`,
        kind: "PROMISSORY",
        name: note.name,
        description: note.description,
        fromFaction: data.faction,
      });
    }
  }
  return hints;
}
