import React, { use } from "react";
import { FormattedMessage } from "react-intl";
import Conditional from "./components/Conditional/Conditional";
import FactionComponents from "./components/FactionComponents/FactionComponents";
import PlanetSummary from "./components/PlanetSummary/PlanetSummary";
import TechSummary, {
  TFTechSummary,
} from "./components/TechSummary/TechSummary";
import { SettingsContext } from "./context/contexts";
import {
  useAttachments,
  useLeader,
  useOptions,
  usePlanets,
  useTechs,
  useViewOnly,
} from "./context/dataHooks";
import { useFaction, useFactionTechs, useNumFactions } from "./context/factionDataHooks";
import {
  useManualFactionVPs,
  useScoredFactionVPs,
} from "./context/gameDataHooks";
import {
  useObjectiveRevealOrder,
  useObjectives,
} from "./context/objectiveDataHooks";
import { usePhase } from "./context/stateDataHooks";
import styles from "./FactionSummary.module.scss";
import CommandTokensSVG from "./icons/ui/CommandTokens";
import { StaticFactionTimer } from "./Timer";
import { useDataUpdate } from "./util/api/dataUpdate";
import { Events } from "./util/api/events";
import {
  applyAllPlanetAttachments,
  filterToClaimedPlanets,
} from "./util/planets";
import { SummarySection } from "./util/settings";
import { objectEntries, rem } from "./util/util";

interface FactionSummaryProps {
  factionId: FactionId;
}

export function FactionSummary({ factionId }: FactionSummaryProps) {
  const { settings } = use(SettingsContext);

  return (
    <div className={styles.FactionSummary}>
      <FactionSummarySection
        factionId={factionId}
        section={settings["fs-left"]}
      />
      <FactionSummarySection
        factionId={factionId}
        section={settings["fs-center"]}
      />
      <FactionSummarySection
        factionId={factionId}
        section={settings["fs-right"]}
      />
      <Conditional appSection="COMMAND_COUNTERS">
        <FactionCCSummary factionId={factionId} />
      </Conditional>
    </div>
  );
}

function FactionSummarySection({
  factionId,
  section,
}: {
  factionId: FactionId;
  section: SummarySection;
}) {
  switch (section) {
    case "NONE":
      return null;
    case "OBJECTIVES":
      return <FactionObjectiveSummary factionId={factionId} />;
    case "TECHS":
      return <FactionTechSummary factionId={factionId} />;
    case "PLANETS":
      return <FactionPlanetSummary factionId={factionId} />;
    case "TIMER":
      return (
        <StaticFactionTimer factionId={factionId} active={false} width={84} />
      );
  }
}

function ObjectiveDots({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const objectives = useObjectives();
  const options = useOptions();
  const revealOrder = useObjectiveRevealOrder();
  const viewOnly = useViewOnly();

  if (options.hide?.includes("OBJECTIVES")) {
    return null;
  }

  const stageIs = Object.values(objectives).filter(
    (obj) => obj.type === "STAGE ONE" && obj.selected,
  );
  stageIs.sort((a, b) => {
    const aRevealOrder = revealOrder[a.id];
    const bRevealOrder = revealOrder[b.id];
    if (!aRevealOrder && !bRevealOrder) {
      if (a.name > b.name) {
        return 1;
      }
      return -1;
    }
    if (!aRevealOrder) {
      return -1;
    }
    if (!bRevealOrder) {
      return 1;
    }
    if (aRevealOrder > bRevealOrder) {
      return 1;
    }
    return -1;
  });

  const stageIIs = Object.values(objectives).filter(
    (obj) => obj.type === "STAGE TWO" && obj.selected,
  );
  stageIIs.sort((a, b) => {
    const aRevealOrder = revealOrder[a.id];
    const bRevealOrder = revealOrder[b.id];
    if (!aRevealOrder && !bRevealOrder) {
      if (a.name > b.name) {
        return 1;
      }
      return -1;
    }
    if (!aRevealOrder) {
      return -1;
    }
    if (!bRevealOrder) {
      return 1;
    }
    if (aRevealOrder > bRevealOrder) {
      return 1;
    }
    return -1;
  });

  const secrets = Object.values(objectives).filter(
    (obj) => obj.type === "SECRET" && (obj.scorers ?? []).includes(factionId),
  );

  const others = Object.values(objectives).filter(
    (obj) => obj.type === "OTHER" && (obj.scorers ?? []).includes(factionId),
  );

  return (
    <div className="flexColumn" style={{ width: "100%", gap: rem(4) }}>
      <div
        className="flexRow"
        style={{
          gap: rem(2),
          width: "100%",
          justifyContent: "space-between",
        }}
      >
        <div className="flexRow" style={{ gap: rem(2), height: rem(4) }}>
          {stageIs.map((obj) => {
            const scored = obj.scorers?.includes(factionId);
            return (
              <div
                key={obj.id}
                title={obj.name}
                style={{
                  width: rem(4),
                  height: rem(4),
                  border: "1px solid orange",
                  borderRadius: "100%",
                  backgroundColor: scored ? "orange" : undefined,
                  cursor: viewOnly ? undefined : "pointer",
                }}
                onClick={
                  viewOnly
                    ? undefined
                    : () => {
                        if (scored) {
                          dataUpdate(
                            Events.UnscoreObjectiveEvent(factionId, obj.id),
                          );
                        } else {
                          dataUpdate(
                            Events.ScoreObjectiveEvent(factionId, obj.id),
                          );
                        }
                      }
                }
              ></div>
            );
          })}
        </div>
        <div className="flexRow" style={{ gap: rem(2), height: rem(4) }}>
          {stageIIs.map((obj) => {
            const scored = obj.scorers?.includes(factionId);
            return (
              <div
                key={obj.id}
                title={obj.name}
                style={{
                  width: rem(4),
                  height: rem(4),
                  border: "1px solid royalblue",
                  borderRadius: "100%",
                  backgroundColor: scored ? "royalblue" : undefined,
                  cursor: viewOnly ? undefined : "pointer",
                }}
                onClick={
                  viewOnly
                    ? undefined
                    : () => {
                        if (scored) {
                          dataUpdate(
                            Events.UnscoreObjectiveEvent(factionId, obj.id),
                          );
                        } else {
                          dataUpdate(
                            Events.ScoreObjectiveEvent(factionId, obj.id),
                          );
                        }
                      }
                }
              ></div>
            );
          })}
        </div>
      </div>
      <div
        className="flexRow"
        style={{
          gap: rem(2),
          width: "100%",
          justifyContent: "space-between",
        }}
      >
        <div className="flexRow" style={{ gap: rem(2) }}>
          {secrets.map((obj) => {
            return (
              <div
                key={obj.id}
                title={obj.name}
                style={{
                  width: rem(4),
                  height: rem(4),
                  border: "1px solid red",
                  borderRadius: "100%",
                  backgroundColor: "red",
                }}
              ></div>
            );
          })}
        </div>

        <div className="flexRow" style={{ gap: rem(2) }}>
          {others.map((obj) => {
            if (obj.id === "Support for the Throne") {
              return (
                <React.Fragment key={obj.id}>
                  {objectEntries(obj.keyedScorers ?? {}).map(
                    ([faction, scorers]) => {
                      if (!scorers.includes(factionId)) {
                        return null;
                      }
                      return (
                        <div
                          key={`${obj.id} - ${faction}`}
                          title={`${obj.name} - ${faction}`}
                          style={{
                            width: rem(4),
                            height: rem(4),
                            border: `1px solid var(--foreground-color)`,
                            borderRadius: "100%",
                            backgroundColor: "var(--foreground-color)",
                          }}
                        ></div>
                      );
                    },
                  )}
                </React.Fragment>
              );
            }

            const scorers = obj.scorers ?? [];
            const color =
              obj.id === "Mutiny" && obj.points === -1
                ? "var(--passed-text)"
                : "var(--foreground-color)";
            const title =
              obj.id === "Mutiny"
                ? `${obj.name} - ${obj.points === 1 ? "For" : "Against"}`
                : obj.name;
            return (
              <React.Fragment key={obj.id}>
                {scorers.map((scorer, index) => {
                  if (scorer !== factionId) {
                    return null;
                  }
                  return (
                    <div
                      key={`${obj.id} - ${index}`}
                      title={title}
                      style={{
                        width: rem(4),
                        height: rem(4),
                        border: `1px solid ${color}`,
                        borderRadius: "100%",
                        backgroundColor: color,
                      }}
                    ></div>
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function FactionPlanetSummary({
  factionId,
  compact = false,
}: {
  factionId: FactionId;
  compact?: boolean;
}) {
  const attachments = useAttachments();
  const xxekirGrom = useLeader("Xxekir Grom");
  const options = useOptions();
  const planets = usePlanets();

  if (options.hide?.includes("PLANETS")) {
    return null;
  }

  const ownedPlanets = factionId
    ? filterToClaimedPlanets(planets, factionId)
    : [];
  const updatedPlanets = applyAllPlanetAttachments(ownedPlanets, attachments);

  const hasXxchaHero =
    factionId === "Xxcha Kingdom" && xxekirGrom?.state === "readied";

  return (
    <PlanetSummary
      factionId={factionId}
      planets={updatedPlanets}
      hasXxchaHero={hasXxchaHero}
      compact={compact}
    />
  );
}

function FactionObjectiveSummary({ factionId }: { factionId: FactionId }) {
  return (
    <div className={styles.VPGrid}>
      <FactionVPControl factionId={factionId} />
      <ObjectiveDots factionId={factionId} />
    </div>
  );
}

// The VP hexagon with the manual adjustment arrows.
export function FactionVPControl({ factionId }: { factionId: FactionId }) {
  const manualVPs = useManualFactionVPs(factionId);
  const scoredVPs = useScoredFactionVPs(factionId);
  const dataUpdate = useDataUpdate();
  const phase = usePhase();
  const viewOnly = useViewOnly();

  const VPs = manualVPs + scoredVPs;

  function manualVpAdjust(increase: boolean) {
    const value = increase ? 1 : -1;
    dataUpdate(Events.ManualVPUpdateEvent(factionId, value));
  }

  const editable = phase !== "END" && !viewOnly;

  return (
    <div className={styles.VPRow}>
      {VPs > 0 && editable ? (
        <div className="arrowDown" onClick={() => manualVpAdjust(false)}></div>
      ) : (
        <div style={{ width: rem(12) }}></div>
      )}
      <VPHexagon value={VPs} />
      {editable ? (
        <div className="arrowUp" onClick={() => manualVpAdjust(true)}></div>
      ) : (
        <div style={{ width: rem(12) }}></div>
      )}
    </div>
  );
}

// Victory points in a Cinzel numeral inside a hexagon.
export function VPHexagon({ value, size = 36 }: { value: number; size?: number }) {
  return (
    <svg
      className={styles.VPHexagon}
      width={rem(size)}
      height={rem(size)}
      viewBox="0 0 32 32"
      role="img"
      aria-label={`${value}`}
    >
      <polygon
        points="16,1.6 29.2,9.2 29.2,22.8 16,30.4 2.8,22.8 2.8,9.2"
        fill="none"
        stroke="var(--foreground-color)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <text
        x="16"
        y="17.2"
        textAnchor="middle"
        dominantBaseline="middle"
        fontWeight="700"
        fontSize={value >= 10 ? 14 : 17}
        className={styles.VPNumber}
      >
        {value}
      </text>
    </svg>
  );
}

function FactionTechSummary({
  factionId,
  compact = false,
}: {
  factionId: FactionId;
  compact?: boolean;
}) {
  const factionTechs = useFactionTechs(factionId);
  const numFactions = useNumFactions();
  const options = useOptions();
  const techs = useTechs();
  // The trees only fit when the rail is not crowded.
  const allowTrees = numFactions <= 6;

  if (options.hide?.includes("TECHS")) {
    return null;
  }

  if (options.expansions.includes("TWILIGHTS FALL")) {
    return (
      <TFTechSummary
        factionId={factionId}
        techs={techs}
        ownedTechs={factionTechs}
        compact={compact}
        allowTrees={allowTrees}
      />
    );
  }

  return (
    <TechSummary
      factionId={factionId}
      techs={techs}
      ownedTechs={factionTechs}
      compact={compact}
      allowTrees={allowTrees}
    />
  );
}

export function FactionCCSummary({ factionId }: { factionId: FactionId }) {
  const faction = useFaction(factionId);
  const dataUpdate = useDataUpdate();
  const phase = usePhase();
  const viewOnly = useViewOnly();
  if (!faction || faction.commandCounters == undefined) {
    return null;
  }

  const editable = phase !== "END" && !viewOnly;

  return (
    <div className="flexColumn" style={{ width: "1.5rem" }}>
      {faction.commandCounters < 16 && editable ? (
        <div
          className="arrowUp"
          onClick={() => {
            dataUpdate(Events.ManualCCUpdateEvent(factionId, 1));
          }}
        ></div>
      ) : (
        <div style={{ width: rem(12), height: rem(8), flexShrink: 0 }}></div>
      )}
      <div className="flexRow" style={{ width: "100%", height: "fit-content" }}>
        <CommandTokensSVG tokens={faction.commandCounters} />
      </div>
      {faction.commandCounters > 0 && editable ? (
        <div
          className="arrowDown"
          onClick={() => {
            dataUpdate(Events.ManualCCUpdateEvent(factionId, -1));
          }}
        ></div>
      ) : (
        <div style={{ width: rem(12), height: rem(8), flexShrink: 0 }}></div>
      )}
    </div>
  );
}

// The sections of a speaker-order row, in the order the user chose. The
// objectives section is the VP hexagon beside the row, so it is not part of
// this line.
export function FactionSummaryBody({ factionId }: { factionId: FactionId }) {
  const { settings } = use(SettingsContext);
  const sections = [
    settings["fs-left"],
    settings["fs-center"],
    settings["fs-right"],
  ].filter((section) => section !== "NONE" && section !== "OBJECTIVES");

  return (
    <div className={styles.RowBody}>
      {sections.map((section, index) => {
        switch (section) {
          case "TECHS":
            return (
              <FactionTechSummary key={index} factionId={factionId} compact />
            );
          case "PLANETS":
            return (
              <FactionPlanetSummary key={index} factionId={factionId} compact />
            );
          case "TIMER":
            return (
              <StaticFactionTimer
                key={index}
                factionId={factionId}
                active={false}
                style={{ fontSize: "1.0625rem" }}
              />
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

// Whether the user kept the objectives section in any slot.
export function useShowsObjectiveSummary() {
  const { settings } = use(SettingsContext);
  return (
    settings["fs-left"] === "OBJECTIVES" ||
    settings["fs-center"] === "OBJECTIVES" ||
    settings["fs-right"] === "OBJECTIVES"
  );
}

// The big VP hexagon for a speaker-order row. The manual +/- arrows and the
// objective dots appear on hover or keyboard focus.
export function FactionVPCompact({ factionId }: { factionId: FactionId }) {
  const manualVPs = useManualFactionVPs(factionId);
  const scoredVPs = useScoredFactionVPs(factionId);
  const dataUpdate = useDataUpdate();
  const phase = usePhase();
  const viewOnly = useViewOnly();

  const VPs = manualVPs + scoredVPs;
  const editable = phase !== "END" && !viewOnly;

  function manualVpAdjust(increase: boolean) {
    dataUpdate(Events.ManualVPUpdateEvent(factionId, increase ? 1 : -1));
  }

  function onKey(event: React.KeyboardEvent, increase: boolean) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      manualVpAdjust(increase);
    }
  }

  return (
    <div className={styles.VPCell} tabIndex={0}>
      <VPHexagon value={VPs} size={48} />
      <div className={styles.VPReveal}>
        {editable ? (
          <div
            className={`arrowUp ${styles.VPArrow} ${styles.up}`}
            role="button"
            tabIndex={0}
            onClick={() => manualVpAdjust(true)}
            onKeyDown={(event) => onKey(event, true)}
          ></div>
        ) : null}
        {editable && VPs > 0 ? (
          <div
            className={`arrowDown ${styles.VPArrow} ${styles.down}`}
            role="button"
            tabIndex={0}
            onClick={() => manualVpAdjust(false)}
            onKeyDown={(event) => onKey(event, false)}
          ></div>
        ) : null}
        <div className={styles.VPDots}>
          <ObjectiveDots factionId={factionId} />
        </div>
      </div>
    </div>
  );
}
