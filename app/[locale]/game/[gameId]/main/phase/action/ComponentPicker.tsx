"use client";

import React, { ReactNode, use, useState } from "react";
import {
  defineMessages,
  FormattedMessage,
  IntlShape,
  useIntl,
} from "react-intl";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import { ModalContent } from "../../../../../../../src/components/Modal/Modal";
import TechIcon from "../../../../../../../src/components/TechIcon/TechIcon";
import combatStyles from "../../../../../../../src/components/CombatHelper/CombatHelper.module.scss";
import { ModalContext } from "../../../../../../../src/context/contexts";
import {
  useActionCards,
  useLeaders,
  useRelics,
  useTechs,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useFactions } from "../../../../../../../src/context/factionDataHooks";
import ActionCardsSVG from "../../../../../../../src/icons/expedition/ActionCards";
import FlagshipSVG from "../../../../../../../src/icons/units/Flagship";
import LeaderSVG from "../../../../../../../src/icons/ui/Leader";
import PlanetMenuSVG from "../../../../../../../src/icons/ui/PlanetMenu";
import PromissoryMenuSVG from "../../../../../../../src/icons/ui/PromissoryMenu";
import RelicMenuSVG from "../../../../../../../src/icons/ui/RelicMenu";
import SynergySVG from "../../../../../../../src/icons/ui/Synergy";
import infoStyles from "../../../../../../../src/InfoModal.module.scss";
import { hasTech } from "../../../../../../../src/util/api/techs";
import {
  leaderTypeString,
  unitTypeString,
} from "../../../../../../../src/util/strings";
import { Optional } from "../../../../../../../src/util/types/types";
import { rem } from "../../../../../../../src/util/util";
import styles from "./ComponentPicker.module.scss";

const M = defineMessages({
  yours: {
    id: "fYkNeh",
    description:
      "Heading for the component actions that belong to the active faction.",
    defaultMessage: "Yours",
  },
  explorationRelic: {
    id: "t0EFbu",
    description: "Abilities related to exploration and relics.",
    defaultMessage: "Exploration/Relic",
  },
  events: {
    id: "WVs5Hr",
    description: "Event actions.",
    defaultMessage: "Events",
  },
  actionCards: {
    id: "HW1UF8",
    description: "Cards that are used to make actions.",
    defaultMessage: "Action Cards",
  },
  promissory: {
    id: "gJ0zvC",
    description:
      "Heading for promissory notes that can be played as a component action.",
    defaultMessage: "Promissory Notes",
  },
  other: {
    id: "sgqLYB",
    description: "Text on a button used to select a non-listed value",
    defaultMessage: "Other",
  },
  search: {
    id: "hY972o",
    description:
      "Placeholder text in a field used to search component actions.",
    defaultMessage: "Search component actions",
  },
  noMatches: {
    id: "pc+Kw3",
    description: "Shown when a search for component actions finds nothing.",
    defaultMessage: "No matches",
  },
  exhausted: {
    id: "5j0hPQ",
    description: "Label on a component that has been exhausted.",
    defaultMessage: "Exhausted",
  },
  used: {
    id: "Ag+rF6",
    description: "Label on a component that has already been used.",
    defaultMessage: "Used",
  },
  discarded: {
    id: "FN1OZr",
    description: "Label on an action card that has been discarded.",
    defaultMessage: "Discarded",
  },
  moreInfo: {
    id: "t3A+3x",
    description: "Label for a button that shows the full text of a component.",
    defaultMessage: "Full text",
  },
  unknownHolder: {
    id: "umQLdD",
    description:
      "Tooltip explaining that it is unknown which player holds these promissory notes.",
    defaultMessage: "Promissory note that either player might hold",
  },
  tech: {
    id: "X/b3v+",
    description: "Type label for a technology component.",
    defaultMessage: "Tech",
  },
  relic: {
    id: "2CLe3m",
    description: "Type label for a relic component.",
    defaultMessage: "Relic",
  },
  actionCard: {
    id: "CUGpBB",
    description: "Type label for an action card component.",
    defaultMessage: "Action Card",
  },
  promissoryNote: {
    id: "cIGbGV",
    description: "Type label for a promissory note component.",
    defaultMessage: "Promissory Note",
  },
  exploration: {
    id: "wLqIX/",
    description: "Type label for an exploration component.",
    defaultMessage: "Exploration",
  },
  event: {
    id: "pUn+He",
    description: "Type label for an event component.",
    defaultMessage: "Event",
  },
  ability: {
    id: "crfcCR",
    description: "Type label for a faction ability component.",
    defaultMessage: "Ability",
  },
  planet: {
    id: "Zl3hXL",
    description: "Type label for a planet component.",
    defaultMessage: "Planet",
  },
  breakthrough: {
    id: "eQmF5i",
    description:
      "Faction ability introduced in Thunder's Edge that usually includes a tech synergy.",
    defaultMessage: "Breakthrough",
  },
  component: {
    id: "PD5UD2",
    description: "Type label for a component of an unspecified kind.",
    defaultMessage: "Component",
  },
  // Follow-up badges: what the player does next once the component is picked.
  fuResearch: {
    id: "m5JrqU",
    description: "Badge on a component action: research a technology next.",
    defaultMessage: "Research",
  },
  fuGainTech: {
    id: "Dg3QhI",
    description: "Badge on a component action: gain a technology next.",
    defaultMessage: "Gain tech",
  },
  fuSwapTech: {
    id: "P9svkV",
    description:
      "Badge on a component action: return a technology and research another.",
    defaultMessage: "Swap tech",
  },
  fuPurgeTech: {
    id: "cQ+Pn8",
    description: "Badge on a component action: purge a technology next.",
    defaultMessage: "Purge tech",
  },
  fuGainRelic: {
    id: "5pNBPv",
    description: "Badge on a component action: gain a relic next.",
    defaultMessage: "Gain relic",
  },
  fuPurgeRelic: {
    id: "mBtxx5",
    description: "Badge on a component action: purge a relic next.",
    defaultMessage: "Purge relic",
  },
  fuExplore: {
    id: "ChGB5W",
    description: "Badge on a component action: explore next.",
    defaultMessage: "Explore",
  },
  fuPurgePlanet: {
    id: "cWIy2G",
    description: "Badge on a component action: purge a planet next.",
    defaultMessage: "Purge planet",
  },
  fuAttach: {
    id: "EcnFw7",
    description:
      "Badge on a component action: attach a token to a planet next.",
    defaultMessage: "Attach",
  },
  fuAddSystem: {
    id: "c0MuGt",
    description: "Badge on a component action: add a system to the map next.",
    defaultMessage: "Add system",
  },
  fuPickCard: {
    id: "Y0tEHP",
    description: "Badge on a component action: pick a spliced card next.",
    defaultMessage: "Pick card",
  },
  fuSplice: {
    id: "MQuDvz",
    description: "Badge on a component action: run a splice next.",
    defaultMessage: "Splice",
  },
  fuChoosePlanet: {
    id: "Zl2gkK",
    description: "Badge on a component action: choose a planet next.",
    defaultMessage: "Choose planet",
  },
  fuChooseFaction: {
    id: "6l64bZ",
    description: "Badge on a component action: choose a faction next.",
    defaultMessage: "Choose faction",
  },
  fuNewSpeaker: {
    id: "hd/TFs",
    description: "Badge on a component action: choose a new speaker next.",
    defaultMessage: "New speaker",
  },
  fuPickAgent: {
    id: "PfSmxM",
    description: "Badge on a component action: pick an agent next.",
    defaultMessage: "Pick agent",
  },
  fuChoose: {
    id: "ifozvJ",
    description: "Badge on a component action: make a choice next.",
    defaultMessage: "Choose",
  },
});

type FollowUp = keyof typeof FOLLOW_UPS;

// Mirrors the cases of the switch in ComponentDetails (ComponentAction.tsx):
// every component that shows a follow-up input after being chosen. Components
// whose case only displays text (Total War) are left out.
const FOLLOW_UPS = {
  fuResearch: ["Enigmatic Device", "Focused Research"],
  fuGainTech: [
    "Share Knowledge",
    "Plagiarize",
    "Visionaria Select",
    "UNITDSGNFLAYESH",
  ],
  fuSwapTech: ["Divert Funding"],
  fuPurgeTech: ["Ta Zern (Deepwrought)", "Vaults of the Heir"],
  fuGainRelic: [
    "Gain Relic",
    "Black Market Forgery",
    "Hesh and Prit",
    "Create",
    "Fabrication",
    "Forge Legend",
  ],
  fuPurgeRelic: ["Unravel"],
  fuExplore: ["Exploration Probe", "Circlet of the Void"],
  fuPurgePlanet: ["Stellar Converter", "Conventions of War Abandoned"],
  fuAttach: ["Nano-Forge", "Terraform"],
  fuAddSystem: ["Age of Exploration", "Star Chart", "Azdel's Key"],
  fuPickCard: [
    "Coerce",
    "Elevate",
    "Eternity's End",
    "Evolve",
    "Genophage",
    "Irradiate",
    "Mutate",
    "Brillance of the Hylar",
    "Devour World",
  ],
  fuSplice: ["Helix"],
  fuChoosePlanet: [
    "Planetary Rigs",
    "Industrial Initiative",
    "Mining Initiative",
  ],
  fuChooseFaction: ["Z'eu", "Transpose", "Witching Hour"],
  fuNewSpeaker: ["Book of Latvinia"],
  fuPickAgent: ["Ssruu"],
  fuChoose: [
    "Dynamis Core",
    "Blessing of the Yin",
    "Dannel of the Tenth",
    "Changing the Ways",
    "Riftwalker Meian",
    "Mathis Mathinus",
    "Sins of the Father",
    "Overrule",
    "Strategize",
    "The Silver Flame",
    "Executive Order",
  ],
} as const;

// Same cleanup the app applies to a component name before playing it.
export function playedName(name: string) {
  return name.replace(/\./g, "").replace(/,/g, "").replace(/ Ω/g, "");
}

function followUpFor(id: string): Optional<FollowUp> {
  const name = playedName(id);
  for (const [key, names] of Object.entries(FOLLOW_UPS)) {
    if ((names as readonly string[]).includes(name)) {
      return key as FollowUp;
    }
  }
  return undefined;
}

export type AnyComponent = ActionCard | Component | Relic;

export function InfoContent({ component }: { component: AnyComponent }) {
  return (
    <div
      style={{
        boxSizing: "border-box",
        width: "100%",
        minWidth: rem(20),
        padding: rem(4),
        whiteSpace: "pre-line",
        textAlign: "center",
        fontSize: rem(32),
      }}
    >
      <div className="flexColumn" style={{ gap: rem(32) }}>
        <FormattedDescription description={component.description} />
      </div>
    </div>
  );
}

function plainText(text: string) {
  return text.replace(/\s*\n+\s*/g, " ").trim();
}

function kindOf(
  component: AnyComponent,
  intl: IntlShape,
): { icon: ReactNode; label: string; tech?: TechType } {
  if ("timing" in component && "count" in component) {
    return {
      icon: <ActionCardsSVG />,
      label: intl.formatMessage(M.actionCard),
    };
  }
  if (!("type" in component)) {
    return {
      icon: <RelicMenuSVG color="var(--relic-color)" />,
      label: intl.formatMessage(M.relic),
    };
  }
  switch (component.type) {
    case "LEADER":
      return {
        icon: <LeaderSVG />,
        label: component.leader
          ? leaderTypeString(component.leader, intl)
          : intl.formatMessage(M.component),
      };
    case "TECH":
      return { icon: null, label: intl.formatMessage(M.tech) };
    case "EXPLORATION":
      return {
        icon: <PlanetMenuSVG />,
        label: intl.formatMessage(M.exploration),
      };
    case "EVENT":
      return { icon: <ActionCardsSVG />, label: intl.formatMessage(M.event) };
    case "PROMISSORY":
      return {
        icon: <PromissoryMenuSVG />,
        label: intl.formatMessage(M.promissoryNote),
      };
    case "ABILITY":
      return { icon: <SynergySVG />, label: intl.formatMessage(M.ability) };
    case "FLAGSHIP":
      return {
        icon: <FlagshipSVG size="100%" />,
        label: unitTypeString("Flagship", intl),
      };
    case "BREAKTHROUGH":
      return {
        icon: <SynergySVG />,
        label: intl.formatMessage(M.breakthrough),
      };
    case "PLANET":
      return { icon: <PlanetMenuSVG />, label: intl.formatMessage(M.planet) };
    default:
      return { icon: <SynergySVG />, label: intl.formatMessage(M.component) };
  }
}

// Icon and type label for any component, used by the chosen-component card.
export function useComponentKind(component: AnyComponent) {
  const intl = useIntl();
  const techs = useTechs();
  const kind = kindOf(component, intl);
  if ("type" in component && component.type === "TECH") {
    const tech = techs[component.id as TechId];
    if (tech) {
      kind.icon = <TechIcon type={tech.type} size="100%" />;
    }
  }
  return kind;
}

export function ComponentIcon({ component }: { component: AnyComponent }) {
  return <>{useComponentKind(component).icon}</>;
}

function InfoButton({ component }: { component: AnyComponent }) {
  const { openModal } = use(ModalContext);
  const intl = useIntl();
  return (
    <button
      type="button"
      className={`iconButton ${styles.Info}`}
      aria-label={intl.formatMessage(M.moreInfo)}
      onClick={() =>
        openModal(
          <ModalContent
            title={<div style={{ fontSize: rem(40) }}>{component.name}</div>}
          >
            <div className={infoStyles.infoContent}>
              <InfoContent component={component} />
            </div>
          </ModalContent>,
        )
      }
    >
      &#x24D8;
    </button>
  );
}

type RowState = "exhausted" | "used" | "discarded";

interface Item {
  key: string;
  id: string;
  component: AnyComponent;
  state?: RowState;
  showKind?: boolean;
  // Promissory notes: the faction that owns the card.
  owner?: FactionId;
  icon?: ReactNode;
}

interface Section {
  key: string;
  label: ReactNode;
  items: Item[];
  // Promissory notes show a "?" where the holder would be.
  unknownHolder?: boolean;
}

function toRowState(state: Optional<string>): Optional<RowState> {
  if (state === "exhausted" || state === "used" || state === "discarded") {
    return state;
  }
  return undefined;
}

function Row({
  item,
  section,
  onSelect,
  disabled,
}: {
  item: Item;
  section: Section;
  onSelect: (id: string) => void;
  disabled: boolean;
}) {
  const intl = useIntl();
  const kind = useComponentKind(item.component);
  const followUp = followUpFor(item.id);
  const description = plainText(item.component.description ?? "");
  const stateLabel =
    item.state === "exhausted"
      ? intl.formatMessage(M.exhausted)
      : item.state === "used"
        ? intl.formatMessage(M.used)
        : item.state === "discarded"
          ? intl.formatMessage(M.discarded)
          : null;
  return (
    <div className={`${styles.Row} ${item.state ? styles.faded : ""}`}>
      <button
        type="button"
        className={styles.Pick}
        onClick={() => onSelect(item.id)}
        disabled={disabled}
        title={description}
      >
        <span className={styles.Name}>
          <span className={styles.Icon}>
            {section.unknownHolder && item.owner ? (
              <FactionIcon factionId={item.owner} size="100%" />
            ) : (
              kind.icon
            )}
          </span>
          <span className={styles.NameText}>{item.component.name}</span>
          {item.showKind ? (
            <span className={styles.Kind}>{kind.label}</span>
          ) : null}
          {stateLabel || followUp || section.unknownHolder ? (
            <span className={styles.Meta}>
              {section.unknownHolder ? (
                <span
                  className={combatStyles.UnknownBadge}
                  title={intl.formatMessage(M.unknownHolder)}
                >
                  ?
                </span>
              ) : null}
              {stateLabel ? (
                <span className={styles.State}>{stateLabel}</span>
              ) : null}
              {followUp ? (
                <span className={styles.Badge}>
                  {intl.formatMessage(M[followUp])} &rsaquo;
                </span>
              ) : null}
            </span>
          ) : null}
        </span>
        <span className={styles.Desc}>{description}</span>
      </button>
      <InfoButton component={item.component} />
    </div>
  );
}

// Shows every component action the active faction can use right now. The
// grouping and filtering match the old hover menus; picking a row selects it.
export function ComponentPicker({
  components,
  selectComponent,
  factionId,
}: {
  components: Component[];
  selectComponent: (componentName: string) => void;
  factionId: FactionId;
}) {
  const allActionCards = useActionCards();
  const factions = useFactions();
  const leaders = useLeaders();
  const relics = useRelics();
  const techs = useTechs();
  const viewOnly = useViewOnly();
  const intl = useIntl();
  const [query, setQuery] = useState("");

  const faction = factions[factionId];

  const nonTechComponents: (BaseComponent & GameComponent)[] =
    components.filter(
      (component) => component.type !== "TECH",
    ) as (BaseComponent & GameComponent)[];
  const actionCards = Object.values(allActionCards)
    .filter((actionCard) => actionCard.timing === "COMPONENT_ACTION")
    .sort((a, b) => (a.name > b.name ? 1 : -1));
  const techComponents = components.filter(
    (component) => component.type === "TECH",
  );
  const leaderComponents = nonTechComponents
    .filter((component) => component.type === "LEADER")
    .filter((component) => {
      const leader = leaders[component.id as LeaderId];
      if (!leader) {
        return false;
      }
      return leader.state !== "purged";
    })
    .sort((a, b) => {
      if (a.leader === "AGENT") {
        return -1;
      }
      if (a.leader === "HERO") {
        return 1;
      }
      return 0;
    });
  const exploration = [
    ...nonTechComponents.filter(
      (component) => component.type === "EXPLORATION",
    ),
    ...Object.values(relics).filter((relic) => {
      return (
        relic.timing === "COMPONENT_ACTION" &&
        relic.owner === factionId &&
        relic.state !== "purged"
      );
    }),
  ].sort((a, b) => (a.name > b.name ? 1 : -1));
  const events = nonTechComponents
    .filter((component) => component.type === "EVENT")
    .filter((event) => {
      if (event.requiresTech) {
        if (!faction) {
          return false;
        }
        const tech = techs[event.requiresTech];
        return hasTech(faction, tech);
      }
      return true;
    });
  // Only notes that name an owning faction were ever listed.
  const promissory = nonTechComponents.filter(
    (component) => component.type === "PROMISSORY" && !!component.faction,
  );
  const promissoryByFaction: Partial<Record<FactionId, Component[]>> = {};
  promissory.forEach((component) => {
    if (!component.faction) {
      return;
    }
    const factionComponents = promissoryByFaction[component.faction] ?? [];
    factionComponents.push(component);
    promissoryByFaction[component.faction] = factionComponents;
  });
  const others = nonTechComponents
    .filter(
      (component) =>
        component.type !== "LEADER" &&
        component.type !== "CARD" &&
        component.type !== "RELIC" &&
        component.type !== "PROMISSORY" &&
        component.type !== "EXPLORATION" &&
        component.type !== "EVENT",
    )
    .filter(
      (component) =>
        component.type !== "BREAKTHROUGH" ||
        (faction?.breakthrough?.state &&
          faction.breakthrough.state !== "locked"),
    )
    .filter(
      (component) =>
        component.type !== "ABILITY" ||
        component.owner === factionId ||
        component.faction === factionId,
    )
    .sort((a, b) => (a.name > b.name ? 1 : -1));

  const isYours = (c: BaseComponent) =>
    c.type === "ABILITY" || c.type === "FLAGSHIP" || c.type === "BREAKTHROUGH";

  const yoursItems: Item[] = [];
  leaderComponents.forEach((component) => {
    const leader = leaders[component.id as LeaderId];
    if (!leader || leader.state === "purged" || !component.leader) {
      return;
    }
    yoursItems.push({
      key: `leader-${component.id}`,
      id: component.id,
      component,
      state: leader.state === "exhausted" ? "exhausted" : undefined,
      showKind: true,
    });
  });
  techComponents.forEach((component) => {
    if (!faction) {
      return;
    }
    const gameTech = faction.techs[component.id as TechId];
    yoursItems.push({
      key: `tech-${component.id}`,
      id: component.id,
      component,
      state: gameTech?.state === "exhausted" ? "exhausted" : undefined,
      showKind: true,
    });
  });
  others.filter(isYours).forEach((component) => {
    let state: Optional<RowState>;
    if (component.type === "FLAGSHIP") {
      state = toRowState(component.state);
      state = state === "exhausted" || state === "used" ? state : undefined;
    } else if (component.type === "BREAKTHROUGH") {
      const bs = faction?.breakthrough?.state;
      state = bs === "exhausted" || bs === "used" ? bs : undefined;
    }
    yoursItems.push({
      key: `other-${component.id}`,
      id: component.id,
      component,
      state,
      showKind: true,
    });
  });

  const sections: Section[] = [
    { key: "yours", label: intl.formatMessage(M.yours), items: yoursItems },
    {
      key: "exploration",
      label: intl.formatMessage(M.explorationRelic),
      items: exploration.map((component) => {
        const state = toRowState(component.state);
        return {
          key: `exp-${component.id}`,
          id: component.id,
          component,
          state: state === "exhausted" || state === "used" ? state : undefined,
          showKind: false,
        };
      }),
    },
    {
      key: "events",
      label: intl.formatMessage(M.events),
      items: events.map((component) => ({
        key: `event-${component.id}`,
        id: component.id,
        component,
      })),
    },
    {
      key: "cards",
      label: intl.formatMessage(M.actionCards),
      items: actionCards.map((actionCard) => ({
        key: `card-${actionCard.id}`,
        id: actionCard.id,
        component: actionCard,
        state: actionCard.state === "discarded" ? "discarded" : undefined,
      })),
    },
    {
      key: "promissory",
      label: intl.formatMessage(M.promissory),
      unknownHolder: true,
      items: Object.entries(promissoryByFaction).flatMap(([owner, comps]) =>
        (comps ?? []).map((component) => {
          const state = toRowState(component.state);
          return {
            key: `prom-${component.id}`,
            id: component.id,
            component,
            owner: owner as FactionId,
            state:
              state === "exhausted" || state === "used" ? state : undefined,
          };
        }),
      ),
    },
    {
      key: "other",
      label: intl.formatMessage(M.other),
      items: others
        .filter((component) => !isYours(component))
        .map((component) => ({
          key: `oth-${component.id}`,
          id: component.id,
          component,
          showKind: true,
        })),
    },
  ];

  const needle = query.trim().toLowerCase();
  const visible = sections
    .map((section) => ({
      ...section,
      items: needle
        ? section.items.filter(
            (item) =>
              item.component.name.toLowerCase().includes(needle) ||
              plainText(item.component.description ?? "")
                .toLowerCase()
                .includes(needle),
          )
        : section.items,
    }))
    .filter((section) => section.items.length > 0);

  return (
    <div className={styles.Picker}>
      <input
        type="search"
        className={styles.Search}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={intl.formatMessage(M.search)}
        aria-label={intl.formatMessage(M.search)}
      />
      <div className={styles.Scroll}>
        {visible.length === 0 ? (
          <div className={styles.Empty}>
            <FormattedMessage {...M.noMatches} />
          </div>
        ) : null}
        {visible.map((section) => (
          <section key={section.key} className={styles.Section}>
            <h4 className={styles.Heading}>{section.label}</h4>
            <div className={styles.Grid}>
              {section.items.map((item) => (
                <Row
                  key={item.key}
                  item={item}
                  section={section}
                  onSelect={selectComponent}
                  disabled={viewOnly}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
