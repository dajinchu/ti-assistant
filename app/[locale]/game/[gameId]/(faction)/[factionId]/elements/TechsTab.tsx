import { CSSProperties, use, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { AddTechList } from "../../../../../../../src/AddTechList";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import { ModalContent } from "../../../../../../../src/components/Modal/Modal";
import TechIcon from "../../../../../../../src/components/TechIcon/TechIcon";
import { ModalContext } from "../../../../../../../src/context/contexts";
import {
  useTechs,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useFaction,
  useFactionColors,
  useFactions,
  useFactionTechs,
} from "../../../../../../../src/context/factionDataHooks";
import { useCompleteOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import { TechRow } from "../../../../../../../src/TechRow";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import { objectEntries } from "../../../../../../../src/util/util";
import { Emblem } from "./ObjectivesTab";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import {
  filterToUnownedTechs,
  getTechColor,
} from "../../../../../../../src/util/techs";
import PhoneTechPicker from "../../../../../../../src/components/TechResearchSection/PhoneTechPicker";
import { usePhonePicker } from "../../../../../../../src/components/PickerSheet/PickerSheet";
import styles from "./Tabs.module.scss";

const COLOURS = ["BLUE", "GREEN", "YELLOW", "RED"] as const;

// Everyone's techs, one block per faction. The viewed faction goes first and
// keeps its research and remove controls.
type TechsView = "faction" | "tech";
const VIEW_KEY = "tia.techsView";

function getTechsView(): TechsView {
  if (typeof window === "undefined") {
    return "faction";
  }
  return window.localStorage.getItem(VIEW_KEY) === "tech" ? "tech" : "faction";
}

function setTechsView(view: TechsView) {
  try {
    window.localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Private mode: the choice just won't stick.
  }
}

// Everyone's techs, one block per faction, or one list by tech. The viewed
// faction goes first and keeps its research and remove controls.
export default function TechsTab({ factionId }: { factionId: FactionId }) {
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const ordered = [factionId, ...order.filter((id) => id !== factionId)];
  const [view, setView] = useState<TechsView>(getTechsView);

  function choose(next: TechsView) {
    setView(next);
    setTechsView(next);
  }

  return (
    <div className={styles.Stack}>
      <div className={styles.TechsToggle} role="tablist">
        <button
          role="tab"
          aria-selected={view === "faction"}
          className={view === "faction" ? styles.on : ""}
          onClick={() => choose("faction")}
        >
          <FormattedMessage
            id="lJKk6P"
            description="Switch that lists techs grouped by faction."
            defaultMessage="By faction"
          />
        </button>
        <button
          role="tab"
          aria-selected={view === "tech"}
          className={view === "tech" ? styles.on : ""}
          onClick={() => choose("tech")}
        >
          <FormattedMessage
            id="tRSmnH"
            description="Switch that lists every owned tech with the players who own it."
            defaultMessage="By tech"
          />
        </button>
      </div>
      {view === "tech" ? (
        <TechsByTech order={ordered} />
      ) : (
        ordered.map((id) => (
          <FactionTechBlock key={id} factionId={id} isYou={id === factionId} />
        ))
      )}
    </div>
  );
}

export function FactionTechBlock({
  factionId,
  isYou,
}: {
  factionId: FactionId;
  isYou: boolean;
}) {
  const colors = useFactionColors(factionId);
  const factions = useFactions();
  const faction = useFaction(factionId);
  const factionTechs = useFactionTechs(factionId);
  const techs = useTechs();
  const viewOnly = useViewOnly();
  const dataUpdate = useDataUpdate();
  const { openModal } = use(ModalContext);
  const phone = usePhonePicker();
  const intl = useIntl();

  if (!faction) {
    return null;
  }

  const owned = Array.from(factionTechs)
    .map((id) => techs[id])
    .filter((tech): tech is Tech => !!tech);

  const counts: Record<string, number> = {};
  for (const tech of owned) {
    counts[tech.type] = (counts[tech.type] ?? 0) + 1;
  }

  const byName = (a: Tech, b: Tech) => a.name.localeCompare(b.name);
  const sections: Tech[][] = [
    ...COLOURS.map((type) =>
      owned.filter((tech) => tech.type === type && !tech.faction).sort(byName),
    ),
    owned
      .filter((tech) => tech.type === "UPGRADE" && !tech.faction)
      .sort(byName),
    owned.filter((tech) => !!tech.faction).sort(byName),
  ];
  const ordered = sections.flat();

  // Same list and event as the Techs tab always had.
  function researchable() {
    const techsObj: Partial<Record<TechId, Tech>> = {};
    Object.values(techs).forEach((tech) => {
      if (tech.faction) {
        if (factionId === "Nekro Virus" && !factions[tech.faction]) {
          return;
        } else if (factionId !== "Nekro Virus" && tech.faction !== factionId) {
          return;
        }
      }
      techsObj[tech.id] = tech;
    });
    if (factionId !== "Nekro Virus") {
      Object.values(techsObj).forEach((tech) => {
        if (tech.type === "UPGRADE" && tech.replaces) {
          delete techsObj[tech.replaces];
        }
      });
    }
    return filterToUnownedTechs(techsObj, faction as Faction);
  }

  function openResearch() {
    const remaining = researchable();
    openModal(
      <ModalContent
        title={
          <FormattedMessage
            id="3qIvsL"
            description="Label on a hover menu used to research tech."
            defaultMessage="Research Tech"
          />
        }
      >
        <AddTechList
          techs={remaining}
          addTech={(techId) =>
            dataUpdate(Events.AddTechEvent(factionId, techId))
          }
        />
      </ModalContent>,
    );
  }

  return (
    <section
      className={`${styles.Block} ${isYou ? styles.you : ""}`}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <header className={styles.BlockHead}>
        <FactionIcon factionId={factionId} size={28} />
        <div className={styles.BlockTitle}>
          <FactionLabel factionId={factionId} />
          {isYou ? (
            <span className={styles.YouMark}>
              <FormattedMessage
                id="zyqCgd"
                description="Marker for the player whose page is being viewed."
                defaultMessage="You"
              />
            </span>
          ) : null}
        </div>
        <div className={styles.Counts}>
          {COLOURS.map((type) => (
            <span key={type} className={counts[type] ? "" : styles.zero}>
              <TechIcon type={type} size={14} />
              {counts[type] ?? 0}
            </span>
          ))}
          <span className={counts.UPGRADE ? "" : styles.zero}>
            <TechIcon type="UPGRADE" size={14} />
            {counts.UPGRADE ?? 0}
          </span>
        </div>
      </header>
      {isYou && phone ? (
        // Every tech one tap away, grouped by colour, unmet prereqs dimmed.
        <PhoneTechPicker
          factionId={factionId}
          label={intl.formatMessage({
            id: "3qIvsL",
            description: "Label on a hover menu used to research tech.",
            defaultMessage: "Research Tech",
          })}
          techs={Object.values(researchable())}
          selectTech={(tech) =>
            dataUpdate(Events.AddTechEvent(factionId, tech.id))
          }
        />
      ) : isYou ? (
        <div className={styles.BlockAction}>
          <button onClick={openResearch} disabled={viewOnly}>
            <FormattedMessage
              id="3qIvsL"
              description="Label on a hover menu used to research tech."
              defaultMessage="Research Tech"
            />
          </button>
        </div>
      ) : null}
      <div className={styles.TechGrid}>
        {ordered.map((tech) => (
          <div
            key={tech.id}
            className={styles.TechCell}
            style={{ "--edge": getTechColor(tech) } as CSSProperties}
          >
            <TechRow
              techId={tech.id}
              opts={{ hideSymbols: true, hideIcon: true, plainName: true }}
              removeTech={
                isYou
                  ? (techId) =>
                      dataUpdate(Events.RemoveTechEvent(factionId, techId))
                  : undefined
              }
            />
          </div>
        ))}
      </div>
    </section>
  );
}

const TECH_GROUPS = ["BLUE", "GREEN", "YELLOW", "RED", "UPGRADE"] as const;

// Every tech anyone owns, grouped by colour, with an emblem per player lit for
// the owners. Handy for Nekro, and for "who has Gravity Drive?".
function TechsByTech({ order }: { order: FactionId[] }) {
  const factions = useFactions();
  const techs = useTechs();

  const owners: Partial<Record<TechId, FactionId[]>> = {};
  for (const id of order) {
    for (const [techId, tech] of objectEntries(factions[id]?.techs ?? {})) {
      if (tech.state === "purged") {
        continue;
      }
      (owners[techId] ??= []).push(id);
    }
  }
  const owned = objectEntries(owners)
    .map(([techId]) => techs[techId])
    .filter((tech): tech is Tech => !!tech)
    .sort((a, b) => a.name.localeCompare(b.name));

  const groups: { key: string; title: React.ReactNode; list: Tech[] }[] = [
    ...TECH_GROUPS.map((type) => ({
      key: type,
      title: <TechGroupTitle type={type} />,
      list: owned.filter((tech) => tech.type === type && !tech.faction),
    })),
    {
      key: "FACTION",
      title: (
        <FormattedMessage
          id="guDxd4"
          description="Heading for technologies that belong to a specific faction."
          defaultMessage="Faction Techs"
        />
      ),
      list: owned.filter((tech) => !!tech.faction),
    },
  ];

  return (
    <div className={styles.Stack}>
      <div className={styles.Legend}>
        {order.map((id) => (
          <FactionLabel key={id} factionId={id} iconSize={20} />
        ))}
      </div>
      {groups
        .filter((group) => group.list.length > 0)
        .map((group) => (
          <div
            key={group.key}
            className={styles.Stack}
            style={{ gap: "0.375rem" }}
          >
            <h3 className={styles.GroupTitle}>{group.title}</h3>
            <div className={styles.DetailList}>
              {group.list.map((tech) => (
                <div
                  key={tech.id}
                  className={styles.TechOwnerRow}
                  style={{ "--edge": getTechColor(tech) } as CSSProperties}
                >
                  <div className={styles.TechOwnerName}>
                    <TechRow
                      techId={tech.id}
                      opts={{
                        hideSymbols: true,
                        hideIcon: true,
                        plainName: true,
                      }}
                    />
                  </div>
                  <div className={styles.EmblemRow}>
                    {order.map((id) => (
                      <Emblem
                        key={id}
                        factionId={id}
                        lit={(owners[tech.id] ?? []).includes(id)}
                        size={22}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}

function TechGroupTitle({ type }: { type: (typeof TECH_GROUPS)[number] }) {
  const intl = useIntl();
  switch (type) {
    case "BLUE":
      return (
        <>
          {intl.formatMessage({
            id: "fftyBH",
            description: "Heading for blue (propulsion) technologies.",
            defaultMessage: "Propulsion",
          })}
        </>
      );
    case "GREEN":
      return (
        <>
          {intl.formatMessage({
            id: "SBMJ7p",
            description: "Heading for green (biotic) technologies.",
            defaultMessage: "Biotic",
          })}
        </>
      );
    case "YELLOW":
      return (
        <>
          {intl.formatMessage({
            id: "hxMKZ3",
            description: "Heading for yellow (cybernetic) technologies.",
            defaultMessage: "Cybernetic",
          })}
        </>
      );
    case "RED":
      return (
        <>
          {intl.formatMessage({
            id: "bB51ok",
            description: "Heading for red (warfare) technologies.",
            defaultMessage: "Warfare",
          })}
        </>
      );
    case "UPGRADE":
      return (
        <>
          {intl.formatMessage({
            id: "KqLMjk",
            description: "Heading for unit upgrade technologies.",
            defaultMessage: "Unit Upgrades",
          })}
        </>
      );
  }
}
