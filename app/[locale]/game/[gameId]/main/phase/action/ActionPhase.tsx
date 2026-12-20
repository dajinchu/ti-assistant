import { usePhonePicker } from "../../../../../../../src/components/PickerSheet/PickerSheet";
import React, { CSSProperties, useRef } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { CSSTransition, SwitchTransition } from "react-transition-group";
import Card from "../../../../../../../src/components/Card/Card";
import Chip from "../../../../../../../src/components/Chip/Chip";
import ChipGroup from "../../../../../../../src/components/Chip/ChipGroup";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import ExpeditionSelector from "../../../../../../../src/components/Expedition/ExpeditionSelector";
import ActiveFrame from "../../../../../../../src/components/ActiveFrame/ActiveFrame";
import {
  StrategyCardMini,
  StrategyCardNumber,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import TimerDisplay from "../../../../../../../src/components/TimerDisplay/TimerDisplay";
import { useDisplayedTurnTime } from "../../../../../../../src/components/TurnTimer/TurnTimer";
import FactionCircle from "../../../../../../../src/components/FactionCircle/FactionCircle";
import FactionComponents from "../../../../../../../src/components/FactionComponents/FactionComponents";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import LabeledDiv from "../../../../../../../src/components/LabeledDiv/LabeledDiv";
import LabeledLine from "../../../../../../../src/components/LabeledLine/LabeledLine";
import PromissoryMenu from "../../../../../../../src/components/PromissoryMenu/PromissoryMenu";
import { TacticalAction } from "../../../../../../../src/components/TacticalAction";
import TechResearchSection from "../../../../../../../src/components/TechResearchSection/TechResearchSection";
import Toggle from "../../../../../../../src/components/Toggle/Toggle";
import {
  useNewSpeaker,
  useSelectedAction,
} from "../../../../../../../src/context/actionLogDataHooks";
import { useCombatHelperAutoOpen } from "../../../../../../../src/components/CombatHelper/useCombatHelperAutoOpen";
import {
  useActionCard,
  useActiveCombat,
  useCurrentTurn,
  useGameId,
  useLeader,
  usePlanets,
  usePrimaryCompleted,
  useStrategyCards,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useAllSecondariesCompleted,
  useFaction,
  useFactionColors,
  useIsFactionPassed,
  useNumFactions,
  usePassedFactionIds,
} from "../../../../../../../src/context/factionDataHooks";
import {
  useActiveFactionId,
  useOnDeckFactionId,
  useOrderedFactionIds,
} from "../../../../../../../src/context/gameDataHooks";
import { useObjectives } from "../../../../../../../src/context/objectiveDataHooks";
import { useGameState } from "../../../../../../../src/context/stateDataHooks";
import { SymbolX } from "../../../../../../../src/icons/svgs";
import { InfoRow } from "../../../../../../../src/InfoRow";
import { LockedButtons } from "../../../../../../../src/LockedButton";
import {
  FactionTimer,
  StaticFactionTimer,
} from "../../../../../../../src/Timer";
import {
  getClaimedPlanets,
  getResearchedTechs,
  isPrimaryComplete,
} from "../../../../../../../src/util/actionLog";
import { getSelectedActionFromLog } from "../../../../../../../src/util/api/data";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import {
  getFactionBorder,
  getFactionColor,
} from "../../../../../../../src/util/factions";
import { getStrategyCardsForFaction } from "../../../../../../../src/util/helpers";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";
import { phaseString } from "../../../../../../../src/util/strings";
import { Optional } from "../../../../../../../src/util/types/types";
import { rem } from "../../../../../../../src/util/util";
import styles from "./ActionPhase.module.scss";
import SecondaryRows from "../../../../../../../src/components/SecondaryRows/SecondaryRows";
import Faunus from "./Actions/Faunus";
import { ComponentAction, requestComponentPicker } from "./ComponentAction";
import StrategicActions from "./StrategicActions/StrategicActions";
import TvActionPhase, { useIsTV } from "./TvActionPhase";

interface FactionActionButtonsProps {
  factionId: FactionId;
}

function SecondaryCheck({
  activeFactionId,
  primaryCompleted,
  orderedFactionIds,
}: {
  activeFactionId: FactionId;
  primaryCompleted: boolean;
  orderedFactionIds: FactionId[];
}) {
  return (
    <SecondaryRows
      factionIds={orderedFactionIds.filter((id) => id !== activeFactionId)}
      primaryCompleted={primaryCompleted}
      columns={3}
    />
  );
}

// A player's Technology secondary research, inside their secondary cell on
// the TV. Same rules as the card's secondary list: nothing for Nekro, nor for
// a player who skipped without researching.
function TechSecondaryResearch({ factionId }: { factionId: FactionId }) {
  const currentTurn = useCurrentTurn();
  const faction = useFaction(factionId);
  const intl = useIntl();
  if (!faction || factionId === "Nekro Virus") {
    return null;
  }
  const researched = getResearchedTechs(currentTurn, factionId);
  if (researched.length === 0 && faction.secondary === "SKIPPED") {
    return null;
  }
  return (
    <Conditional appSection="TECHS">
      <TechResearchSection
        factionId={factionId}
        numTechs={factionId === "Universities of Jol-Nar" ? 2 : 1}
        hideWrapper
        phone
        label={intl.formatMessage({
          id: "neonResearchShort",
          defaultMessage: "Research",
          description:
            "Short label on the button that picks a tech a player researches with the Technology secondary.",
        })}
      />
    </Conditional>
  );
}

export function FactionActionButtons({ factionId }: FactionActionButtonsProps) {
  const currentTurn = useCurrentTurn();
  const isFactionPassed = useIsFactionPassed(factionId);
  const dataUpdate = useDataUpdate();
  const strategyCards = useStrategyCards();
  const viewOnly = useViewOnly();
  // Big on the TV for the whole table; a phone is read up close.
  const chipFont = usePhonePicker() ? 15 : 18;

  function canFactionPass(factionId: FactionId) {
    if (isFactionPassed) {
      return false;
    }
    for (const card of getStrategyCardsForFaction(strategyCards, factionId)) {
      if (!card.used) {
        return false;
      }
    }
    return true;
  }

  const selectedAction = getSelectedActionFromLog(currentTurn);

  function toggleAction(action: Action) {
    if (selectedAction === action) {
      dataUpdate(Events.UnselectActionEvent(action));
    } else {
      if (action === "Component") {
        requestComponentPicker();
      }
      dataUpdate(Events.SelectActionEvent(action));
    }
  }

  // Narrow screens lay these out on a six-column grid: unused strategy cards
  // share the top row, the other actions share the row below.
  // Spent cards keep their place, struck through and not selectable.
  const unusedCards = getStrategyCardsForFaction(strategyCards, factionId);
  const canPass = canFactionPass(factionId);
  const cardSpan = {
    "--span": unusedCards.length === 1 ? 6 : unusedCards.length === 2 ? 3 : 2,
  } as CSSProperties;
  const restSpan = { "--span": canPass ? 2 : 3 } as CSSProperties;

  return (
    // Wrap rather than make narrow screens scroll sideways.
    <ChipGroup
      className={styles.ActionPicker}
      style={{ maxWidth: "100%", flexWrap: "wrap" }}
    >
      {getStrategyCardsForFaction(strategyCards, factionId).map((card) => {
        return (
          <Chip
            key={card.id}
            selected={!card.used && selectedAction === card.id}
            fontSize={chipFont}
            toggleFn={() => toggleAction(card.id)}
            disabled={viewOnly || !!card.used}
            style={
              {
                ...cardSpan,
                "--scc": `var(--sc-${strategyCardNumber(card)})`,
              } as CSSProperties
            }
          >
            <span
              className={`${styles.CardChip} ${card.used ? styles.Spent : ""}`}
            >
              <StrategyCardNumber number={strategyCardNumber(card)} />
              <span className={styles.CardName}>{card.name}</span>
            </span>
          </Chip>
        );
      })}
      <Chip
        selected={selectedAction === "Tactical"}
        fontSize={chipFont}
        toggleFn={() => toggleAction("Tactical")}
        disabled={viewOnly}
        style={restSpan}
      >
        <FormattedMessage
          id="/KXhGz"
          description="Text on a button that will select a tactical action."
          defaultMessage="Tactical"
        />
      </Chip>
      <Chip
        selected={selectedAction === "Component"}
        fontSize={chipFont}
        toggleFn={() => toggleAction("Component")}
        disabled={viewOnly}
        style={restSpan}
      >
        <FormattedMessage
          id="43UU69"
          description="Text on a button that will select a component action."
          defaultMessage="Component"
        />
      </Chip>
      {canPass ? (
        <Chip
          selected={selectedAction === "Pass"}
          fontSize={chipFont}
          toggleFn={() => toggleAction("Pass")}
          disabled={viewOnly}
          style={restSpan}
        >
          <FormattedMessage
            id="7ECd6J"
            description="Text on a button that will pass."
            defaultMessage="Pass"
          />
        </Chip>
      ) : null}
    </ChipGroup>
  );
}

export function FactionActions({ factionId }: { factionId: FactionId }) {
  return (
    <div className="flexColumn" style={{ gap: rem(4), width: "100%" }}>
      <FactionActionButtons factionId={factionId} />
    </div>
  );
}

interface AdditionalActionsProps {
  factionId: FactionId;
  style?: CSSProperties;
  ClientOnlyHoverMenuStyle?: CSSProperties;
  primaryOnly?: boolean;
  secondaryOnly?: boolean;
}

export function AdditionalActions({
  factionId,
  style = {},
  primaryOnly = false,
  secondaryOnly = false,
}: AdditionalActionsProps) {
  const dataUpdate = useDataUpdate();
  const gameId = useGameId();
  const isTV = useIsTV();
  const objectives = useObjectives();
  const planets = usePlanets();
  const state = useGameState();
  const strategyCards = useStrategyCards();
  const viewOnly = useViewOnly();
  const factionColor = useFactionColors(factionId);

  const currentTurn = useCurrentTurn();
  const orderedFactionIds = useOrderedFactionIds(
    "SPEAKER",
    undefined,
    factionId,
  );
  const passedFactionIds = usePassedFactionIds();

  function lastFaction() {
    const numFactions = orderedFactionIds.length;
    const numPassed = passedFactionIds.length;
    return numFactions - 1 === numPassed;
  }

  const primaryCompleted = isPrimaryComplete(currentTurn);

  const claimedPlanets = getClaimedPlanets(currentTurn, factionId);
  const claimablePlanets = Object.values(planets).filter((planet) => {
    if (!planets) {
      return false;
    }
    if (planet.owner === factionId) {
      return false;
    }
    if (planet.locked) {
      return false;
    }
    for (const claimedPlanet of claimedPlanets) {
      if (claimedPlanet.planet === planet.id) {
        return false;
      }
    }
    if (planet.attributes.includes("ocean")) {
      return factionId === "Deepwrought Scholarate";
    }
    // Avernus could be in any system.
    if (planet.id === "Avernus" && planet.owner) {
      return true;
    }
    if (claimedPlanets.length > 0) {
      for (const claimedPlanetEvent of claimedPlanets) {
        if (claimedPlanetEvent.planet === "Avernus") {
          continue;
        }
        const claimedPlanet = planets[claimedPlanetEvent.planet];
        if (claimedPlanet?.attributes.includes("ocean")) {
          continue;
        }
        if (claimedPlanet?.faction) {
          return planet.faction === claimedPlanet.faction;
        }
        if (claimedPlanet?.system) {
          return planet.system === claimedPlanet.system;
        }
        return false;
      }
    }
    return true;
  });
  const scoredObjectives = currentTurn
    .filter(
      (logEntry) =>
        logEntry.data.action === "SCORE_OBJECTIVE" &&
        logEntry.data.event.faction === factionId,
    )
    .map((logEntry) => (logEntry.data as ScoreObjectiveData).event.objective);
  const scoredActionPhaseObjectives = scoredObjectives.filter((objective) => {
    const objectiveObj = objectives[objective];
    if (!objectiveObj) {
      return false;
    }
    return objectiveObj.phase === "ACTION";
  });

  const selectedAction = getSelectedActionFromLog(currentTurn);

  switch (selectedAction) {
    case "Technology":
      const strategyCard = strategyCards.Technology;
      if (!!primaryOnly || !!secondaryOnly) {
        const isActive = state?.activeplayer === factionId;
        const numTechs =
          isActive || factionId === "Universities of Jol-Nar" ? 2 : 1;
        return factionId !== "Nekro Virus" ? (
          <div className="flexColumn largeFont" style={{ width: "100%" }}>
            <LabeledLine
              leftLabel={
                isActive ? (
                  <InfoRow
                    infoTitle={
                      <FormattedMessage
                        id="fwxVVe"
                        description="The main ability for a strategy card, including the card name."
                        defaultMessage="{cardName} Primary"
                        values={{ cardName: strategyCard?.name }}
                      />
                    }
                    infoContent={
                      <FormattedDescription
                        description={strategyCard?.primary}
                      />
                    }
                  >
                    <FormattedMessage
                      id="mhqGMn"
                      description="The main ability for a strategy card."
                      defaultMessage="Primary"
                    />
                  </InfoRow>
                ) : (
                  <InfoRow
                    infoTitle={
                      <FormattedMessage
                        id="RnB2IL"
                        description="The secondary ability for a strategy card, including the card name."
                        defaultMessage="{cardName} Secondary"
                        values={{ cardName: strategyCard?.name }}
                      />
                    }
                    infoContent={
                      <FormattedDescription
                        description={strategyCard?.secondary}
                      />
                    }
                  >
                    <FormattedMessage
                      id="PBW6vs"
                      description="The alternate ability for a strategy card."
                      defaultMessage="Secondary"
                    />
                  </InfoRow>
                )
              }
            />
            <React.Fragment>
              <Conditional appSection="TECHS">
                <TechResearchSection
                  factionId={factionId}
                  numTechs={numTechs}
                  hideWrapper
                />
              </Conditional>
              {isActive ? (
                <React.Fragment>
                  <LabeledLine
                    leftLabel={
                      <InfoRow
                        infoTitle={
                          <FormattedMessage
                            id="RnB2IL"
                            description="The secondary ability for a strategy card, including the card name."
                            defaultMessage="{cardName} Secondary"
                            values={{ cardName: strategyCard?.name }}
                          />
                        }
                        infoContent={
                          <FormattedDescription
                            description={strategyCard?.secondary}
                          />
                        }
                      >
                        <FormattedMessage
                          id="PBW6vs"
                          description="The alternate ability for a strategy card."
                          defaultMessage="Secondary"
                        />
                      </InfoRow>
                    }
                  />
                  <SecondaryCheck
                    activeFactionId={factionId}
                    primaryCompleted={primaryCompleted}
                    orderedFactionIds={orderedFactionIds}
                  />
                </React.Fragment>
              ) : null}
            </React.Fragment>
          </div>
        ) : null;
      }
      return (
        <div className="flexColumn largeFont" style={{ ...style, gap: rem(4) }}>
          {factionId !== "Nekro Virus" ? (
            <div className="flexColumn" style={{ gap: rem(4), width: "100%" }}>
              <LabeledLine
                leftLabel={
                  <InfoRow
                    infoTitle={
                      <FormattedMessage
                        id="fwxVVe"
                        description="The main ability for a strategy card, including the card name."
                        defaultMessage="{cardName} Primary"
                        values={{ cardName: strategyCard?.name }}
                      />
                    }
                    infoContent={
                      <FormattedDescription
                        description={strategyCard?.primary}
                      />
                    }
                  >
                    <FormattedMessage
                      id="mhqGMn"
                      description="The main ability for a strategy card."
                      defaultMessage="Primary"
                    />
                  </InfoRow>
                }
                rightLabel={
                  <Toggle
                    selected={primaryCompleted}
                    toggleFn={() =>
                      dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted))
                    }
                  >
                    <FormattedMessage
                      id="9F+GVy"
                      description="Text on a button for marking something completed."
                      defaultMessage="Done"
                    />
                  </Toggle>
                }
              />
              {isTV ? (
                // TV: the research control sits right under the line; the
                // active player is already the turn window.
                <Conditional appSection="TECHS">
                  <div className={styles.TvResearch}>
                    <TechResearchSection
                      factionId={factionId}
                      numTechs={2}
                      hideWrapper
                      phone
                    />
                  </div>
                </Conditional>
              ) : (
                <StrategicActions.Technology.Primary factionId={factionId} />
              )}
            </div>
          ) : null}
          <div className="flexColumn" style={{ gap: rem(4), width: "100%" }}>
            <LabeledLine
              leftLabel={
                <InfoRow
                  infoTitle={
                    <FormattedMessage
                      id="RnB2IL"
                      description="The secondary ability for a strategy card, including the card name."
                      defaultMessage="{cardName} Secondary"
                      values={{ cardName: strategyCard?.name }}
                    />
                  }
                  infoContent={
                    <FormattedDescription
                      description={strategyCard?.secondary}
                    />
                  }
                >
                  <FormattedMessage
                    id="PBW6vs"
                    description="The alternate ability for a strategy card."
                    defaultMessage="Secondary"
                  />
                </InfoRow>
              }
            />
            {isTV ? (
              // TV: one cell per player, with their research in the cell.
              <SecondaryRows
                factionIds={orderedFactionIds.filter((id) => id !== factionId)}
                primaryCompleted={primaryCompleted}
                columns={3}
                extra={(id) => <TechSecondaryResearch factionId={id} />}
              />
            ) : (
              <>
                <StrategicActions.Technology.AllSecondaries
                  activeFactionId={factionId}
                />
                <SecondaryCheck
                  activeFactionId={factionId}
                  primaryCompleted={primaryCompleted}
                  orderedFactionIds={orderedFactionIds}
                />
              </>
            )}
          </div>
        </div>
      );
    case "Politics": {
      const strategyCard = strategyCards.Politics;
      return (
        <div
          className="flexColumn"
          style={{ gap: rem(4), width: "100%", ...style }}
        >
          <React.Fragment>
            <LabeledLine
              leftLabel={
                <InfoRow
                  infoTitle={
                    <FormattedMessage
                      id="fwxVVe"
                      description="The main ability for a strategy card, including the card name."
                      defaultMessage="{cardName} Primary"
                      values={{ cardName: strategyCard?.name }}
                    />
                  }
                  infoContent={
                    <FormattedDescription description={strategyCard?.primary} />
                  }
                >
                  <FormattedMessage
                    id="mhqGMn"
                    description="The main ability for a strategy card."
                    defaultMessage="Primary"
                  />
                </InfoRow>
              }
              rightLabel={
                <Toggle
                  selected={primaryCompleted}
                  toggleFn={() =>
                    dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted))
                  }
                >
                  <FormattedMessage
                    id="9F+GVy"
                    description="Text on a button for marking something completed."
                    defaultMessage="Done"
                  />
                </Toggle>
              }
            />
            <StrategicActions.Politics.Primary />
          </React.Fragment>
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <SecondaryCheck
            activeFactionId={factionId}
            primaryCompleted={primaryCompleted}
            orderedFactionIds={orderedFactionIds}
          />
        </div>
      );
    }
    case "Diplomacy": {
      const strategyCard = strategyCards.Diplomacy;
      return (
        <div className="flexColumn largeFont" style={{ ...style }}>
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="fwxVVe"
                    description="The main ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Primary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.primary} />
                }
              >
                <FormattedMessage
                  id="mhqGMn"
                  description="The main ability for a strategy card."
                  defaultMessage="Primary"
                />
              </InfoRow>
            }
            rightLabel={
              <Toggle
                selected={primaryCompleted}
                toggleFn={() => {
                  dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted));
                }}
              >
                <FormattedMessage
                  id="9F+GVy"
                  description="Text on a button for marking something completed."
                  defaultMessage="Done"
                />
              </Toggle>
            }
          />
          <StrategicActions.Diplomacy.Primary factionId={factionId} />
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <StrategicActions.Diplomacy.AllSecondaries
            activeFactionId={factionId}
          />
          <SecondaryCheck
            activeFactionId={factionId}
            primaryCompleted={primaryCompleted}
            orderedFactionIds={orderedFactionIds}
          />
        </div>
      );
    }
    case "Noctis": {
      const strategyCard = strategyCards.Noctis;
      return (
        <div className="flexColumn largeFont" style={{ ...style }}>
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="fwxVVe"
                    description="The main ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Primary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.primary} />
                }
              >
                <FormattedMessage
                  id="mhqGMn"
                  description="The main ability for a strategy card."
                  defaultMessage="Primary"
                />
              </InfoRow>
            }
            rightLabel={
              <Toggle
                selected={primaryCompleted}
                toggleFn={() => {
                  dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted));
                }}
              >
                <FormattedMessage
                  id="9F+GVy"
                  description="Text on a button for marking something completed."
                  defaultMessage="Done"
                />
              </Toggle>
            }
          />
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <StrategicActions.Noctis.AllSecondaries activeFactionId={factionId} />
        </div>
      );
    }
    case "Tyrannus": {
      const strategyCard = strategyCards.Tyrannus;
      return (
        <div className="flexColumn largeFont" style={{ ...style }}>
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="fwxVVe"
                    description="The main ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Primary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.primary} />
                }
              >
                <FormattedMessage
                  id="mhqGMn"
                  description="The main ability for a strategy card."
                  defaultMessage="Primary"
                />
              </InfoRow>
            }
            rightLabel={
              <Toggle
                selected={primaryCompleted}
                toggleFn={() => {
                  dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted));
                }}
              >
                <FormattedMessage
                  id="9F+GVy"
                  description="Text on a button for marking something completed."
                  defaultMessage="Done"
                />
              </Toggle>
            }
          />
          <StrategicActions.Tyrannus.Primary />
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <SecondaryCheck
            activeFactionId={factionId}
            primaryCompleted={primaryCompleted}
            orderedFactionIds={orderedFactionIds}
          />
        </div>
      );
    }
    case "Magus": {
      const strategyCard = strategyCards.Magus;
      return (
        <div className="flexColumn largeFont" style={{ ...style }}>
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="fwxVVe"
                    description="The main ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Primary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.primary} />
                }
              >
                <FormattedMessage
                  id="mhqGMn"
                  description="The main ability for a strategy card."
                  defaultMessage="Primary"
                />
              </InfoRow>
            }
            rightLabel={
              <Toggle
                selected={primaryCompleted}
                toggleFn={() => {
                  dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted));
                }}
              >
                <FormattedMessage
                  id="9F+GVy"
                  description="Text on a button for marking something completed."
                  defaultMessage="Done"
                />
              </Toggle>
            }
          />
          <StrategicActions.Magus.Primary factionId={factionId} />
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <StrategicActions.Magus.AllSecondaries activeFactionId={factionId} />
        </div>
      );
    }
    case "Calamitas": {
      const strategyCard = strategyCards.Calamitas;
      return (
        <div className="flexColumn largeFont" style={{ ...style }}>
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="fwxVVe"
                    description="The main ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Primary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.primary} />
                }
              >
                <FormattedMessage
                  id="mhqGMn"
                  description="The main ability for a strategy card."
                  defaultMessage="Primary"
                />
              </InfoRow>
            }
            rightLabel={
              <Toggle
                selected={primaryCompleted}
                toggleFn={() => {
                  dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted));
                }}
              >
                <FormattedMessage
                  id="9F+GVy"
                  description="Text on a button for marking something completed."
                  defaultMessage="Done"
                />
              </Toggle>
            }
          />
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <StrategicActions.Calamitas.AllSecondaries
            activeFactionId={factionId}
          />
        </div>
      );
    }
    case "Leadership":
    case "Lux": {
      const strategyCard = strategyCards[selectedAction];
      return (
        <div className="flexColumn largeFont" style={{ ...style }}>
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="fwxVVe"
                    description="The main ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Primary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.primary} />
                }
              >
                <FormattedMessage
                  id="mhqGMn"
                  description="The main ability for a strategy card."
                  defaultMessage="Primary"
                />
              </InfoRow>
            }
            rightLabel={
              <Toggle
                selected={primaryCompleted}
                toggleFn={() => {
                  dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted));
                }}
              >
                <FormattedMessage
                  id="9F+GVy"
                  description="Text on a button for marking something completed."
                  defaultMessage="Done"
                />
              </Toggle>
            }
          />
          <StrategicActions.Leadership.Primary factionId={factionId} />
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <StrategicActions.Leadership.AllSecondaries
            activeFactionId={factionId}
          />
          <SecondaryCheck
            activeFactionId={factionId}
            primaryCompleted={primaryCompleted}
            orderedFactionIds={orderedFactionIds}
          />
        </div>
      );
    }
    case "Construction":
    case "Trade":
    case "Civitas":
    case "Amicus": {
      const strategyCard = strategyCards[selectedAction];
      return (
        <div className="flexColumn" style={{ width: "100%" }}>
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="fwxVVe"
                    description="The main ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Primary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.primary} />
                }
              >
                <FormattedMessage
                  id="mhqGMn"
                  description="The main ability for a strategy card."
                  defaultMessage="Primary"
                />
              </InfoRow>
            }
            rightLabel={
              <Toggle
                selected={primaryCompleted}
                toggleFn={() =>
                  dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted))
                }
              >
                <FormattedMessage
                  id="9F+GVy"
                  description="Text on a button for marking something completed."
                  defaultMessage="Done"
                />
              </Toggle>
            }
          />
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <SecondaryCheck
            activeFactionId={factionId}
            primaryCompleted={primaryCompleted}
            orderedFactionIds={orderedFactionIds}
          />
        </div>
      );
    }
    case "Warfare": {
      const strategyCard = strategyCards.Warfare;
      return (
        <div
          className="flexColumn"
          style={{ gap: rem(4), width: "100%", ...style }}
        >
          <React.Fragment>
            <LabeledLine
              leftLabel={
                <InfoRow
                  infoTitle={
                    <FormattedMessage
                      id="fwxVVe"
                      description="The main ability for a strategy card, including the card name."
                      defaultMessage="{cardName} Primary"
                      values={{ cardName: strategyCard?.name }}
                    />
                  }
                  infoContent={
                    <FormattedDescription description={strategyCard?.primary} />
                  }
                >
                  <FormattedMessage
                    id="mhqGMn"
                    description="The main ability for a strategy card."
                    defaultMessage="Primary"
                  />
                </InfoRow>
              }
              rightLabel={
                <Toggle
                  selected={primaryCompleted}
                  toggleFn={() =>
                    dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted))
                  }
                >
                  <FormattedMessage
                    id="9F+GVy"
                    description="Text on a button for marking something completed."
                    defaultMessage="Done"
                  />
                </Toggle>
              }
            />
            <div></div>
            <StrategicActions.Warfare.Primary factionId={factionId} />
          </React.Fragment>
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <SecondaryCheck
            activeFactionId={factionId}
            primaryCompleted={primaryCompleted}
            orderedFactionIds={orderedFactionIds}
          />
        </div>
      );
    }
    case "Aeterna": {
      const strategyCard = strategyCards.Aeterna;
      return (
        <div
          className="flexColumn largeFont"
          style={{ width: "100%", ...style }}
        >
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="fwxVVe"
                    description="The main ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Primary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.primary} />
                }
              >
                <FormattedMessage
                  id="mhqGMn"
                  description="The main ability for a strategy card."
                  defaultMessage="Primary"
                />
              </InfoRow>
            }
            rightLabel={
              <Toggle
                selected={primaryCompleted}
                toggleFn={() =>
                  dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted))
                }
              >
                <FormattedMessage
                  id="9F+GVy"
                  description="Text on a button for marking something completed."
                  defaultMessage="Done"
                />
              </Toggle>
            }
          />
          <StrategicActions.Aeterna.Primary factionId={factionId} />
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <StrategicActions.Aeterna.AllSecondaries
            activeFactionId={factionId}
          />
          <SecondaryCheck
            activeFactionId={factionId}
            primaryCompleted={primaryCompleted}
            orderedFactionIds={orderedFactionIds}
          />
        </div>
      );
    }
    case "Imperial": {
      const strategyCard = strategyCards.Imperial;
      return (
        <div
          className="flexColumn largeFont"
          style={{ width: "100%", ...style }}
        >
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="fwxVVe"
                    description="The main ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Primary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.primary} />
                }
              >
                <FormattedMessage
                  id="mhqGMn"
                  description="The main ability for a strategy card."
                  defaultMessage="Primary"
                />
              </InfoRow>
            }
            rightLabel={
              <Toggle
                selected={primaryCompleted}
                toggleFn={() =>
                  dataUpdate(Events.MarkPrimaryEvent(!primaryCompleted))
                }
              >
                <FormattedMessage
                  id="9F+GVy"
                  description="Text on a button for marking something completed."
                  defaultMessage="Done"
                />
              </Toggle>
            }
          />
          <StrategicActions.Imperial.Primary factionId={factionId} />
          <LabeledLine
            leftLabel={
              <InfoRow
                infoTitle={
                  <FormattedMessage
                    id="RnB2IL"
                    description="The secondary ability for a strategy card, including the card name."
                    defaultMessage="{cardName} Secondary"
                    values={{ cardName: strategyCard?.name }}
                  />
                }
                infoContent={
                  <FormattedDescription description={strategyCard?.secondary} />
                }
              >
                <FormattedMessage
                  id="PBW6vs"
                  description="The alternate ability for a strategy card."
                  defaultMessage="Secondary"
                />
              </InfoRow>
            }
          />
          <SecondaryCheck
            activeFactionId={factionId}
            primaryCompleted={primaryCompleted}
            orderedFactionIds={orderedFactionIds}
          />
        </div>
      );
    }
    case "Component":
      return <ComponentAction factionId={factionId} style={style} />;
    case "Pass":
      let hasProveEndurance = false;
      scoredActionPhaseObjectives.forEach((objective) => {
        if (objective === "Prove Endurance") {
          hasProveEndurance = true;
        }
      });
      function canProveEndurance() {
        if (hasProveEndurance) {
          return true;
        }
        if (!lastFaction()) {
          return false;
        }
        const proveEndurance = (objectives ?? {})["Prove Endurance"];
        if (!proveEndurance) {
          return false;
        }
        const scorers = proveEndurance.scorers ?? [];
        if (scorers.includes(factionId)) {
          return false;
        }
        if (proveEndurance.type === "SECRET" && scorers.length !== 0) {
          return false;
        }
        return true;
      }
      return (
        <div className="flexColumn largeFont">
          <div className="flexRow" style={{ width: "100%" }}>
            <Faunus factionId={factionId} />
          </div>
          {!canProveEndurance() ? null : (
            <div
              className="flexRow"
              style={{
                justifyContent: "center",
                paddingTop: rem(12),
                width: "100%",
                whiteSpace: "nowrap",
              }}
            >
              <FormattedMessage
                id="Objectives.Prove Endurance.Title"
                defaultMessage="Prove Endurance"
                description="Title of Objective: Prove Endurance"
              />
              :
              <FactionCircle
                key={factionId}
                blur
                borderColor={factionColor.border}
                factionId={factionId}
                onClick={
                  viewOnly
                    ? undefined
                    : () => {
                        if (!gameId) {
                          return;
                        }
                        if (hasProveEndurance) {
                          dataUpdate(
                            Events.UnscoreObjectiveEvent(
                              factionId,
                              "Prove Endurance",
                            ),
                          );
                        } else {
                          dataUpdate(
                            Events.ScoreObjectiveEvent(
                              factionId,
                              "Prove Endurance",
                            ),
                          );
                        }
                      }
                }
                size={52}
                tag={
                  <div
                    className="flexRow largeFont"
                    style={{
                      width: "100%",
                      height: "100%",
                      color: hasProveEndurance ? "green" : "red",
                    }}
                  >
                    {hasProveEndurance ? (
                      <div
                        className="symbol"
                        style={{
                          fontSize: rem(18),
                          lineHeight: rem(18),
                        }}
                      >
                        ✓
                      </div>
                    ) : (
                      <div
                        className="flexRow"
                        style={{
                          width: "80%",
                          height: "80%",
                        }}
                      >
                        <SymbolX color="red" />
                      </div>
                    )}
                  </div>
                }
                tagBorderColor={hasProveEndurance ? "green" : "red"}
              />
            </div>
          )}
        </div>
      );
    case "Tactical":
      const scorableObjectives = Object.values(objectives).filter(
        (objective) => {
          const scorers = objective.scorers ?? [];
          if (scorers.includes(factionId)) {
            return false;
          }
          if (scoredObjectives.includes(objective.id)) {
            return false;
          }
          if (
            objective.id === "Become a Martyr" ||
            objective.id === "Prove Endurance"
          ) {
            return false;
          }
          if (objective.type === "OTHER") {
            return false;
          }
          if (objective.type === "SECRET" && scorers.length > 0) {
            return false;
          }
          return objective.phase === "ACTION";
        },
      );
      return (
        <TacticalAction
          activeFactionId={factionId}
          claimablePlanets={claimablePlanets}
          conqueredPlanets={claimedPlanets}
          scorableObjectives={scorableObjectives}
          scoredObjectives={scoredActionPhaseObjectives}
          // style={style}
        />
      );
  }
  return null;
}

export function NextPlayerButtons({
  activeFactionId,
  compact,
}: {
  activeFactionId: FactionId;
  // The phone dock: a shorter Take Another Action label for its narrow key.
  compact?: boolean;
}) {
  const dataUpdate = useDataUpdate();
  const newSpeaker = useNewSpeaker();
  const selectedAction = useSelectedAction();
  const viewOnly = useViewOnly();
  const colors = useFactionColors(activeFactionId);

  if (!selectedAction) {
    return (
      <div className="flexColumn">
        <div className="flexRow" style={{ gap: rem(8) }}>
          <button
            onClick={() => dataUpdate(Events.EndTurnEvent({ skipTurn: true }))}
            className={`${styles.EndTurnButton} outline`}
            data-part="end-turn"
            disabled={viewOnly}
            style={{ fontSize: "1rem" }}
          >
            <FormattedMessage
              id="EfG8OO"
              description="Text on a button that will skip a player's turn."
              defaultMessage="Skip Turn"
            />
          </button>
        </div>
      </div>
    );
  }

  if (selectedAction === "Politics" && !newSpeaker) {
    return null;
  }

  return (
    <div className={`flexColumn ${styles.EndRow}`}>
      <div
        className={`flexRow ${styles.NextRow}`}
        style={{ gap: rem(12) }}
        data-part="next-row"
      >
        <button
          onClick={() => dataUpdate(Events.EndTurnEvent({}))}
          className={`${styles.EndTurnButton} primary`}
          data-part="end-turn"
          disabled={viewOnly}
          style={{ "--edge-color": colors.color } as CSSProperties}
        >
          <FormattedMessage
            id="NxpzKH"
            description="Text on a button that will end the player's turn."
            defaultMessage="End Turn"
          />
        </button>
        {selectedAction !== "Pass" ? (
          <button
            onClick={() =>
              dataUpdate(Events.EndTurnEvent({ samePlayer: true }))
            }
            data-part="another-action"
            disabled={viewOnly}
            style={{ fontSize: rem(18), padding: `${rem(8)} ${rem(14)}` }}
          >
            {compact ? (
              <FormattedMessage
                id="neonAnotherShort"
                description="Short text on a narrow button that lets the player take another action."
                defaultMessage="Another Action"
              />
            ) : (
              <FormattedMessage
                id="5ChhqO"
                description="Text on a button that will let the player take another action."
                defaultMessage="Take Another Action"
              />
            )}
          </button>
        ) : null}
      </div>
      <PuppetsOnAString activeFactionId={activeFactionId} />
    </div>
  );
}

export function PuppetsOnAString({
  activeFactionId,
}: {
  activeFactionId: FactionId;
}) {
  const dataUpdate = useDataUpdate();
  const passedFactions = usePassedFactionIds().filter(
    (factionId) => factionId !== activeFactionId,
  );
  const puppets = useActionCard("Puppets on a String");

  if (!puppets || passedFactions.length === 0) {
    return null;
  }
  return (
    <LabeledDiv
      label={
        <InfoRow infoTitle={puppets.name} infoContent={puppets.description}>
          Puppets on a String
        </InfoRow>
      }
      style={{ width: "min-content" }}
      innerStyle={{
        flexDirection: "row",
        gap: rem(2),
        justifyContent: "center",
      }}
    >
      {passedFactions.map((factionId) => {
        return (
          <button
            key={factionId}
            style={{ borderRadius: "100%", padding: rem(2) }}
            onClick={() =>
              dataUpdate(Events.EndTurnEvent({ jumpToPlayer: factionId }))
            }
          >
            <FactionComponents.Icon factionId={factionId} size={20} />
          </button>
        );
      })}
    </LabeledDiv>
  );
}

interface ActivePlayerColumnProps {
  activeFactionId: FactionId;
  onDeckFactionId: Optional<FactionId>;
}

function ActivePlayerColumn({
  activeFactionId,
  onDeckFactionId,
}: ActivePlayerColumnProps) {
  const activeCombat = useActiveCombat();
  const allSecondariesCompleted = useAllSecondariesCompleted();
  const dataUpdate = useDataUpdate();
  const intl = useIntl();
  const primaryCompleted = usePrimaryCompleted();
  const viewOnly = useViewOnly();
  const turnTime = useDisplayedTurnTime();

  const primaryRef = useRef<HTMLDivElement>(null);

  const factionTimer = (
    <FactionTimer
      active={(!primaryCompleted || allSecondariesCompleted) && !activeCombat}
      factionId={activeFactionId}
      hideHours
      style={
        turnTime
          ? { fontSize: rem(15), fontWeight: 700 }
          : { fontSize: rem(48), fontWeight: 700 }
      }
    />
  );

  return (
    <div className={styles.ActivePlayerColumn}>
      <SwitchTransition>
        <CSSTransition
          key={activeFactionId}
          timeout={120}
          classNames="fade"
          nodeRef={primaryRef}
        >
          <div ref={primaryRef} className={styles.FrameWrapper}>
            <ActiveFrame
              factionId={activeFactionId}
              time={
                turnTime ? (
                  <TimerDisplay
                    time={turnTime.time}
                    hideHours
                    style={{
                      fontSize: rem(48),
                      fontWeight: 700,
                      color: turnTime.color,
                      transition: "color 300ms",
                    }}
                  />
                ) : (
                  factionTimer
                )
              }
              subTime={turnTime ? factionTimer : undefined}
            >
              <div className={styles.PromissoryMenu}>
                <PromissoryMenu factionId={activeFactionId} />
              </div>
              <FactionActions factionId={activeFactionId} />
              <AdditionalActions factionId={activeFactionId} />
              <Card label="End of Turn" style={{ width: "100%" }}>
                <ExpeditionSelector factionId={activeFactionId} />
              </Card>
              <div className={styles.TurnRow}>
                <NextPlayerButtons activeFactionId={activeFactionId} />
                {onDeckFactionId ? (
                  <OnDeck factionId={onDeckFactionId} />
                ) : null}
              </div>
            </ActiveFrame>
          </div>
        </CSSTransition>
      </SwitchTransition>
      <LockedButtons
        unlocked={!activeFactionId}
        style={{ marginTop: rem(12) }}
        buttons={[
          {
            text: intl.formatMessage(
              {
                id: "8/h2ME",
                defaultMessage: "Advance to {phase} Phase",
                description:
                  "Text on a button that will advance the game to a specific phase.",
              },
              { phase: phaseString("STATUS", intl) },
            ),
            onClick: () => {
              dataUpdate(Events.AdvancePhaseEvent());
            },
            primary: true,
            style: { fontSize: rem(24) },
          },
        ]}
        viewOnly={viewOnly}
      />
    </div>
  );
}

// "Next" in the turn row: whose turn it is after this one.
function OnDeck({ factionId }: { factionId: FactionId }) {
  const colors = useFactionColors(factionId);
  return (
    <div className={styles.OnDeck}>
      <FormattedMessage
        id="S0vXJt"
        description="Label showing that the specific player is up next."
        defaultMessage="On Deck"
      />
      <FactionIcon factionId={factionId} size={22} />
      <span
        style={{
          color: colors.color,
          fontFamily: "var(--main-font)",
          fontWeight: 700,
          fontSize: rem(22),
        }}
      >
        <FactionComponents.Name factionId={factionId} />
      </span>
    </div>
  );
}

type CardWithFaction = StrategyCard & { faction: FactionId };

// Initiative order: one block per player, in turn order. Turn order follows a
// player's lowest card, which sortStrategyCards already puts first. In 3-4
// player games the block holds both of that player's cards.
export function StrategyCardColumn({
  activeFactionId,
  inline = false,
}: {
  activeFactionId: Optional<FactionId>;
  // Show at any width, in the flow of the page (the phone faction page).
  inline?: boolean;
}) {
  const strategyCards = useStrategyCards();
  const numFactions = useNumFactions();

  const orderedStrategyCards = sortStrategyCards(Object.values(strategyCards));

  const cardsByFaction: Partial<Record<FactionId, CardWithFaction[]>> = {};
  orderedStrategyCards.forEach((card) => {
    const faction = card.faction;
    if (!faction) {
      return;
    }
    if (!cardsByFaction[faction]) {
      cardsByFaction[faction] = [];
    }
    cardsByFaction[faction]?.push({ ...card, faction });
  });

  return (
    <div
      className={`${styles.LeftColumn} ${inline ? styles.Inline : ""}`}
      data-part="left-column"
    >
      <span className="nf" aria-hidden>
        <i />
      </span>
      <h3 className={`${styles.ColumnHeading} nfTab`}>
        <FormattedMessage
          id="09baik"
          description="An ordering of factions based on initiative."
          defaultMessage="Initiative Order"
        />
      </h3>
      {Object.values(cardsByFaction).map((cards) => {
        const first = cards[0];
        if (!first) {
          return null;
        }
        return (
          <InitiativeBlock
            key={first.id}
            cards={cards}
            compact={numFactions > 6}
            isActive={first.faction === activeFactionId}
          />
        );
      })}
    </div>
  );
}

function InitiativeBlock({
  cards,
  compact,
  isActive,
}: {
  cards: CardWithFaction[];
  compact: boolean;
  isActive: boolean;
}) {
  const factionId = cards[0]?.faction as FactionId;
  const colors = useFactionColors(factionId);
  const isPassed = useIsFactionPassed(factionId);

  return (
    <div
      className={`${styles.InitiativeBlock} ${isActive ? styles.active : ""} ${
        isPassed ? styles.passed : ""
      } ${compact ? styles.compact : ""}`}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <div className={styles.InitiativeBody}>
        <div className={styles.InitiativeFaction}>
          <FactionIcon factionId={factionId} size={compact ? 20 : 22} />
          <FactionLabel factionId={factionId} />
        </div>
        {cards.map((card) => {
          const used = !!card.used;
          return (
            <div
              key={card.id}
              className={`${styles.InitiativeCard} ${used ? styles.used : ""}`}
            >
              <StrategyCardMini
                number={strategyCardNumber(card)}
                height={compact ? 24 : 28}
                played={used}
              />
              <span className={styles.CardName}>{card.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ActionPhase() {
  useCombatHelperAutoOpen();
  const dataUpdate = useDataUpdate();
  const intl = useIntl();
  const viewOnly = useViewOnly();

  const activeFactionId = useActiveFactionId();
  const onDeckFactionId = useOnDeckFactionId();
  const isTV = useIsTV();

  const complete = (
    <div
      className="flexColumn"
      style={isTV ? undefined : { height: `calc(100dvh - ${rem(180)})` }}
    >
      <div
        className="flexRow"
        style={{
          fontSize: rem(28),
          textAlign: "center",
          width: "100%",
        }}
      >
        <FormattedMessage
          id="Gns4AS"
          description="Text showing that the current phase is complete"
          defaultMessage="{phase} Phase Complete"
          values={{ phase: phaseString("ACTION", intl) }}
        />
      </div>
      <UnpassSection />
      <LockedButtons
        unlocked={true}
        buttons={[
          {
            text: intl.formatMessage(
              {
                id: "8/h2ME",
                defaultMessage: "Advance to {phase} Phase",
                description:
                  "Text on a button that will advance the game to a specific phase.",
              },
              { phase: phaseString("STATUS", intl) },
            ),
            onClick: () => {
              dataUpdate(Events.AdvancePhaseEvent());
            },
            primary: true,
            style: { fontSize: rem(32) },
          },
        ]}
        viewOnly={viewOnly}
      />
    </div>
  );

  if (isTV) {
    return (
      <TvActionPhase
        activeFactionId={activeFactionId}
        onDeckFactionId={onDeckFactionId}
        complete={complete}
      />
    );
  }

  return (
    <>
      <StrategyCardColumn activeFactionId={activeFactionId} />
      {activeFactionId ? (
        <ActivePlayerColumn
          activeFactionId={activeFactionId}
          onDeckFactionId={onDeckFactionId}
        />
      ) : (
        complete
      )}
    </>
  );
}

function UnpassSection() {
  const dataUpdate = useDataUpdate();
  const ralNel = useFaction("Ral Nel Consortium");
  const ralNelLeader = useLeader("Director Nel");

  if (!ralNel || !ralNelLeader) {
    return null;
  }

  if (ralNelLeader.state !== "readied") {
    return null;
  }

  return (
    <LabeledDiv
      label={<FactionComponents.Name factionId={ralNel.id} />}
      borderColor={getFactionBorder(ralNel)}
      color={getFactionColor(ralNel)}
      style={{ width: "min-content" }}
    >
      <button
        onClick={() => dataUpdate(Events.UnpassEvent("Ral Nel Consortium"))}
      >
        Use Hero to Unpass
      </button>
    </LabeledDiv>
  );
}
