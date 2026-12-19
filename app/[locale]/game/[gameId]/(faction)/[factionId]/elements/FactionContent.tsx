import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
// @ts-ignore -- @types/react-dom is not installed.
import { createPortal } from "react-dom";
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
import {
  StripState,
  stripLeadsToTurn,
  useAlertColor,
  useStripState,
} from "./StatusStrip";
import { useWakeLock } from "../../../../../../../src/util/useWakeLock";
import GiveButton, { useCanGive } from "./GiveNotes";
import strip from "./Strip.module.scss";
import { useGameClock } from "../../../../../../../src/components/GameTimer/GameTimer";
import { usePhase } from "../../../../../../../src/context/stateDataHooks";
import { useSelectedAction } from "../../../../../../../src/context/actionLogDataHooks";
import { NextPlayerButtons } from "../../../main/phase/action/ActionPhase";
import BeamSVG from "../../../../../../../src/icons/BeamSVG";

function NavItem({
  id,
  selectedId,
  select,
  icon,
  lit,
  children,
}: {
  id: string;
  selectedId: string;
  select: (id: string) => void;
  icon: ReactNode;
  // A lit key: the game needs you on this tab. "alarm" blinks until the
  // call has been seen; "steady" stays lit after.
  lit?: "alarm" | "steady";
  children: ReactNode;
}) {
  const selected = selectedId === id;
  return (
    <button
      className={`${styles.NavItem} ${selected ? styles.selected : ""} ${
        lit ? `${styles.lit} ${styles[lit]}` : ""
      }`}
      aria-pressed={selected}
      onClick={() => select(id)}
    >
      <span className={styles.NavIcon}>{icon}</span>
      <span className={styles.NavLabel}>{children}</span>
    </button>
  );
}

// The table: Mecatol's hex in the middle, a seat for each player around it.
function PlayersIcon() {
  return (
    <BeamSVG viewBox="0 0 24 24" width={null} height={null} aria-hidden>
      <path d="M16.2 12 14.1 15.64H9.9L7.8 12 9.9 8.36H14.1Z" />
      <circle cx="12" cy="3" r="1.8" />
      <circle cx="19.8" cy="7.5" r="1.8" />
      <circle cx="19.8" cy="16.5" r="1.8" />
      <circle cx="12" cy="21" r="1.8" />
      <circle cx="4.2" cy="16.5" r="1.8" />
      <circle cx="4.2" cy="7.5" r="1.8" />
    </BeamSVG>
  );
}

// Identifies one call to act, so acknowledging it doesn't silence the next.
function alertKeyOf(state: StripState | undefined) {
  switch (state?.kind) {
    case "secondary":
      return `secondary:${state.action}`;
    case "combat":
      return `combat:${state.opponent}`;
    default:
      return state?.kind;
  }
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

  // The docked End Turn pins to the top of the phone tab bar. Measure the bar
  // so the two meet exactly, whatever the safe area or font size.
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

  // When the game needs you on another tab, the screen's edge and the Turn
  // key light up in the alert colour (a master-caution light, not a banner).
  const alertColor = useAlertColor(factionId, stripState);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Opening the Turn tab acknowledges the call: after that you may browse
  // other tabs without the alarm, and the Turn key just stays lit. A new
  // call (the turn ends and comes back, a secondary, a combat) alarms again.
  const alertKey =
    stripLeadsToTurn(stripState) && alertColor
      ? alertKeyOf(stripState)
      : undefined;
  const [acknowledged, setAcknowledged] = useState<string>();
  useEffect(() => {
    if (!alertKey) {
      setAcknowledged(undefined);
    } else if (tabShown === "turn") {
      setAcknowledged(alertKey);
    }
  }, [alertKey, tabShown]);
  const called = tabShown !== "turn" && !!alertKey;
  const alerting = called && acknowledged !== alertKey;

  // On your own turn End Turn docks above the tab bar, so it is always in
  // reach however long the page is.
  const yourActionTurn =
    tabShown === "turn" && stripState?.kind === "turn" && phase === "ACTION";
  const { canGiveSupport, canGiveAlliance } = useCanGive(factionId);
  const dockTurnActions =
    yourActionTurn && (!!selectedAction || canGiveSupport || canGiveAlliance);

  return (
    <div
      className={`${styles.Content} ${dockTurnActions ? styles.HasStrip : ""}`}
      style={
        {
          ...(navHeight ? { "--nav-h": `${navHeight}px` } : {}),
          ...(alertColor ? { "--alert": alertColor } : {}),
        } as CSSProperties
      }
    >
      {alerting && mounted
        ? // On the body: the page's fixed content is its own stacking
          // context, so the header would cover the light from inside it.
          createPortal(
            <div
              className={styles.Caution}
              data-alert={stripState?.kind}
              style={{ "--alert": alertColor } as CSSProperties}
              aria-hidden
            />,
            document.body,
          )
        : null}
      <nav className={styles.Nav} ref={navRef}>
        <NavItem
          id="turn"
          selectedId={tabShown}
          select={setTabShown}
          icon={<FactionIcon factionId={factionId} size="100%" />}
          lit={called ? (alerting ? "alarm" : "steady") : undefined}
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
            icon={<TechSkipIcon size={16} outline />}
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
        {dockTurnActions ? (
          <div className={strip.DockActions} data-part="dock-actions">
            <GiveButton factionId={factionId} />
            {selectedAction ? (
              <NextPlayerButtons activeFactionId={factionId} compact />
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
