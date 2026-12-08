"use client";

import { CSSProperties } from "react";
import {
  useAttachments,
  useOptions,
  usePlanets,
  useRelics,
  useTechs,
  useViewOnly,
} from "../../context/dataHooks";
import { useFaction, useFactions } from "../../context/factionDataHooks";
import { applyAllPlanetAttachments } from "../../util/planets";
import {
  canResearchTech,
  getFactionPreReqs,
  getTechTypeColor,
  sortTechsByName,
  sortTechsByPreReqAndExpansion,
} from "../../util/techs";
import { PickerItem, PickerSheet } from "../PickerSheet/PickerSheet";
import TechIcon from "../TechIcon/TechIcon";
import TechPrereqDots from "../TechSelectHoverMenu/TechPrereqDots";
import UnitIcon from "../Units/Icons";
import styles from "./PhoneTechPicker.module.scss";

const TYPE_ORDER: TechType[] = ["GREEN", "BLUE", "YELLOW", "RED", "UPGRADE"];

// The phone's version of the research menu: a button that opens the bottom
// sheet with every tech, grouped and coloured by type, with search.
export default function PhoneTechPicker({
  factionId,
  ignorePrereqs = false,
  label,
  techs,
  selectTech,
  compact,
  triggerClassName,
}: {
  // A small trigger, for a header.
  compact?: boolean;
  triggerClassName?: string;
  factionId: FactionId;
  ignorePrereqs?: boolean;
  label: string;
  techs: Tech[];
  selectTech: (tech: Tech) => void;
}) {
  const attachments = useAttachments();
  const factions = useFactions();
  const faction = useFaction(factionId);
  const options = useOptions();
  const planets = usePlanets();
  const relics = useRelics();
  const allTechs = useTechs();
  const viewOnly = useViewOnly();

  if (techs.length === 0) {
    return null;
  }

  const prereqs = getFactionPreReqs(
    factions[factionId],
    allTechs,
    options,
    applyAllPlanetAttachments(Object.values(planets), attachments),
    relics,
  );

  const sorted = [...techs];
  sortTechsByPreReqAndExpansion(sorted);
  const groups = [...TYPE_ORDER, "OTHER" as TechType]
    .map((type) => {
      const group = sorted.filter((tech) => tech.type === type);
      if (type === "UPGRADE") {
        sortTechsByName(group);
      }
      return { type, techs: group };
    })
    .filter((group) => group.techs.length > 0);

  // Grouped by colour, searchable; techs whose prerequisites aren't met
  // are dimmed but still pickable.
  const byId = new Map(sorted.map((tech) => [tech.id, tech]));
  const items: PickerItem<TechId>[] = groups.flatMap((group) =>
    group.techs.map((tech) => {
      const isTechOwned = Object.values(factions).some(
        (other) => other.techs[tech.id],
      );
      const canResearch =
        ignorePrereqs ||
        canResearchTech(tech, options, prereqs, faction, isTechOwned, allTechs);
      const style = {
        "--tc": getTechTypeColor(tech.type),
        opacity: canResearch ? 1 : 0.45,
      } as CSSProperties;
      return {
        id: tech.id,
        searchText: tech.name,
        icon: (
          <span className={styles.ItemIcon} style={style}>
            <TechIcon type={tech.type} size="1.25em" color="var(--tc)" />
          </span>
        ),
        label: (
          <span className={styles.ItemName} style={style}>
            <span className={styles.ItemText}>{tech.name}</span>
            {tech.type === "UPGRADE" ? (
              <UnitIcon type={tech.unitType} size={18} />
            ) : null}
            <TechPrereqDots prereqs={tech.prereqs} />
          </span>
        ),
      };
    }),
  );

  return (
    <PickerSheet
      label={label}
      items={items}
      disabled={viewOnly}
      compact={compact}
      triggerClassName={triggerClassName}
      onSelect={(id) => {
        const tech = byId.get(id);
        if (tech) {
          selectTech(tech);
        }
      }}
    />
  );
}
