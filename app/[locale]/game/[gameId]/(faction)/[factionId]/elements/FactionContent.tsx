import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import TechSkipIcon from "../../../../../../../src/components/TechSkipIcon/TechSkipIcon";
import PlanetMenuSVG from "../../../../../../../src/icons/ui/PlanetMenu";
import ObjectivesMenuSVG from "../../../../../../../src/icons/ui/ObjectivesMenu";
import { useOptions } from "../../../../../../../src/context/dataHooks";
import { useFactionColors } from "../../../../../../../src/context/factionDataHooks";
import styles from "./FactionContent.module.scss";
import ObjectivesTab from "./ObjectivesTab";
import PlayersTab from "./PlayersTab";
import { getRememberedTab, setRememberedTab } from "./tabState";
import PhaseSection from "./PhaseSection";
import PlanetsTab from "./PlanetsTab";
import TechsTab from "./TechsTab";
import StatusStrip, { useStripState, visibleStrip } from "./StatusStrip";
import { useWakeLock } from "../../../../../../../src/util/useWakeLock";
import PhaseLine from "../../../../../../../src/components/PhaseLine/PhaseLine";
import strip from "./Strip.module.scss";
import { useGameClock } from "../../../../../../../src/components/GameTimer/GameTimer";
import { usePhase } from "../../../../../../../src/context/stateDataHooks";
import { useSelectedAction } from "../../../../../../../src/context/actionLogDataHooks";
import { NextPlayerButtons } from "../../../main/phase/action/ActionPhase";

function NavItem({
  id,
  selectedId,
  select,
  icon,
  children,
}: {
  id: string;
  selectedId: string;
  select: (id: string) => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  const selected = selectedId === id;
  return (
    <button
      className={`${styles.NavItem} ${selected ? styles.selected : ""}`}
      aria-pressed={selected}
      onClick={() => select(id)}
    >
      <span className={styles.NavIcon}>{icon}</span>
      <span>{children}</span>
    </button>
  );
}

function PlayersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5.5 20c0-3.6 2.9-6 6.5-6s6.500 2.400 6.500 6z" />
      <circle cx="4.800" cy="9.500" r="2.300" opacity=".7" />
      <circle cx="19.200" cy="9.500" r="2.300" opacity=".7" />
    </svg>
  );
}

export default function FactionContent({
  factionId,
}: {
  factionId: FactionId;
}) {
  const options = useOptions();
  const stripState = useStripState(factionId);
  const factionColors = useFactionColors(factionId);
  const phase = usePhase();
  const selectedAction = useSelectedAction();
  // Phones sit on the table between turns; don't let them lock.
  useWakeLock();
  // Keep this device's clocks running, not just jumping on the TV's saves.
  useGameClock();

  // The status strip pins to the top of the phone tab bar. Measure the bar so
  // the two meet exactly, whatever the safe area or font size.
  const navRef = useRef<HTMLElement>(null);
  const [navHeight, setNavHeight] = useState<number>();
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) {
      return;
    }
    const observer = new ResizeObserver(() =>
      setNavHeight(nav.getBoundingClientRect().height),
    );
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  // Turn is the default; after that the user's choice sticks.
  const [chosenTab, setTabState] = useState<string>(
    () => getRememberedTab() ?? "turn",
  );
  // The Planets tab goes away when the game does not track planets.
  const tabShown =
    chosenTab === "planets" && options.hide?.includes("PLANETS")
      ? "turn"
      : chosenTab;
  function setTabShown(tab: string) {
    setRememberedTab(tab);
    setTabState(tab);
  }

  // On your own turn the Turn tab's strip is empty: End Turn takes its place,
  // so it is always in reach however long the page is.
  const dockTurnActions =
    tabShown === "turn" &&
    stripState?.kind === "turn" &&
    phase === "ACTION" &&
    !!selectedAction;

  return (
    <div
      className={`${styles.Content} ${
        visibleStrip(stripState, tabShown === "turn") || dockTurnActions
          ? styles.HasStrip
          : ""
      }`}
      style={
        navHeight ? ({ "--nav-h": `${navHeight}px` } as CSSProperties) : {}
      }
    >
      {/* Phones: round, phase and game clock in a full-width bar on top. */}
      <div className={strip.TopBar}>
        <PhaseLine docked />
      </div>
      <nav className={styles.Nav} ref={navRef}>
        <NavItem
          id="turn"
          selectedId={tabShown}
          select={setTabShown}
          icon={<FactionIcon factionId={factionId} size={22} />}
        >
          <FormattedMessage
            id="Hp1kqe"
            description="A single player's turn."
            defaultMessage="Turn"
          />
        </NavItem>
        <Conditional appSection="PLANETS">
          <NavItem
            id="planets"
            selectedId={tabShown}
            select={setTabShown}
            icon={<PlanetMenuSVG />}
          >
            <FormattedMessage
              id="1fNqTf"
              description="Planets."
              defaultMessage="Planets"
            />
          </NavItem>
        </Conditional>
        <Conditional appSection="TECHS">
          <NavItem
            id="techs"
            selectedId={tabShown}
            select={setTabShown}
            icon={<TechSkipIcon size={22} outline />}
          >
            <FormattedMessage
              id="ys7uwX"
              description="Shortened version of technologies."
              defaultMessage="Techs"
            />
          </NavItem>
        </Conditional>
        <Conditional appSection="OBJECTIVES">
          <NavItem
            id="objectives"
            selectedId={tabShown}
            select={setTabShown}
            icon={<ObjectivesMenuSVG />}
          >
            <FormattedMessage
              id="5Bl4Ek"
              description="Cards that define how to score victory points."
              defaultMessage="Objectives"
            />
          </NavItem>
        </Conditional>
        <NavItem
          id="players"
          selectedId={tabShown}
          select={setTabShown}
          icon={<PlayersIcon />}
        >
          <FormattedMessage
            id="d3OfLj"
            description="Label for the tab that shows each faction in the game."
            defaultMessage="Factions"
          />
        </NavItem>
      </nav>
      {/* Hidden rather than unmounted: its hooks keep running. */}
      <div
        className={styles.Panel}
        style={{ display: tabShown === "turn" ? "flex" : "none" }}
      >
        <PhaseSection factionId={factionId} />
      </div>
      {tabShown === "planets" && !options.hide?.includes("PLANETS") ? (
        <div className={styles.Panel}>
          <PlanetsTab factionId={factionId} />
        </div>
      ) : null}
      {tabShown === "techs" ? (
        <div className={styles.Panel}>
          <TechsTab factionId={factionId} />
        </div>
      ) : null}
      {tabShown === "objectives" ? (
        <div className={styles.Panel}>
          <ObjectivesTab factionId={factionId} />
        </div>
      ) : null}
      {tabShown === "players" ? (
        <div className={styles.Panel}>
          <PlayersTab factionId={factionId} />
        </div>
      ) : null}
      <div
        className={strip.Dock}
        style={{ "--dock-fc": factionColors.color } as CSSProperties}
      >
        <StatusStrip
          factionId={factionId}
          state={stripState}
          goToTurn={() => setTabShown("turn")}
          onTurnTab={tabShown === "turn"}
        />
        {dockTurnActions ? (
          <div className={strip.DockActions}>
            <NextPlayerButtons activeFactionId={factionId} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
