import { ReactNode, useState } from "react";
import { FormattedMessage } from "react-intl";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import TechSkipIcon from "../../../../../../../src/components/TechSkipIcon/TechSkipIcon";
import ObjectivesMenuSVG from "../../../../../../../src/icons/ui/ObjectivesMenu";
import PlanetMenuSVG from "../../../../../../../src/icons/ui/PlanetMenu";
import { TabBody } from "../../../../../../../src/Tab";
import styles from "./FactionContent.module.scss";
import ObjectiveTab from "./ObjectiveTab";
import PhaseSection from "./PhaseSection";
import PlanetTab from "./PlanetTab";
import TechTab from "./TechTab";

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

export default function FactionContent({
  factionId,
}: {
  factionId: FactionId;
}) {
  // "" is the turn view: just the phase controls.
  const [tabShown, setTabShown] = useState<string>("");

  function toggleTabShown(tab: string) {
    if (tabShown === tab) {
      setTabShown("");
    } else {
      setTabShown(tab);
    }
  }

  return (
    <div className={styles.Content}>
      {/* Hidden rather than unmounted: its hooks keep running. */}
      <div style={{ display: tabShown === "" ? "block" : "none" }}>
        <PhaseSection factionId={factionId} />
      </div>
      <nav className={styles.Nav}>
        <NavItem
          id=""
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
            select={toggleTabShown}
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
            select={toggleTabShown}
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
            select={toggleTabShown}
            icon={<ObjectivesMenuSVG />}
          >
            <FormattedMessage
              id="5Bl4Ek"
              description="Cards that define how to score victory points."
              defaultMessage="Objectives"
            />
          </NavItem>
        </Conditional>
      </nav>
      <div className={styles.Lists}>
        <Conditional appSection="PLANETS">
          <TabBody id="planets" selectedId={tabShown}>
            <PlanetTab factionId={factionId} />
          </TabBody>
        </Conditional>
        <Conditional appSection="TECHS">
          <TabBody id="techs" selectedId={tabShown}>
            <TechTab factionId={factionId} />
          </TabBody>
        </Conditional>
        <Conditional appSection="OBJECTIVES">
          <TabBody id="objectives" selectedId={tabShown}>
            <ObjectiveTab factionId={factionId} />
          </TabBody>
        </Conditional>
      </div>
    </div>
  );
}
