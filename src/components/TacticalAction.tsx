import React, { CSSProperties, PropsWithChildren } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import {
  useCurrentTurn,
  useGameId,
  useLeaders,
  useOptions,
  usePlanets,
  useRelics,
  useSystems,
  useTechs,
  useViewOnly,
} from "../context/dataHooks";
import { useFactions } from "../context/factionDataHooks";
import { ClientOnlyHoverMenu } from "../HoverMenu";
import MapMenuSVG from "../icons/ui/MapMenu";
import ObjectivesMenuSVG from "../icons/ui/ObjectivesMenu";
import RelicMenuSVG from "../icons/ui/RelicMenu";
import { SelectableRow } from "../SelectableRow";
import {
  getAdjudicatorBaalSystem,
  getGainedRelic,
  getLogEntries,
  getResearchedTechs,
} from "../util/actionLog";
import { useDataUpdate } from "../util/api/dataUpdate";
import { Events } from "../util/api/events";
import { canExploreFrontierTokens, hasTech } from "../util/api/techs";
import { getWormholeNexusSystemNumber } from "../util/map";
import { getMapString } from "../util/options";
import { objectKeys, rem } from "../util/util";
import GainRelic from "./Actions/GainRelic";
import Card from "./Card/Card";
import CombatSection from "./CombatSection/CombatSection";
import ClaimPlanetsSection from "./ClaimPlanetsSection/ClaimPlanetsSection";
import Conditional from "./Conditional/Conditional";
import FrontierExploration from "./FrontierExploration/FrontierExploration";
import LabeledDiv from "./LabeledDiv/LabeledDiv";
import LabeledLine from "./LabeledLine/LabeledLine";
import GameMap from "./Map/GameMap";
import ObjectiveCard from "./ObjectiveRow/ObjectiveCard";
import ScoreObjectiveRow from "./ObjectiveRow/ScoreObjectiveRow";
import ObjectiveSelectHoverMenu from "./ObjectiveSelectHoverMenu/ObjectiveSelectHoverMenu";
import { usePhonePicker } from "./PickerSheet/PickerSheet";
import PlanetMenuSVG from "../icons/ui/PlanetMenu";
import styles from "./TacticalAction.module.scss";
import TechResearchSection from "./TechResearchSection/TechResearchSection";

export function TacticalAction({
  activeFactionId,
  claimablePlanets,
  conqueredPlanets,
  frontier = true,
  scorableObjectives,
  scoredObjectives,
  style = {},
}: {
  activeFactionId: FactionId;
  claimablePlanets: Planet[];
  conqueredPlanets: ClaimPlanetEvent[];
  frontier?: boolean;
  scorableObjectives: Objective[];
  scoredObjectives: ObjectiveId[];
  style?: CSSProperties;
}) {
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const relics = useRelics();
  const techs = useTechs();
  const nekroTechs = getResearchedTechs(currentTurn, "Nekro Virus");

  claimablePlanets.sort((a, b) => {
    if (a.name > b.name) {
      return 1;
    }
    return -1;
  });

  const intl = useIntl();

  let hasCustodiansPoint = false;
  const mecatolConquerers = getLogEntries<ClaimPlanetData>(
    currentTurn,
    "CLAIM_PLANET",
  ).filter((logEntry) => logEntry.data.event.planet === "Mecatol Rex");
  if (mecatolConquerers[0]) {
    const event = mecatolConquerers[0].data.event;
    if (event.faction === activeFactionId && !event.prevOwner) {
      hasCustodiansPoint = true;
    }
  }

  const faction = factions[activeFactionId];
  if (!faction) {
    return null;
  }
  const nekroPossibleTechs = new Set<TechId>();
  Object.values(factions).forEach((otherFaction) => {
    objectKeys(otherFaction.techs).forEach((id) => {
      const techId = id;
      const tech = techs[id];
      if (hasTech(otherFaction, tech) && !hasTech(faction, tech)) {
        nekroPossibleTechs.add(techId);
      }
    });
  });

  const gainedRelic = getGainedRelic(currentTurn);
  const relic = gainedRelic ? relics[gainedRelic] : undefined;

  const canExploreFrontier = canExploreFrontierTokens(faction, techs);
  // Phone: the steps of the turn as one list of rows, in rule order (combat,
  // then taking planets, then scoring at the end of the turn).
  const rows = usePhonePicker();

  const combat = <CombatSection activeFactionId={activeFactionId} />;
  const planets = (
    <ClaimPlanetsSection
      availablePlanets={claimablePlanets}
      factionId={activeFactionId}
    />
  );

  const objectivesCard = (
    <Card
      icon={
        <div style={{ width: "1.25em", height: "1.25em" }}>
          <ObjectivesMenuSVG
            color="var(--muted-text)"
            borderColor="var(--muted-text)"
          />
        </div>
      }
      label="Action Phase Objectives"
    >
      <div className="flexColumn" style={{ alignItems: "flex-start" }}>
        {scoredObjectives.length > 0 ? (
          <div
            className="flexColumn"
            style={{
              alignItems: "stretch",
              paddingLeft: rem(4),
              fontSize: "1rem",
              textWrap: "balance",
            }}
          >
            {scoredObjectives.map((objectiveId) => {
              if (
                objectiveId === "Custodians Token" ||
                objectiveId === "Support for the Throne"
              ) {
                return null;
              }
              return (
                <ObjectiveCard
                  key={objectiveId}
                  objectiveId={objectiveId}
                  removeObjective={() =>
                    dataUpdate(
                      Events.UnscoreObjectiveEvent(
                        activeFactionId,
                        objectiveId,
                      ),
                    )
                  }
                />
              );
            })}
          </div>
        ) : null}
        {scorableObjectives.length > 0 && scoredObjectives.length < 4 ? (
          <ObjectiveSelectHoverMenu
            action={(objectiveId) => {
              dataUpdate(
                Events.ScoreObjectiveEvent(activeFactionId, objectiveId),
              );
            }}
            label={
              <FormattedMessage
                id="fCdj3q"
                description="Text on a hover menu allowing a player to score an action phase objective."
                defaultMessage="Score Action Phase Objective"
              />
            }
            objectives={scorableObjectives}
          />
        ) : null}
      </div>
    </Card>
  );

  const custodians = hasCustodiansPoint ? (
    <FormattedMessage
      id="64NLXu"
      description="Text telling the player that they gained a victory point for removing the Custodians Token."
      defaultMessage="+1 VP for Custodians Token"
    />
  ) : null;

  const showRelic = relic && frontier && conqueredPlanets.length === 0;
  const showFrontier =
    frontier && canExploreFrontier && conqueredPlanets.length === 0 && !relic;
  const showNekro =
    activeFactionId === "Nekro Virus" &&
    (nekroTechs.length > 0 || nekroPossibleTechs.size > 0);

  const nekroTech = (
    <TechResearchSection
      factionId={activeFactionId}
      label={intl.formatMessage({
        id: "Nekro Virus.Abilities.Technological Singularity.Title",
        description: "Title of Faction Ability: Technological Singularity",
        defaultMessage: "Technological Singularity",
      })}
      filter={(tech) => nekroPossibleTechs.has(tech.id)}
      numTechs={4}
      gain
      phone={!!rows}
      style={{ alignItems: "center" }}
    />
  );
  const frontierExploration = (
    <FrontierExploration factionId={activeFactionId} collapsible={!!rows} />
  );
  const martyr = <BecomeAMartyr conqueredPlanets={conqueredPlanets} />;

  return (
    <div
      className={`flexColumn largeFont ${styles.TacticalAction}`}
      style={{ ...style }}
    >
      {rows ? (
        <div className={styles.Rows}>
          <TacticalRow icon={<CombatIcon />}>{combat}</TacticalRow>
          <TacticalRow icon={<PlanetMenuSVG color="currentColor" />}>
            {planets}
            {custodians ? (
              <div className={styles.RowNote}>{custodians}</div>
            ) : null}
          </TacticalRow>
          <Conditional appSection="OBJECTIVES">
            <TacticalRow
              tile
              icon={
                <ObjectivesMenuSVG
                  color="currentColor"
                  borderColor="currentColor"
                />
              }
            >
              {objectivesCard}
            </TacticalRow>
          </Conditional>
          {showRelic ? (
            <TacticalRow plain icon={<RelicMenuSVG color="currentColor" />}>
              <GainRelic factionId={activeFactionId} />
            </TacticalRow>
          ) : null}
          {showFrontier ? (
            <TacticalRow tile icon={<RelicMenuSVG color="currentColor" />}>
              {frontierExploration}
            </TacticalRow>
          ) : null}
          <Conditional appSection="TECHS">
            {showNekro ? (
              <TacticalRow plain icon={<TechChipIcon />}>
                {nekroTech}
              </TacticalRow>
            ) : null}
          </Conditional>
          {activeFactionId === "Embers of Muaat" ? (
            <TacticalRow plain icon={<MapMenuSVG />}>
              <AdjudicatorBaal />
            </TacticalRow>
          ) : null}
          <TacticalRow
            plain
            icon={
              <ObjectivesMenuSVG
                color="currentColor"
                borderColor="currentColor"
              />
            }
          >
            {martyr}
          </TacticalRow>
        </div>
      ) : (
        <>
          {combat}
          {planets}
        </>
      )}
      {rows ? null : (
        <>
          {custodians}
          <Conditional appSection="OBJECTIVES">{objectivesCard}</Conditional>
          {showRelic ? <GainRelic factionId={activeFactionId} blur /> : null}
          <Conditional appSection="TECHS">
            {showNekro ? nekroTech : null}
          </Conditional>
          {showFrontier ? (
            <Card label="Frontier Exploration">
              <div
                className={styles.OuterTechSelectMenu}
                style={{
                  alignItems: "flex-start",
                  overflow: "visible",
                  width: "100%",
                }}
              >
                {frontierExploration}
              </div>
            </Card>
          ) : null}
          {activeFactionId === "Embers of Muaat" ? <AdjudicatorBaal /> : null}
          <OtherFactionsSection>{martyr}</OtherFactionsSection>
        </>
      )}
    </div>
  );
}

// One step of the turn: an icon, then the section's button and what it did.
// A plain row holds something that is not a Card; it hides itself when empty.
// A tile row holds just a picker button (no Card): it looks like the card rows.
export function TacticalRow({
  icon,
  plain = false,
  tile = false,
  children,
}: PropsWithChildren<{
  icon: React.ReactNode;
  plain?: boolean;
  tile?: boolean;
}>) {
  return (
    <div
      className={`${styles.Row} ${plain ? styles.Plain : ""} ${tile ? styles.Tile : ""}`}
      data-plain={plain || undefined}
    >
      <span className={styles.RowIcon} aria-hidden="true">
        {icon}
      </span>
      <div className={styles.RowBody} data-ctx="row">
        {children}
      </div>
    </div>
  );
}

function TechChipIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="6" y="6" width="12" height="12" rx="1.5" />
      <path d="M9.5 9.5h5v5h-5zM9 2.5v3.5M15 2.5v3.5M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5" />
    </svg>
  );
}

export function CombatIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 4l9 9M4 4v4M4 4h4M20 4l-9 9M20 4v4M20 4h-4M7 17l-3 3M17 17l3 3M9 15l-2 2 2 2M15 15l2 2-2 2" />
    </svg>
  );
}

function OtherFactionsSection({ children }: PropsWithChildren) {
  return (
    <div className="flexColumn" style={{ gap: 0, width: "100%" }}>
      <LabeledLine
        className={styles.OtherFactionsLabel}
        leftLabel="Other Factions"
      />
      {children}
    </div>
  );
}

function AdjudicatorBaal() {
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const gameId = useGameId();
  const leaders = useLeaders();
  const options = useOptions();
  const planets = usePlanets();
  const systems = useSystems();
  const viewOnly = useViewOnly();

  const mapOrderedFactions = Object.values(factions).sort(
    (a, b) => a.mapPosition - b.mapPosition,
  );

  const adjudicatorBaalSystem = getAdjudicatorBaalSystem(currentTurn);

  const mapString = getMapString(options, Object.keys(factions).length);
  if (!mapString) {
    return null;
  }

  const adjudicatorBaal = leaders["Adjudicator Ba'al"];
  if (!adjudicatorBaal) {
    return null;
  }

  if (adjudicatorBaalSystem) {
    const system = systems[adjudicatorBaalSystem];
    if (!system) {
      return null;
    }
    const planetString = system.planets.join("/");
    return (
      <LabeledDiv label={adjudicatorBaal.name} blur>
        <SelectableRow
          itemId={`${adjudicatorBaalSystem}`}
          removeItem={() => {
            dataUpdate(Events.UndoAdjudicatorBaalEvent(adjudicatorBaalSystem));
          }}
          style={{ fontSize: rem(14) }}
          viewOnly={viewOnly}
        >
          <FormattedMessage
            id="dsGVrU"
            defaultMessage="Replaced System {system}"
            description="Message telling a player which system was replaced by the Muaat hero"
            values={{ system: adjudicatorBaalSystem }}
          />
          {planetString !== "" ? ` (${planetString})` : ""}
        </SelectableRow>
      </LabeledDiv>
    );
  }

  if (adjudicatorBaal.state !== "readied" || viewOnly) {
    return null;
  }
  return (
    <ClientOnlyHoverMenu
      label={adjudicatorBaal.name}
      buttonStyle={{ fontSize: rem(14) }}
    >
      <div
        className="flexColumn"
        style={{ width: rem(320), height: rem(320), marginBottom: rem(16) }}
      >
        <GameMap
          hideLegend
          hideFracture
          mapString={mapString}
          mapStyle={options["map-style"]}
          factions={mapOrderedFactions}
          planets={planets}
          expansions={options.expansions}
          canSelectSystem={(systemId) => {
            const systemNumber = parseInt(systemId);
            if (
              systemNumber < 19 ||
              (systemNumber > 50 && systemNumber < 59) ||
              (systemNumber > 80 && systemNumber < 82) ||
              (systemNumber > 82 && systemNumber < 94) ||
              (systemNumber > 94 && systemNumber < 97) ||
              (systemNumber > 117 && systemNumber < 1035)
            ) {
              return false;
            }
            return true;
          }}
          onSelect={(systemId) => {
            const systemNumber = parseInt(systemId);
            if (!systemNumber) {
              return;
            }

            if (
              systemNumber < 19 ||
              (systemNumber > 50 && systemNumber < 59) ||
              (systemNumber > 80 && systemNumber < 82) ||
              (systemNumber > 82 && systemNumber < 94) ||
              (systemNumber > 94 && systemNumber < 97) ||
              (systemNumber > 117 && systemNumber < 1035)
            ) {
              return;
            }

            dataUpdate(Events.PlayAdjudicatorBaalEvent(systemId as SystemId));
          }}
          wormholeNexus={getWormholeNexusSystemNumber(
            options,
            planets,
            factions,
          )}
        />
      </div>
    </ClientOnlyHoverMenu>
  );
}

function BecomeAMartyr({
  conqueredPlanets,
}: {
  conqueredPlanets: ClaimPlanetEvent[];
}) {
  const planets = usePlanets();

  function canScore(factionId: FactionId) {
    for (const conqueredPlanet of conqueredPlanets) {
      const planet = planets[conqueredPlanet.planet];
      const prevOwner = conqueredPlanet.prevOwner;
      if (
        !planet ||
        !planet.home ||
        !prevOwner ||
        planet.attributes.includes("space-station")
      ) {
        continue;
      }
      if (factionId === prevOwner) {
        return true;
      }
    }
    return false;
  }

  return (
    <ScoreObjectiveRow objectiveId="Become a Martyr" canScore={canScore} />
  );
}
