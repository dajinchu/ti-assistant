import { CSSProperties, use } from "react";
import { FormattedMessage } from "react-intl";
import { AddTechList } from "../../../../../../../src/AddTechList";
import { ModalContent } from "../../../../../../../src/components/Modal/Modal";
import { ModalContext } from "../../../../../../../src/context/contexts";
import {
  useGameId,
  useTechs,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useFactions,
  useFactionTechs,
} from "../../../../../../../src/context/factionDataHooks";
import { TechRow } from "../../../../../../../src/TechRow";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { filterToUnownedTechs } from "../../../../../../../src/util/techs";
import styles from "./Lists.module.scss";
import { getTechColor } from "../../../../../../../src/util/techs";
import TechIcon from "../../../../../../../src/components/TechIcon/TechIcon";

export default function TechTab({ factionId }: { factionId: FactionId }) {
  const factions = useFactions();
  const factionTechs = useFactionTechs(factionId);
  const gameId = useGameId();
  const techs = useTechs();
  const viewOnly = useViewOnly();
  const dataUpdate = useDataUpdate();
  const { openModal } = use(ModalContext);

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

  const faction = factions[factionId];
  if (!faction) {
    return null;
  }
  const remainingTechs = filterToUnownedTechs(techsObj, faction);

  // Group what the faction owns by colour, unit upgrades last.
  const groups: { type: TechType; techs: TechId[] }[] = [];
  for (const type of [
    "BLUE",
    "GREEN",
    "YELLOW",
    "RED",
    "UPGRADE",
    "OTHER",
  ] as const) {
    const ofType = Array.from(factionTechs).filter(
      (techId) => techs[techId]?.type === type,
    );
    if (ofType.length > 0) {
      groups.push({ type, techs: ofType });
    }
  }

  return (
    <div className={styles.Section}>
      <div className={styles.SectionHead}>
        <h3 className={styles.SectionTitle}>
          <FormattedMessage
            id="ys7uwX"
            description="Shortened version of technologies."
            defaultMessage="Techs"
          />
        </h3>
        <div className={styles.Totals}>{factionTechs.size}</div>
        <button
          className={styles.HeadAction}
          onClick={() =>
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
                  techs={remainingTechs}
                  addTech={(techId) =>
                    dataUpdate(Events.AddTechEvent(factionId, techId))
                  }
                />
              </ModalContent>,
            )
          }
          disabled={viewOnly}
        >
          <FormattedMessage
            id="3qIvsL"
            description="Label on a hover menu used to research tech."
            defaultMessage="Research Tech"
          />
        </button>
      </div>
      {groups.map((group) => (
        <div key={group.type} className={styles.Cards}>
          {group.type !== "UPGRADE" && group.type !== "OTHER" ? (
            <div className={styles.GroupLabel}>
              <TechIcon type={group.type} size={16} />
            </div>
          ) : null}
          {group.techs.map((techId) => {
            const tech = techs[techId];
            return (
              <div
                key={techId}
                className={styles.Card}
                style={
                  {
                    "--edge": tech ? getTechColor(tech) : undefined,
                  } as CSSProperties
                }
              >
                <TechRow
                  techId={techId}
                  removeTech={(techId) =>
                    dataUpdate(Events.RemoveTechEvent(factionId, techId))
                  }
                />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
