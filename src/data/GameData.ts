import { IntlShape } from "react-intl";
import { getAbilities } from "../../server/data/abilities";
import { getActionCards } from "../../server/data/actionCards";
import { getAgendas } from "../../server/data/agendas";
import { getAttachments } from "../../server/data/attachments";
import { BASE_COLORS } from "../../server/data/colors";
import { getComponents } from "../../server/data/components";
import { getEdicts } from "../../server/data/edicts";
import { getEvents } from "../../server/data/events";
import { getFactions } from "../../server/data/factions";
import { getGenomes } from "../../server/data/genomes";
import { getLeaders } from "../../server/data/leaders";
import { getObjectives } from "../../server/data/objectives";
import { getParadigms } from "../../server/data/paradigms";
import { getPlanets } from "../../server/data/planets";
import { getRelics } from "../../server/data/relics";
import { getStrategyCards } from "../../server/data/strategyCards";
import { getSystems } from "../../server/data/systems";
import { getTechs } from "../../server/data/techs";
import { getUnitUpgrades } from "../../server/data/upgrades";
import {
  buildCompleteActionCards,
  buildCompleteAgendas,
  buildCompleteAttachments,
  buildCompleteComponents,
  buildCompleteFactions,
  buildCompleteLeaders,
  buildCompleteObjectives,
  buildCompletePlanets,
  buildCompleteRelics,
  buildCompleteState,
  buildCompleteStrategyCards,
  buildCompleteSystems,
  buildCompleteTechs,
} from "./gameDataBuilder";

export function buildBaseData(intl: IntlShape): BaseData {
  return {
    actionCards: getActionCards(intl),
    agendas: getAgendas(intl),
    attachments: getAttachments(intl),
    colors: BASE_COLORS,
    components: getComponents(intl),
    events: getEvents(intl),
    factions: getFactions(intl),
    leaders: getLeaders(intl),
    objectives: getObjectives(intl),
    planets: getPlanets(intl),
    relics: getRelics(intl),
    strategycards: getStrategyCards(intl),
    systems: getSystems(),
    techs: getTechs(intl),

    abilities: getAbilities(intl),
    edicts: getEdicts(intl),
    genomes: getGenomes(intl),
    paradigms: getParadigms(intl),
    upgrades: getUnitUpgrades(intl),
  };
}

const BASE_DATA_GETTERS: {
  [K in keyof BaseData]: (intl: IntlShape) => BaseData[K];
} = {
  actionCards: getActionCards,
  agendas: getAgendas,
  attachments: getAttachments,
  colors: () => BASE_COLORS,
  components: getComponents,
  events: getEvents,
  factions: getFactions,
  leaders: getLeaders,
  objectives: getObjectives,
  planets: getPlanets,
  relics: getRelics,
  strategycards: getStrategyCards,
  systems: () => getSystems(),
  techs: getTechs,
  abilities: getAbilities,
  edicts: getEdicts,
  genomes: getGenomes,
  paradigms: getParadigms,
  upgrades: getUnitUpgrades,
};

// Only the parts of the base data a builder reads. Building all of it runs
// every card's text through intl, which made each score or reveal tap slow
// on phones.
function buildBaseDataFor<K extends keyof BaseData>(
  intl: IntlShape,
  keys: K[],
): BaseData {
  const partial: Partial<BaseData> = {};
  for (const key of keys) {
    (partial as Record<K, BaseData[K]>)[key] = BASE_DATA_GETTERS[key](intl);
  }
  return partial as BaseData;
}

export function buildActionCards(
  storedGameData: StoredGameData,
  intl: IntlShape,
) {
  const baseData = buildBaseDataFor(intl, ["actionCards"]);

  return buildCompleteActionCards(baseData, storedGameData);
}

export function buildAgendas(storedGameData: StoredGameData, intl: IntlShape) {
  const baseData = buildBaseDataFor(intl, ["agendas"]);

  return buildCompleteAgendas(baseData, storedGameData);
}

export function buildAttachments(
  storedGameData: StoredGameData,
  intl: IntlShape,
) {
  const baseData = buildBaseDataFor(intl, ["attachments"]);

  return buildCompleteAttachments(baseData, storedGameData);
}

export function buildComponents(
  storedGameData: StoredGameData,
  intl: IntlShape,
) {
  const baseData = buildBaseDataFor(intl, ["abilities", "components", "factions", "genomes", "leaders", "paradigms"]);

  return buildCompleteComponents(baseData, storedGameData);
}

export function buildFactions(storedGameData: StoredGameData, intl: IntlShape) {
  const baseData = buildBaseDataFor(intl, ["factions"]);

  return buildCompleteFactions(baseData, storedGameData);
}

// TODO: Fix secrets (or remove ability to reveal them)
export function buildObjectives(
  storedGameData: StoredGameData,
  intl: IntlShape,
) {
  const baseData = buildBaseDataFor(intl, ["objectives"]);

  return buildCompleteObjectives(baseData, storedGameData);
}

export function buildPlanets(
  storedGameData: StoredGameData,
  intl: IntlShape,
  includePurged?: boolean,
) {
  const baseData = buildBaseDataFor(intl, ["planets"]);

  return buildCompletePlanets(baseData, storedGameData, includePurged);
}

export function buildRelics(storedGameData: StoredGameData, intl: IntlShape) {
  const baseData = buildBaseDataFor(intl, ["relics"]);
  return buildCompleteRelics(baseData, storedGameData);
}

export function buildState(storedGameData: StoredGameData) {
  return buildCompleteState(storedGameData);
}

export function buildStrategyCards(
  storedGameData: StoredGameData,
  intl: IntlShape,
) {
  const baseData = buildBaseDataFor(intl, ["strategycards"]);

  return buildCompleteStrategyCards(baseData, storedGameData);
}

export function buildSystems(storedGameData: StoredGameData, intl: IntlShape) {
  const baseData = buildBaseDataFor(intl, ["systems"]);
  return buildCompleteSystems(baseData, storedGameData);
}

export function buildTechs(storedGameData: StoredGameData, intl: IntlShape) {
  const baseData = buildBaseDataFor(intl, ["techs"]);
  return buildCompleteTechs(baseData, storedGameData);
}

export function buildLeaders(storedGameData: StoredGameData, intl: IntlShape) {
  const baseData = buildBaseDataFor(intl, ["leaders"]);

  return buildCompleteLeaders(baseData, storedGameData);
}
