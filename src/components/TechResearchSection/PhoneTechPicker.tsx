"use client";

import { CSSProperties, useState } from "react";
import { FormattedMessage } from "react-intl";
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
import TechIcon from "../TechIcon/TechIcon";
import TechPrereqDots from "../TechSelectHoverMenu/TechPrereqDots";
import UnitIcon from "../Units/Icons";
import styles from "./PhoneTechPicker.module.scss";

const TYPE_ORDER: TechType[] = ["GREEN", "BLUE", "YELLOW", "RED", "UPGRADE"];

// The phone's version of the research menu: a clear button that opens a list
// of tech names, grouped and coloured by type, right in the page.
export default function PhoneTechPicker({
  factionId,
  ignorePrereqs = false,
  label,
  techs,
  selectTech,
}: {
  factionId: FactionId;
  ignorePrereqs?: boolean;
  label: string;
  techs: Tech[];
  selectTech: (tech: Tech) => void;
}) {
  const [open, setOpen] = useState(false);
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

  const prereqs = open
    ? getFactionPreReqs(
        factions[factionId],
        allTechs,
        options,
        applyAllPlanetAttachments(Object.values(planets), attachments),
        relics,
      )
    : undefined;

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

  return (
    <div className={styles.Picker}>
      <button
        type="button"
        className={`${styles.Trigger} ${open ? styles.open : ""}`}
        aria-expanded={open}
        disabled={viewOnly}
        onClick={() => setOpen(!open)}
      >
        {label}
        <span className={styles.Chevron} aria-hidden>
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open && prereqs ? (
        <div className={styles.List}>
          {groups.map((group) => (
            <div key={group.type} className={styles.Group}>
              {group.techs.map((tech) => {
                const isTechOwned = Object.values(factions).some(
                  (other) => other.techs[tech.id],
                );
                const canResearch =
                  ignorePrereqs ||
                  canResearchTech(
                    tech,
                    options,
                    prereqs,
                    faction,
                    isTechOwned,
                    allTechs,
                  );
                return (
                  <button
                    key={tech.id}
                    className={`${styles.Item} ${canResearch ? "" : styles.faded}`}
                    style={
                      {
                        "--tc": getTechTypeColor(tech.type),
                      } as CSSProperties
                    }
                    disabled={viewOnly}
                    onClick={() => {
                      setOpen(false);
                      selectTech(tech);
                    }}
                  >
                    <TechIcon type={tech.type} size="1.5em" color="var(--tc)" />
                    <span className={styles.Name}>{tech.name}</span>
                    {tech.type === "UPGRADE" ? (
                      <UnitIcon type={tech.unitType} size={18} />
                    ) : null}
                    <TechPrereqDots prereqs={tech.prereqs} />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
