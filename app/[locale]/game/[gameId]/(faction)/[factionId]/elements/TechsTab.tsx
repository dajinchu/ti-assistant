import { CSSProperties, use } from "react";
import { FormattedMessage } from "react-intl";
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
  useFactionDisplayNameObject,
  useFactions,
  useFactionTechs,
} from "../../../../../../../src/context/factionDataHooks";
import { useCompleteOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import { TechRow } from "../../../../../../../src/TechRow";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import {
  filterToUnownedTechs,
  getTechColor,
} from "../../../../../../../src/util/techs";
import styles from "./Tabs.module.scss";

const COLOURS = ["BLUE", "GREEN", "YELLOW", "RED"] as const;

// Everyone's techs, one block per faction. The viewed faction goes first and
// keeps its research and remove controls.
export default function TechsTab({ factionId }: { factionId: FactionId }) {
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const ordered = [factionId, ...order.filter((id) => id !== factionId)];

  return (
    <div className={styles.Stack}>
      {ordered.map((id) => (
        <FactionTechBlock key={id} factionId={id} isYou={id === factionId} />
      ))}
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
  const names = useFactionDisplayNameObject(factionId);
  const factions = useFactions();
  const faction = useFaction(factionId);
  const factionTechs = useFactionTechs(factionId);
  const techs = useTechs();
  const viewOnly = useViewOnly();
  const dataUpdate = useDataUpdate();
  const { openModal } = use(ModalContext);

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
    owned.filter((tech) => tech.type === "UPGRADE" && !tech.faction).sort(byName),
    owned.filter((tech) => !!tech.faction).sort(byName),
  ];
  const ordered = sections.flat();

  function openResearch() {
    // Same list and event as the Techs tab always had.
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
    const remaining = filterToUnownedTechs(techsObj, faction as Faction);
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
          {names.playerName ? `${names.playerName} · ` : ""}
          <span className={styles.FactionWord}>{names.name}</span>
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
      {isYou ? (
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
              opts={{ hideSymbols: true, hideIcon: true }}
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
