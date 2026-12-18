"use client";

import React, { CSSProperties, ReactNode, useEffect, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import GainRelic from "../../../../../../../src/components/Actions/GainRelic";
import GainTFCard from "../../../../../../../src/components/Actions/GainSplicedCard";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import FrontierExploration from "../../../../../../../src/components/FrontierExploration/FrontierExploration";
import LabeledLine from "../../../../../../../src/components/LabeledLine/LabeledLine";
import { Selector } from "../../../../../../../src/components/Selector/Selector";
import TechResearchSection from "../../../../../../../src/components/TechResearchSection/TechResearchSection";
import {
  useActionCards,
  useActionLog,
  useComponents,
  useCurrentTurn,
  useLeaders,
  usePlanets,
  useRelics,
  useTechs,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useFactions } from "../../../../../../../src/context/factionDataHooks";
import {
  getClaimedPlanets,
  getSelectedSubComponent,
} from "../../../../../../../src/util/actionLog";
import { getCurrentTurnLogEntries } from "../../../../../../../src/util/api/actionLog";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import {
  usePlayComponent,
  useUnplayComponent,
} from "../../../../../../../src/util/api/playComponent";
import { hasTech } from "../../../../../../../src/util/api/techs";
import { Optional } from "../../../../../../../src/util/types/types";
import { rem } from "../../../../../../../src/util/util";
import ComponentActions from "./ComponentActions/ComponentActions";
import {
  ComponentIcon,
  ComponentPicker,
  useComponentKind,
} from "./ComponentPicker";
import pickerStyles from "./ComponentPicker.module.scss";
import {
  SheetTrigger,
  usePhonePicker,
} from "../../../../../../../src/components/PickerSheet/PickerSheet";
import StrategicActions from "./StrategicActions/StrategicActions";
import { Strings } from "../../../../../../../src/components/strings";
import DiscardTFCard from "../../../../../../../src/components/Actions/DiscardSplicedCard";
import Splice from "../edict/Splice";
import PurgeRelic from "../../../../../../../src/components/Actions/PurgeRelic";

function capitalizeFirstLetter(string: string) {
  return string.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
}

function ComponentDetails({ factionId }: { factionId: FactionId }) {
  const currentTurn = useCurrentTurn();
  // On a phone what the component asks for runs the full width.
  const phone = usePhonePicker();

  const defaultLabel = (
    <FormattedMessage
      id="fVAave"
      description="Label for a section containing additional details."
      defaultMessage="Details"
    />
  );
  let leftLabel: Optional<ReactNode> = defaultLabel;
  let label: Optional<ReactNode>;
  let rightLabel: Optional<ReactNode>;
  let lineColor: Optional<string>;
  let innerContent: Optional<ReactNode>;
  let conditional: Optional<AppSection>;

  let componentName = currentTurn
    .filter((logEntry) => logEntry.data.action === "PLAY_COMPONENT")
    .map((logEntry) => (logEntry.data as PlayComponentData).event.name)[0];

  if (componentName === "Ssruu") {
    componentName = getSelectedSubComponent(currentTurn);
  }

  let requiredNeighbors = 2;
  let nonHomeNeighbors = false;
  switch (componentName) {
    case "Enigmatic Device":
    case "Focused Research": {
      conditional = "TECHS";
      innerContent = <TechResearchSection factionId={factionId} />;
      break;
    }
    case "Share Knowledge": {
      conditional = "TECHS";
      innerContent = <ComponentActions.ShareKnowledge factionId={factionId} />;
      break;
    }
    case "Plagiarize": {
      conditional = "TECHS";
      innerContent = <ComponentActions.Plagiarize factionId={factionId} />;
      break;
    }
    case "Divert Funding": {
      conditional = "TECHS";
      innerContent = <ComponentActions.DivertFunding factionId={factionId} />;
      break;
    }
    case "Visionaria Select": {
      conditional = "TECHS";
      innerContent = <ComponentActions.VisionariaSelect />;
      break;
    }
    case "Dynamis Core": {
      innerContent = <ComponentActions.DynamisCore factionId={factionId} />;
      break;
    }
    case "Exploration Probe":
    case "Circlet of the Void":
      const claimedPlanets = getClaimedPlanets(currentTurn, factionId);
      const mirageClaimed = claimedPlanets.reduce((claimed, planet) => {
        if (planet.planet === "Mirage") {
          return true;
        }
        return claimed;
      }, false);
      leftLabel = (
        <FormattedMessage
          id="GyiC2A"
          description="Text on a hover menu for selecting the result of frontier exploration."
          defaultMessage="Frontier Exploration"
        />
      );
      if (mirageClaimed) {
        leftLabel = "Mirage";
      }
      innerContent = <FrontierExploration factionId={factionId} />;
      break;
    case "Gain Relic":
    case "Black Market Forgery":
    case "Hesh and Prit":
    case "Create":
    case "Fabrication":
    case "Forge Legend": {
      conditional = "RELICS";
      innerContent = (
        <div className="flexColumn" style={{ width: "100%" }}>
          <GainRelic factionId={factionId} />
        </div>
      );
      break;
    }
    case "Stellar Converter": {
      conditional = "PLANETS";
      leftLabel = <ComponentActions.PurgePlanet.Label />;
      innerContent = (
        <ComponentActions.PurgePlanet.Content
          planetFilter={(planet) =>
            !planet.home &&
            !planet.attributes.includes("legendary") &&
            planet.id !== "Mecatol Rex"
          }
        />
      );
      break;
    }
    case "Conventions of War Abandoned": {
      conditional = "PLANETS";
      leftLabel = <ComponentActions.PurgePlanet.Label />;
      innerContent = <ComponentActions.PurgePlanet.Content />;
      break;
    }
    case "Nano-Forge": {
      conditional = "PLANETS";
      leftLabel = (
        <ComponentActions.AttachToPlanet.LeftLabel attachmentId="Nano-Forge" />
      );
      innerContent = (
        <ComponentActions.AttachToPlanet.Content
          attachmentId="Nano-Forge"
          factionId={factionId}
          planetFilter={(planet) =>
            planet.owner === factionId &&
            !planet.home &&
            !planet.attributes.includes("space-station") &&
            !planet.attributes.includes("ocean") &&
            !planet.attributes.includes("synthetic") &&
            !planet.attributes.includes("legendary")
          }
        />
      );
      break;
    }
    case "Terraform": {
      conditional = "PLANETS";
      leftLabel = (
        <ComponentActions.AttachToPlanet.LeftLabel attachmentId="Terraform" />
      );
      innerContent = (
        <ComponentActions.AttachToPlanet.Content
          attachmentId="Terraform"
          factionId={factionId}
          planetFilter={(planet) =>
            planet.owner === factionId &&
            !planet.home &&
            !planet.attributes.includes("space-station") &&
            !planet.attributes.includes("ocean") &&
            !planet.attributes.includes("synthetic") &&
            planet.id !== "Mecatol Rex"
          }
        />
      );
      break;
    }
    case "Blessing of the Yin":
    case "Dannel of the Tenth": {
      innerContent = (
        <ComponentActions.DannelOfTheTenth factionId={factionId} />
      );
      break;
    }
    case "Changing the Ways":
    case "Riftwalker Meian": {
      innerContent = <ComponentActions.RiftwalkerMeian />;
      break;
    }
    case "Z'eu": {
      leftLabel = undefined;
      label = <ComponentActions.Zeu.Label />;
      rightLabel = <ComponentActions.Zeu.RightLabel />;
      innerContent = <ComponentActions.Zeu.Content />;
      break;
    }
    case "Transpose": {
      leftLabel = undefined;
      label = <ComponentActions.Transpose.Label />;
      rightLabel = (
        <ComponentActions.Transpose.RightLabel factionId={factionId} />
      );
      innerContent = (
        <ComponentActions.Transpose.Content factionId={factionId} />
      );
      break;
    }
    case "UNITDSGNFLAYESH": {
      conditional = "TECHS";
      innerContent = (
        <TechResearchSection
          factionId={factionId}
          filter={(tech) => !tech.faction && tech.type !== "UPGRADE"}
          gain
        />
      );
      break;
    }
    case "Planetary Rigs": {
      conditional = "PLANETS";
      innerContent = <ComponentActions.PlanetaryRigs factionId={factionId} />;
      break;
    }
    case "Mathis Mathinus":
    case "Sins of the Father": {
      innerContent = (
        <ComponentActions.Overrule allCards factionId={factionId} />
      );
      break;
    }
    case "Overrule": {
      innerContent = <ComponentActions.Overrule factionId={factionId} />;
      break;
    }
    case "Strategize": {
      innerContent = <ComponentActions.Strategize factionId={factionId} />;
      break;
    }
    case "Vaults of the Heir": {
      innerContent = <ComponentActions.VaultsOfTheHeir factionId={factionId} />;
      break;
    }
    case "Ta Zern (Deepwrought)": {
      conditional = "TECHS";
      innerContent = (
        <ComponentActions.TaZernDeepwrought factionId={factionId} />
      );
      break;
    }
    case "The Silver Flame": {
      innerContent = (
        <ComponentActions.SilverFlame.Content factionId={factionId} />
      );
      break;
    }
    case "Executive Order": {
      leftLabel = <ComponentActions.ExecutiveOrder.Label />;
      innerContent = (
        <ComponentActions.ExecutiveOrder.Content factionId={factionId} />
      );
      break;
    }
    case "Coerce": {
      conditional = "TECHS";
      innerContent = (
        <GainTFCard
          factionId={factionId}
          action={{ from: "ALL", to: factionId }}
          numToGain={{ abilities: 1 }}
          // noCards
        />
      );
      break;
    }
    case "Elevate": {
      conditional = "TECHS";
      innerContent = (
        <GainTFCard
          factionId={factionId}
          action={{ to: factionId }}
          numToGain={{ paradigms: 1 }}
        />
      );
      break;
    }
    case "Eternity's End":
    case "Evolve": {
      innerContent = (
        <GainTFCard
          factionId={factionId}
          action={{ to: factionId }}
          numToGain={{ abilities: 1, genomes: 1, upgrades: 1, total: 1 }}
        />
      );
      break;
    }
    case "Genophage": {
      innerContent = (
        <DiscardTFCard
          factionId={factionId}
          other
          numToDiscard={{ genomes: 1 }}
        />
      );
      break;
    }
    case "Helix": {
      innerContent = <Splice factionId={factionId} />;
      break;
    }
    case "Irradiate": {
      innerContent = (
        <GainTFCard
          factionId={factionId}
          action={{ to: factionId }}
          numToGain={{ upgrades: 1 }}
        />
      );
      break;
    }
    case "Mutate": {
      innerContent = (
        <div
          style={{
            display: "grid",
            gridAutoFlow: "row",
            gridTemplateColumns: "repeat(2, 1fr)",
            columnGap: "0.5rem",
            rowGap: "0.25rem",
            fontSize: "1rem",
          }}
        >
          <div>Discarded Card</div>
          <div>Gained Card</div>
          <DiscardTFCard
            factionId={factionId}
            numToDiscard={{
              abilities: 1,
            }}
          />
          {/* TODO: Only show if ability is discarded */}
          <GainTFCard
            factionId={factionId}
            action={{ to: factionId }}
            numToGain={{ abilities: 1 }}
          />
        </div>
      );
      break;
    }
    case "Brillance of the Hylar": {
      innerContent = (
        <GainTFCard
          factionId={factionId}
          action={{ to: factionId }}
          numToGain={{ abilities: 1, genomes: 1, upgrades: 1 }}
        />
      );
      break;
    }
    case "Devour World": {
      innerContent = (
        <GainTFCard
          factionId={factionId}
          action={{ to: factionId }}
          numToGain={{ abilities: 1 }}
        />
      );
      break;
    }
    case "Witching Hour": {
      innerContent = (
        <StrategicActions.Tyrannus.Primary allowSpeakerToBeTyrant />
      );
      break;
    }
    case "Unravel": {
      innerContent = (
        <>
          <PurgeRelic factionId={factionId} unravel />
        </>
      );
      break;
    }
    // case "Repeal Law": {
    //   if (!agendas) {
    //     break;
    //   }
    //   const passedLaws = Object.values(agendas ?? {}).filter((agenda) => {
    //     return agenda.passed && agenda.type === "law";
    //   });
    //   const selectStyle: CSSProperties = {
    //     fontFamily: "Myriad Pro",
    //     padding: rem(8),
    //     display: "grid",
    //     gridAutoFlow: "column",
    //     gridTemplateRows: "repeat(14, auto)",
    //     gap: rem(4),
    //     maxWidth: "85vw",
    //     overflowX: "auto",
    //     justifyContent: "flex-start",
    //   };

    //   const repealedAgenda = getRepealedAgenda(currentTurn);

    //   innerContent = (
    //     <div className="flexColumn" style={{ width: "100%" }}>
    //       {repealedAgenda ? (
    //         <LabeledDiv label="Repealed Law">
    //           <AgendaRow
    //             agenda={repealedAgenda}
    //             removeAgenda={removeRepealedAgenda}
    //           />
    //         </LabeledDiv>
    //       ) : passedLaws.length > 0 ? (
    //         <ClientOnlyHoverMenu label="Repeal Law">
    //           <div className="flexRow" style={selectStyle}>
    //             {passedLaws.map((law) => {
    //               return (
    //                 <button
    //                   key={law.name}
    //                   style={{ writingMode: "horizontal-tb" }}
    //                   onClick={() => repealLaw(law.name)}
    //                 >
    //                   {law.name}
    //                 </button>
    //               );
    //             })}
    //           </div>
    //         </ClientOnlyHoverMenu>
    //       ) : (
    //         "No laws to repeal"
    //       )}
    //     </div>
    //   );
    //   break;
    // }
    case "Industrial Initiative": {
      conditional = "PLANETS";
      innerContent = (
        <ComponentActions.IndustrialInitiative factionId={factionId} />
      );
      break;
    }
    case "Mining Initiative": {
      conditional = "PLANETS";
      innerContent = (
        <ComponentActions.MiningInitiative factionId={factionId} />
      );
      break;
    }
    case "Total War":
      innerContent = (
        <div className="flexRow" style={{ width: "100%" }}>
          +1 VP
        </div>
      );
      break;
    case "Book of Latvinia":
      innerContent = <ComponentActions.BookOfLatvinia factionId={factionId} />;
      break;
    case "Age of Exploration":
      requiredNeighbors = 2;
      nonHomeNeighbors = true;
    case "Star Chart":
    case "Azdel's Key": {
      leftLabel = <ComponentActions.AddSystemToMap.LeftLabel />;
      innerContent = (
        <ComponentActions.AddSystemToMap.Content
          requiredNeighbors={requiredNeighbors}
          nonHomeNeighbors={nonHomeNeighbors}
        />
      );
      break;
    }
  }
  if (!innerContent) {
    return null;
  }

  if (conditional) {
    return (
      <Conditional appSection={conditional}>
        <div
          className={`flexColumn ${pickerStyles.Followup}`}
          style={{ gap: rem(4) }}
        >
          {/* <LabeledLine
            leftLabel={leftLabel}
            label={label}
            rightLabel={rightLabel}
            color={lineColor}
          /> */}
          <div
            className="flexColumn"
            style={{ alignItems: phone ? "stretch" : "flex-start", width: "100%" }}
          >
            {innerContent}
          </div>
        </div>
      </Conditional>
    );
  }
  // The generic "Details" heading says nothing; keep the specific ones.
  const showLine = leftLabel !== defaultLabel || !!label || !!rightLabel;
  return (
    <div
      className={`flexColumn ${pickerStyles.Followup}`}
      style={{ gap: rem(4) }}
    >
      {showLine ? (
        <LabeledLine
          leftLabel={leftLabel}
          label={label}
          rightLabel={rightLabel}
          color={lineColor}
        />
      ) : null}
      <div
        className="flexColumn"
        style={{ alignItems: phone ? "stretch" : "flex-start", width: "100%" }}
      >
        {innerContent}
      </div>
    </div>
  );
}

// Set by the tap that picks the Component action on this device, so the
// component list opens straight away there (and only there).
let pickerRequested = false;
export function requestComponentPicker() {
  pickerRequested = true;
}
function isPickerRequested() {
  return pickerRequested;
}

function ChosenCard({
  component,
  change,
  viewOnly,
}: {
  component: ActionCard | Component | Relic;
  change: () => void;
  viewOnly: boolean;
}) {
  const kind = useComponentKind(component);
  return (
    <div className={pickerStyles.Chosen}>
      <div className={pickerStyles.ChosenHead}>
        <div className={pickerStyles.ChosenIcon}>
          <ComponentIcon component={component} />
        </div>
        <div className={pickerStyles.ChosenTitle}>
          <div className={pickerStyles.ChosenName}>{component.name}</div>
          <div className={pickerStyles.ChosenKind}>{kind.label}</div>
        </div>
        {!viewOnly ? (
          <button type="button" onClick={change}>
            <FormattedMessage
              id="zeiETa"
              description="Text on a button that unselects the chosen component action so another can be chosen."
              defaultMessage="Change"
            />
          </button>
        ) : null}
      </div>
      <div className={pickerStyles.ChosenText}>
        <FormattedDescription description={component.description} />
      </div>
    </div>
  );
}

export function ComponentAction({
  factionId,
  style,
}: {
  factionId: FactionId;
  style?: CSSProperties;
}) {
  // Read once, on the render that first shows the list.
  const [openPicker] = useState(isPickerRequested);
  useEffect(() => {
    pickerRequested = false;
  }, []);
  const actionCards = useActionCards();
  const actionLog = useActionLog();
  const components = useComponents();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const leaders = useLeaders();
  const planets = usePlanets();
  const relics = useRelics();
  const techs = useTechs();
  const phone = usePhonePicker();
  const viewOnly = useViewOnly();

  const playComponent = usePlayComponent();
  const unplayComponent = useUnplayComponent();

  const currentTurn = getCurrentTurnLogEntries(actionLog);

  const playedComponent = currentTurn
    .filter((logEntry) => logEntry.data.action === "PLAY_COMPONENT")
    .map((logEntry) => (logEntry.data as PlayComponentData).event.name)[0];

  let component: Optional<Component | ActionCard | Relic>;
  if (playedComponent) {
    component = components[playedComponent];
    if (!component) {
      component = actionCards[playedComponent as ActionCardId];
    }
    if (!component) {
      component = relics[playedComponent as RelicId];
    }
  }

  async function selectComponent(componentName: string) {
    const updatedName = componentName
      .replace(/\./g, "")
      .replace(/,/g, "")
      .replace(/ Ω/g, "");
    playComponent(updatedName, factionId);
  }

  function unselectComponent(componentName: string) {
    const updatedName = componentName
      .replace(/\./g, "")
      .replace(/,/g, "")
      .replace(/ Ω/g, "");
    unplayComponent(updatedName, factionId);
  }

  if (!factions) {
    return null;
  }

  const faction = factions[factionId];

  if (!faction) {
    return null;
  }

  const unownedRelics = Object.values(relics ?? {})
    .filter((relic) => !relic.owner)
    .map((relic) => relic.id);

  const agentsForSsruu = Object.values(components ?? {}).filter((component) => {
    if (component.type !== "LEADER") {
      return false;
    }
    if (component.leader !== "AGENT") {
      return false;
    }
    if (component.id === "Ssruu") {
      return false;
    }
    return true;
  });

  if (!component) {
    const filteredComponents = Object.values(components).filter((component) => {
      if (component.type === "PROMISSORY") {
        if (
          component.faction &&
          (!factions[component.faction] || component.faction === factionId)
        ) {
          return false;
        }
      }
      if (
        component.faction &&
        component.type !== "PROMISSORY" &&
        component.type !== "TECH" &&
        component.type !== "PLANET"
      ) {
        if (component.faction !== factionId) {
          return false;
        }
      }

      if (
        unownedRelics.length === 0 &&
        (component.id === "Gain Relic" ||
          component.id === "Black Market Forgery")
      ) {
        return false;
      }

      if (
        "subFaction" in component &&
        component.subFaction &&
        component.subFaction !== faction.startswith?.faction
      ) {
        return false;
      }

      if (component.type === "RELIC") {
        const relic = (relics ?? {})[component.id as RelicId];
        if (!relic) {
          return false;
        }
        if (relic.owner !== factionId) {
          return false;
        }
      }

      if (component.type === "TECH") {
        const tech = techs[component.id];
        if (!tech) {
          return false;
        }
        return hasTech(faction, tech);
      }

      if (component.state === "purged") {
        return false;
      }

      if (component.id === "Ssruu" && agentsForSsruu.length === 0) {
        return false;
      }

      if ("leader" in component && component.leader === "HERO") {
        const hero = leaders[component.id as LeaderId];
        if (!hero) {
          return false;
        }
        if (hero.state !== "readied") {
          return false;
        }
      }

      const darkEnergyTap = techs["Dark Energy Tap"];
      if (
        component.id === "Age of Exploration" &&
        darkEnergyTap &&
        !hasTech(faction, darkEnergyTap)
      ) {
        return false;
      }

      if (component.type === "PLANET") {
        const planet = planets[component.id as PlanetId];
        if (!planet) {
          return false;
        }
        return planet.owner === factionId;
      }

      return true;
    });

    return (
      <div style={{ ...style, width: "100%" }}>
        {phone ? (
          <SheetTrigger
            focusSearch
            openOnMount={openPicker}
            label={
              <FormattedMessage
                id="58aPlD"
                description="Label for the button that opens the list of components on the phone."
                defaultMessage="Choose Component"
              />
            }
          >
            {(close) => (
              <ComponentPicker
                components={filteredComponents}
                selectComponent={(name) => {
                  close();
                  selectComponent(name);
                }}
                factionId={factionId}
                inSheet
              />
            )}
          </SheetTrigger>
        ) : (
          <ComponentPicker
            components={filteredComponents}
            selectComponent={selectComponent}
            factionId={factionId}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="flexColumn"
      style={{ ...style, width: "100%", alignItems: "stretch", gap: rem(8) }}
    >
      <ChosenCard
        component={component}
        change={() => unselectComponent(component.id)}
        viewOnly={viewOnly}
      />
      <div
        className="flexColumn"
        style={{
          width: "100%",
          alignItems: phone ? "stretch" : "flex-start",
          gap: rem(8),
        }}
      >
        {component.id === "Ssruu" ? (
          <div className="flexRow" style={{ paddingLeft: rem(16) }}>
            Using the ability of
            <Selector
              hoverMenuLabel="Select Agent"
              options={agentsForSsruu}
              selectedItem={getSelectedSubComponent(currentTurn)}
              toggleItem={(agent, add) => {
                const updatedName = agent
                  .replace(/\./g, "")
                  .replace(/,/g, "")
                  .replace(/ Ω/g, "");
                dataUpdate(
                  Events.SelectSubComponentEvent(add ? updatedName : "None"),
                );
              }}
              viewOnly={viewOnly}
            />
          </div>
        ) : null}
        <ComponentDetails factionId={factionId} />
      </div>
    </div>
  );
}
