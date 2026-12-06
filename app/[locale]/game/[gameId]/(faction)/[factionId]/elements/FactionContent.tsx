import { ReactNode, useState } from "react";
import { FormattedMessage } from "react-intl";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import TechSkipIcon from "../../../../../../../src/components/TechSkipIcon/TechSkipIcon";
import ObjectivesMenuSVG from "../../../../../../../src/icons/ui/ObjectivesMenu";
import { useSelectedAction } from "../../../../../../../src/context/actionLogDataHooks";
import { useOptions } from "../../../../../../../src/context/dataHooks";
import { useActiveFactionId } from "../../../../../../../src/context/gameDataHooks";
import { usePhase } from "../../../../../../../src/context/stateDataHooks";
import PhaseAdvanceSection from "../../factions-section";
import styles from "./FactionContent.module.scss";
import ObjectivesTab from "./ObjectivesTab";
import PlayersTab from "./PlayersTab";
import { getRememberedTab, setRememberedTab } from "./tabState";
import PhaseSection from "./PhaseSection";
import PlanetTab from "./PlanetTab";
import TechsTab from "./TechsTab";

// Actions that give the other factions a secondary to resolve.
const STRATEGIC_ACTIONS = new Set([
  "Leadership",
  "Diplomacy",
  "Politics",
  "Construction",
  "Trade",
  "Warfare",
  "Technology",
  "Imperial",
  "Lux",
  "Noctis",
  "Aeterna",
  "Amicus",
  "Calamitas",
  "Civitas",
  "Magus",
  "Tyrannus",
]);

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
  const phase = usePhase();
  const activeFactionId = useActiveFactionId();
  const selectedAction = useSelectedAction();
  const options = useOptions();

  // Turn is the default; after that the user's choice sticks.
  const [tabShown, setTabState] = useState<string>(
    () => getRememberedTab() ?? "turn",
  );
  function setTabShown(tab: string) {
    setRememberedTab(tab);
    setTabState(tab);
  }

  // The planet list stays out of the way when there are turn controls to use.
  const turnIsEmpty =
    phase === "EDICT" ||
    phase === "END" ||
    phase === "UNKNOWN" ||
    (phase === "ACTION" &&
      activeFactionId !== factionId &&
      !STRATEGIC_ACTIONS.has(selectedAction ?? ""));

  return (
    <div className={styles.Content}>
      <nav className={styles.Nav}>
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
            id="NcQEV0"
            description="Label for a list of the players in the game."
            defaultMessage="Players"
          />
        </NavItem>
      </nav>
      {/* Hidden rather than unmounted: its hooks keep running. */}
      <div
        className={styles.Panel}
        style={{ display: tabShown === "turn" ? "flex" : "none" }}
      >
        <PhaseSection factionId={factionId} />
        <PhaseAdvanceSection />
        {options.hide?.includes("PLANETS") ? null : (
          <div className={styles.Lists}>
            <PlanetTab factionId={factionId} defaultOpen={turnIsEmpty} />
          </div>
        )}
      </div>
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
    </div>
  );
}
