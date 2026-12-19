import HeroMark from "../../../../../../../src/components/HeroMark/HeroMark";
import React, { CSSProperties, ReactNode, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { FactionCard } from "../../../../../../../src/components/Card/Card";
import Reminder, {
  ReminderType,
} from "../../../../../../../src/components/Card/Reminder";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import FactionComponents from "../../../../../../../src/components/FactionComponents/FactionComponents";
import IconDiv from "../../../../../../../src/components/LabeledDiv/IconDiv";
import LabeledDiv from "../../../../../../../src/components/LabeledDiv/LabeledDiv";
import ObjectiveCard from "../../../../../../../src/components/ObjectiveRow/ObjectiveCard";
import ObjectiveSelectHoverMenu, {
  sortObjectivesByName,
} from "../../../../../../../src/components/ObjectiveSelectHoverMenu/ObjectiveSelectHoverMenu";
import { Selector } from "../../../../../../../src/components/Selector/Selector";
import VPTrack from "../../../../../../../src/components/VPTrack/VPTrack";
import TechResearchSection from "../../../../../../../src/components/TechResearchSection/TechResearchSection";
import TechSelectHoverMenu from "../../../../../../../src/components/TechSelectHoverMenu/TechSelectHoverMenu";
import {
  useActionLog,
  useAgenda,
  useCurrentTurn,
  useLeaders,
  useOptions,
  usePlanets,
  useRelics,
  useStrategyCards,
  useTech,
  useTechs,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useAllFactionColors,
  useFactionDisplayNameObject,
  useFactionColors,
  useFactionTechs,
  useFactions,
} from "../../../../../../../src/context/factionDataHooks";
import { useObjectives } from "../../../../../../../src/context/objectiveDataHooks";
import {
  useAgendaUnlocked,
  useSpeaker,
  useTyrant,
} from "../../../../../../../src/context/stateDataHooks";
import {
  useFactionsWithTech,
  useTechState,
} from "../../../../../../../src/context/techDataHooks";
import { ClientOnlyHoverMenu } from "../../../../../../../src/HoverMenu";
import { LockedButtons } from "../../../../../../../src/LockedButton";
import { TechRow } from "../../../../../../../src/TechRow";
import {
  getLogEntries,
  getPlayedRelic,
  getReplacedTechs,
  getResearchedTechs,
} from "../../../../../../../src/util/actionLog";
import { getCurrentTurnLogEntries } from "../../../../../../../src/util/api/actionLog";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { hasTech } from "../../../../../../../src/util/api/techs";
import {
  convertToFactionColor,
  hasLeader,
} from "../../../../../../../src/util/factions";
import { getInitiativeForFaction } from "../../../../../../../src/util/helpers";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";
import {
  objectiveTypeString,
  phaseString,
} from "../../../../../../../src/util/strings";
import { ActionLog } from "../../../../../../../src/util/types/types";
import {
  objectEntries,
  objectKeys,
  rem,
} from "../../../../../../../src/util/util";
import styles from "./StatusPhase.module.scss";
import { useCompleteOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";

// Cleanup groups: framed windows on tablet/TV (large); on the phone, where
// they sit inside the steps window, a heading over hairline rows instead.
function CleanupGroup({
  large,
  label,
  children,
}: {
  large: boolean;
  label: Exclude<ReactNode, null | undefined>;
  children: ReactNode;
}) {
  if (large) {
    return <LabeledDiv label={label}>{children}</LabeledDiv>;
  }
  return (
    <section className={styles.PhoneGroup}>
      <h3 className={styles.PhoneGroupTitle}>{label}</h3>
      {children}
    </section>
  );
}

function CleanupBucket({
  large,
  label,
  children,
}: {
  large: boolean;
  label: string;
  children: ReactNode;
}) {
  if (large) {
    return <LabeledDiv label={label}>{children}</LabeledDiv>;
  }
  return (
    <div className={styles.PhoneBucket}>
      <span className={styles.PhoneBucketNum}>{label}</span>
      {children}
    </div>
  );
}

function CommandTokenGains({ large = false }: { large?: boolean }) {
  const factionsWithHyper = useFactionsWithTech("Hyper Metabolism");
  const hyperState = useTechState("Hyper Metabolism");
  const strategyCards = useStrategyCards();

  const orderedStrategyCards = sortStrategyCards(
    Object.values(strategyCards).filter((card) => card.faction),
  );
  const filteredStrategyCards = orderedStrategyCards.filter((card, index) => {
    return (
      card.faction &&
      orderedStrategyCards.findIndex(
        (othercard) => card.faction === othercard.faction,
      ) === index
    );
  });

  const numberOfCommandTokens: {
    2: FactionId[];
    3: FactionId[];
    4: FactionId[];
  } = { 2: [], 3: [], 4: [] };
  Object.values(filteredStrategyCards).forEach((card) => {
    const factionId = card.faction;
    if (!factionId) {
      return;
    }
    let number: 2 | 3 | 4 = 2;
    if (factionId === "Federation of Sol") {
      if (factionsWithHyper.has(factionId) && hyperState !== "purged") {
        number = 4;
      } else {
        number = 3;
      }
    } else if (factionsWithHyper.has(factionId) && hyperState !== "purged") {
      number = 3;
    }
    numberOfCommandTokens[number].push(factionId);
  });

  return (
    <CleanupGroup
      large={large}
      label={
        <FormattedMessage
          id="8OswCT"
          description="Text telling the players to gain command tokens and redistribute."
          defaultMessage="Gain Command Tokens and Redistribute"
        />
      }
    >
      <div
        className={large ? "flexRow" : styles.PhoneBuckets}
        style={{
          justifyContent: "flex-start",
          alignItems: "stretch",
          paddingTop: rem(2),
        }}
      >
        {objectEntries(numberOfCommandTokens).map(([number, localFactions]) => {
          if (localFactions.length === 0) {
            return null;
          }
          return (
            <div
              key={number}
              className="flexColumn"
              style={{ alignItems: "flex-start" }}
            >
              <CleanupBucket large={large} label={`${number}`}>
                <div
                  className="flexRow"
                  style={{
                    flexWrap: "wrap",
                    justifyContent: "flex-start",
                  }}
                >
                  {localFactions.map((factionId) => {
                    return (
                      <div
                        key={factionId}
                        className="flexRow"
                        style={{
                          position: "relative",
                          width: rem(large ? 56 : 32),
                          height: rem(large ? 56 : 32),
                          userSelect: "none",
                        }}
                      >
                        <FactionComponents.Icon
                          factionId={factionId}
                          size="100%"
                        />
                      </div>
                    );
                  })}
                </div>
              </CleanupBucket>
            </div>
          );
        })}
      </div>
    </CleanupGroup>
  );
}

function ActionCardDraws({ large = false }: { large?: boolean }) {
  const factionsWithNeural = useFactionsWithTech("Neural Motivator");
  const neuralState = useTechState("Neural Motivator");
  const strategyCards = useStrategyCards();

  const orderedStrategyCards = sortStrategyCards(
    Object.values(strategyCards).filter((card) => card.faction),
  );
  const filteredStrategyCards = orderedStrategyCards.filter((card, index) => {
    return (
      card.faction &&
      orderedStrategyCards.findIndex(
        (othercard) => card.faction === othercard.faction,
      ) === index
    );
  });
  const numberOfActionCards: {
    1: FactionId[];
    2: FactionId[];
    3: FactionId[];
  } = { 1: [], 2: [], 3: [] };
  Object.values(filteredStrategyCards).forEach((card) => {
    const factionId = card.faction;
    if (!factionId) {
      return;
    }
    let number: 1 | 2 | 3 = 1;
    if (factionsWithNeural.has(factionId) && neuralState !== "purged") {
      number = 2;
    }
    if (factionId === "Yssaril Tribes") {
      number = 3;
    }
    numberOfActionCards[number].push(factionId);
  });

  return (
    <CleanupGroup
      large={large}
      label={
        <FormattedMessage
          id="xtgxwA"
          description="Instruction telling players to draw action cards."
          defaultMessage="Draw Action Cards"
        />
      }
    >
      <div
        className={large ? "flexRow" : styles.PhoneBuckets}
        style={{
          justifyContent: "space-evenly",
          alignItems: "stretch",
          flexWrap: "wrap",
          paddingTop: rem(2),
        }}
      >
        {objectEntries(numberOfActionCards).map(([number, localFactions]) => {
          if (localFactions.length === 0) {
            return null;
          }
          let displayNum = number;
          if (
            number === 3 &&
            localFactions.includes("Yssaril Tribes") &&
            (!factionsWithNeural.has("Yssaril Tribes") ||
              neuralState === "purged")
          ) {
            displayNum = 2;
          }
          return (
            <div
              key={number}
              className="flexColumn"
              style={{
                alignItems: "flex-start",
              }}
            >
              <CleanupBucket
                large={large}
                label={`${displayNum}${number === 3 ? " (Discard 1)" : ""}`}
              >
                <div
                  className="flexRow"
                  style={{ justifyContent: "flex-start" }}
                >
                  {localFactions.map((factionId) => {
                    return (
                      <div
                        key={factionId}
                        className="flexRow"
                        style={{
                          position: "relative",
                          width: rem(large ? 56 : 32),
                          height: rem(large ? 56 : 32),
                          userSelect: "none",
                        }}
                      >
                        <FactionComponents.Icon
                          factionId={factionId}
                          size="100%"
                        />
                      </div>
                    );
                  })}
                </div>
              </CleanupBucket>
            </div>
          );
        })}
      </div>
    </CleanupGroup>
  );
}

function FactionRow({
  factionId,
  current,
  done,
  publicScored,
  secretScored,
  cannot,
  publicNode,
  secretNode,
}: {
  factionId: FactionId;
  current: boolean;
  done: boolean;
  publicScored: boolean;
  secretScored: boolean;
  cannot: boolean;
  publicNode: ReactNode;
  secretNode: ReactNode;
}) {
  const colors = useAllFactionColors();
  const names = useFactionDisplayNameObject(factionId);
  return (
    <div
      className={`${styles.FactionRow} ${current ? styles.rowCurrent : ""} ${
        done ? styles.rowDone : ""
      }`}
      style={{ "--fc": colors[factionId]?.color } as CSSProperties}
    >
      <div className={styles.RowHead} title={names.name}>
        <span className={styles.RowIcon}>
          <FactionComponents.Icon factionId={factionId} size="100%" />
        </span>
        <FactionLabel factionId={factionId} className={styles.RowName} />
        <span className={styles.RowNames}>
          <span className={styles.RowPlayer}>
            {names.playerName || names.shortName}
          </span>
          {names.playerName ? (
            <span className={styles.RowFaction}>{names.shortName}</span>
          ) : null}
          <HeroMark factionId={factionId} />
        </span>
        {/* Always present so the VP track sits at the same x on every row. */}
        <span className={styles.RowCheck} aria-hidden>
          {done ? <>&#x2713;</> : null}
        </span>
        <span className={styles.RowVps}>
          <span className={styles.VpTrack}>
            <VPTrack factionId={factionId} />
          </span>
        </span>
      </div>
      <div
        className={`${styles.RowSlot} ${styles.publicSlot} ${
          publicScored ? styles.slotScored : ""
        } ${cannot ? styles.slotQuiet : ""}`}
      >
        {publicNode}
      </div>
      <div
        className={`${styles.RowSlot} ${styles.secretSlot} ${
          secretScored ? styles.slotScored : ""
        }`}
      >
        {secretNode}
      </div>
    </div>
  );
}

// Phone step 2: who reveals (emblem and names) over the reveal control, as
// a row in the steps window rather than a framed card.
function PhoneRevealRow({
  factionId,
  children,
}: {
  factionId: FactionId;
  children: ReactNode;
}) {
  const colors = useAllFactionColors();
  const names = useFactionDisplayNameObject(factionId);
  return (
    <div
      className={styles.PhoneReveal}
      style={{ "--fc": colors[factionId]?.color } as CSSProperties}
    >
      <div className={styles.RowHead} title={names.name}>
        <span className={styles.RowIcon}>
          <FactionComponents.Icon factionId={factionId} size="100%" />
        </span>
        <span className={styles.PhoneRevealName}>
          {names.playerName ? `${names.playerName} · ` : ""}
          {names.shortName}
        </span>
      </div>
      {children}
    </div>
  );
}

// A scored objective, as on the wide screen: a glowing cell with the
// objective's name. Tapping the x unscores it (undo exists).
function ScoredCell({
  objectiveId,
  onRemove,
}: {
  objectiveId: ObjectiveId;
  onRemove: () => void;
}) {
  const objectives = useObjectives();
  const viewOnly = useViewOnly();
  const objective = objectives[objectiveId];
  return (
    <div className={styles.ScoredCell} title={objective?.description}>
      <span className={styles.ScoredName}>
        <span aria-hidden>&#x2713;</span> {objective?.name ?? objectiveId}
      </span>
      {viewOnly ? null : (
        <button
          className={styles.ScoredRemove}
          onClick={onRemove}
          aria-label="Unscore"
        >
          &#x2715;
        </button>
      )}
    </div>
  );
}

function MiddleColumn({
  embedded = false,
  view,
}: {
  embedded?: boolean;
  view: "score" | "cleanup";
}) {
  const intl = useIntl();
  const actionLog = useActionLog();
  const dataUpdate = useDataUpdate();
  const factionColors = useAllFactionColors();
  const objectives = useObjectives();
  const options = useOptions();
  const planets = usePlanets();
  const strategyCards = useStrategyCards();

  const currentTurn = getCurrentTurnLogEntries(actionLog);

  const orderedStrategyCards = sortStrategyCards(
    Object.values(strategyCards).filter((card) => card.faction),
  );
  const filteredStrategyCards = orderedStrategyCards.filter((card, index) => {
    return (
      card.faction &&
      orderedStrategyCards.findIndex(
        (othercard) => card.faction === othercard.faction,
      ) === index
    );
  });

  if (!objectives) {
    return null;
  }
  const revealedObjectives = currentTurn
    .filter((logEntry) => logEntry.data.action === "REVEAL_OBJECTIVE")
    .map((logEntry) => (logEntry.data as RevealObjectiveData).event.objective);
  const revealedObjective = revealedObjectives[0];

  // Whether a faction has nothing left to score this phase. Only used to
  // highlight whose turn it is; nobody is blocked from scoring out of order.
  const scoredLog = getLogEntries<ScoreObjectiveData>(
    currentTurn,
    "SCORE_OBJECTIVE",
  );
  function finished(factionId: FactionId) {
    const types = scoredLog
      .filter((logEntry) => logEntry.data.event.faction === factionId)
      .map((logEntry) => objectives[logEntry.data.event.objective]?.type);
    const publicDone = types.some(
      (type) => type === "STAGE ONE" || type === "STAGE TWO",
    );
    const blocked =
      factionId !== "Clan of Saar" &&
      Object.values(planets ?? {}).some(
        (planet) =>
          planet.home &&
          planet.faction === factionId &&
          planet.owner !== factionId &&
          !planet.attributes.includes("space-station"),
      );
    return (publicDone || blocked) && types.includes("SECRET");
  }
  const currentFactionId = filteredStrategyCards.find(
    (card) => card.faction && !finished(card.faction),
  )?.faction;

  const hideObjectives = options.hide?.includes("OBJECTIVES");

  const scoreRows = (
    <div
      className={embedded ? styles.ScoreObjectivesSection : styles.ScoreRows}
    >
      {filteredStrategyCards.map((card) => {
        const factionId = card.faction;
        if (!factionId) {
          return null;
        }
        const canScoreObjectives = Object.values(planets ?? {}).reduce(
          (canScore, planet) => {
            if (factionId === "Clan of Saar") {
              return true;
            }
            if (
              planet.home &&
              planet.faction === factionId &&
              planet.owner !== factionId &&
              !planet.attributes.includes("space-station")
            ) {
              return false;
            }
            return canScore;
          },
          true,
        );
        const scoredObjectives = getLogEntries<ScoreObjectiveData>(
          currentTurn,
          "SCORE_OBJECTIVE",
        )
          .filter((logEntry) => logEntry.data.event.faction === card.faction)
          .map((logEntry) => logEntry.data.event.objective);
        const scoredPublics = scoredObjectives.filter((objective) => {
          const objectiveObj = objectives ? objectives[objective] : undefined;
          if (!objectiveObj) {
            return false;
          }
          return (
            objectiveObj.type === "STAGE ONE" ||
            objectiveObj.type === "STAGE TWO"
          );
        });
        const scoredSecrets = scoredObjectives.filter((objective) => {
          const objectiveObj = objectives ? objectives[objective] : undefined;
          if (!objectiveObj) {
            return false;
          }
          return objectiveObj.type === "SECRET";
        });
        const availableObjectives = Object.values(objectives).filter(
          (objective) => {
            return (
              objective.selected &&
              (!objective.phase || objective.phase === "STATUS") &&
              (objective.type === "STAGE ONE" ||
                objective.type === "STAGE TWO") &&
              (!(objective.scorers ?? []).includes(factionId) ||
                scoredPublics.includes(objective.id))
            );
          },
        );
        const secrets = Object.values(objectives).filter((objective) => {
          return (
            objective.type === "SECRET" &&
            ((objective.scorers ?? []).length === 0 ||
              scoredSecrets.includes(objective.id)) &&
            objective.phase === "STATUS"
          );
        });
        const noneLeft = intl.formatMessage({
          id: "HQ3wv9",
          description:
            "Message telling a player that they have scored all objectives.",
          defaultMessage: "No unscored Public Objectives",
        });
        const cannotScore = intl.formatMessage({
          id: "CoNZle",
          description:
            "Message telling a player that they cannot score public objectives.",
          defaultMessage: "Cannot score Public Objectives",
        });
        const publicNode = !canScoreObjectives ? (
          <div className={`${styles.NoneSlot} smallFont`} title={cannotScore}>
            <FormattedMessage
              id="aFq9Zr"
              description="Short label in place of the Public button when a player cannot score a public objective."
              defaultMessage="Cannot score"
            />
          </div>
        ) : !scoredPublics[0] && availableObjectives.length === 0 ? (
          <div className={`${styles.NoneSlot} smallFont`} title={noneLeft}>
            <FormattedMessage
              id="u0Xw3N"
              description="Short label in place of the Public button when a player has no public objective left to score."
              defaultMessage="None left"
            />
          </div>
        ) : (
          <div
            className="flexColumn smallFont"
            style={{
              width: "100%",
              alignItems: scoredPublics[0] ? "flex-start" : "center",
              // gridColumn: "1 / 2",
            }}
          >
            <div style={{ width: "fit-content" }}>
              {scoredPublics[0] ? (
                <Selector
                  options={availableObjectives}
                  selectedItem={scoredPublics[0]}
                  hoverMenuLabel={
                    <FormattedMessage
                      id="6EVvXu"
                      description="Label for selecting a public objective."
                      defaultMessage="Public"
                    />
                  }
                  toggleItem={(objectiveId, add) => {
                    if (add) {
                      dataUpdate(
                        Events.ScoreObjectiveEvent(factionId, objectiveId),
                      );
                    } else {
                      dataUpdate(
                        Events.UnscoreObjectiveEvent(factionId, objectiveId),
                      );
                    }
                  }}
                  renderItem={(objectiveId) => {
                    const unscore = () => {
                      dataUpdate(
                        Events.UnscoreObjectiveEvent(factionId, objectiveId),
                      );
                    };
                    return (
                      <>
                        <div className={styles.narrowOnly}>
                          <ObjectiveCard
                            objectiveId={objectiveId}
                            removeObjective={unscore}
                          />
                        </div>
                        <div className={styles.wideOnly}>
                          <ScoredCell
                            objectiveId={objectiveId}
                            onRemove={unscore}
                          />
                        </div>
                      </>
                    );
                  }}
                />
              ) : (
                <ObjectiveSelectHoverMenu
                  action={(objectiveId) => {
                    dataUpdate(
                      Events.ScoreObjectiveEvent(factionId, objectiveId),
                    );
                  }}
                  label={
                    <FormattedMessage
                      id="6EVvXu"
                      description="Label for selecting a public objective."
                      defaultMessage="Public"
                    />
                  }
                  objectives={availableObjectives}
                  fontSize={rem(14)}
                />
              )}
            </div>
          </div>
        );
        const secretNode = (
          <div
            className="flexColumn smallFont"
            style={{
              alignItems: "flex-start",
              // gridColumn: "3 / 4",
            }}
          >
            <div style={{ width: "fit-content" }}>
              {scoredSecrets[0] ? (
                <Selector
                  options={secrets}
                  selectedItem={scoredSecrets[0]}
                  hoverMenuLabel={
                    <FormattedMessage
                      id="ggO0Am"
                      description="Label for selecting a secret objective."
                      defaultMessage="Secret"
                    />
                  }
                  style={{ maxWidth: `calc(88vw - ${rem(50)})` }}
                  itemsPerColumn={10}
                  toggleItem={(objectiveId, add) => {
                    if (add) {
                      dataUpdate(
                        Events.ScoreObjectiveEvent(factionId, objectiveId),
                      );
                    } else {
                      dataUpdate(
                        Events.UnscoreObjectiveEvent(factionId, objectiveId),
                      );
                    }
                  }}
                  renderItem={(objectiveId) => {
                    const unscore = () => {
                      dataUpdate(
                        Events.UnscoreObjectiveEvent(factionId, objectiveId),
                      );
                    };
                    return (
                      <>
                        <div className={styles.narrowOnly}>
                          <ObjectiveCard
                            objectiveId={objectiveId}
                            removeObjective={unscore}
                          />
                        </div>
                        <div className={styles.wideOnly}>
                          <ScoredCell
                            objectiveId={objectiveId}
                            onRemove={unscore}
                          />
                        </div>
                      </>
                    );
                  }}
                />
              ) : (
                <ObjectiveSelectHoverMenu
                  action={(objectiveId) => {
                    dataUpdate(
                      Events.ScoreObjectiveEvent(factionId, objectiveId),
                    );
                  }}
                  label={
                    <FormattedMessage
                      id="ggO0Am"
                      description="Label for selecting a secret objective."
                      defaultMessage="Secret"
                    />
                  }
                  objectives={secrets}
                  fontSize={rem(14)}
                  perColumn={13}
                />
              )}
            </div>
          </div>
        );
        return (
          <FactionRow
            key={card.id}
            factionId={factionId}
            current={factionId === currentFactionId}
            done={finished(factionId)}
            publicScored={!!scoredPublics[0]}
            secretScored={!!scoredSecrets[0]}
            cannot={!canScoreObjectives}
            publicNode={publicNode}
            secretNode={secretNode}
          />
        );
      })}
    </div>
  );

  let innerContent = (
    <div className="flexColumn" style={{ width: "100%" }}>
      {view === "score" && !hideObjectives ? (
        embedded ? (
          // Phone: the step's own label is the title; rows sit on hairlines
          // inside the steps window.
          scoreRows
        ) : (
          <div
            className={styles.ScoreTable}
            style={
              { "--rows": filteredStrategyCards.length } as CSSProperties
            }
          >
            <div className={styles.ScoreHeader} aria-hidden>
              <span />
              <span className={styles.headPublic}>
                <FormattedMessage
                  id="6EVvXu"
                  description="Label for selecting a public objective."
                  defaultMessage="Public"
                />
              </span>
              <span className={styles.headSecret}>
                <FormattedMessage
                  id="ggO0Am"
                  description="Label for selecting a secret objective."
                  defaultMessage="Secret"
                />
              </span>
            </div>
            {scoreRows}
          </div>
        )
      ) : (
        <div
          className="flexColumn"
          style={{
            width: "100%",
            gap: embedded ? undefined : rem(24),
            paddingTop: embedded ? undefined : rem(16),
          }}
        >
          <ActionCardDraws large={!embedded} />
          <CommandTokenGains large={!embedded} />
        </div>
      )}
    </div>
  );

  return (
    <React.Fragment>
      <div className="flexColumn" style={{ width: "100%" }}>
        {innerContent}
      </div>
    </React.Fragment>
  );
}

// One status step. On wide screens the number is drawn by the row itself and
// the current step gets corner brackets; elsewhere it is a plain list item.
// A step with onSelect shows that step's screen when its label is tapped.
function Step({
  num,
  current,
  done,
  label,
  onSelect,
  className = "",
  children,
}: {
  num?: number;
  current: boolean;
  done: boolean;
  label: ReactNode;
  onSelect?: () => void;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <li
      value={num}
      className={`${styles.Step} ${current ? styles.stepCurrent : ""} ${
        done ? styles.stepDone : ""
      } ${num ? "" : styles.stepUnnumbered} ${className}`}
    >
      {num ? (
        <span className={styles.StepNum} aria-hidden>
          {String(num).padStart(2, "0")}
        </span>
      ) : null}
      <div className={styles.StepBody} style={{ fontWeight: 500 }}>
        {onSelect ? (
          <button
            type="button"
            className={styles.StepButton}
            aria-current={current ? "step" : undefined}
            onClick={onSelect}
          >
            {label}
          </button>
        ) : (
          label
        )}
        {children}
      </div>
    </li>
  );
}

// One of rules steps 3-8, which players do together: its own rules number.
function SubStep({ num, children }: { num: number; children: ReactNode }) {
  return (
    <span className={styles.SubStep}>
      <span className={styles.SubNum} aria-hidden>
        <span className={styles.wideOnly}>{String(num).padStart(2, "0")}</span>
        <span className={styles.narrowOnly}>{num}.</span>
      </span>
      <span>{children}</span>
    </span>
  );
}

function NextStepButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={styles.NextStep} onClick={onClick}>
      <FormattedMessage
        id="neonStatusNextStep"
        description="Button that moves the status phase screen on to its next step."
        defaultMessage="Next Step"
      />
    </button>
  );
}

type StatusView = "score" | "reveal" | "cleanup";

// Public objectives dealt to the stage I deck at setup.
const STAGE_ONE_DECK_SIZE = 5;

export function statusPhaseComplete(currentTurn: ActionLog) {
  const revealedObjectives = currentTurn.filter(
    (logEntry) => logEntry.data.action === "REVEAL_OBJECTIVE",
  );
  return revealedObjectives.length === 1;
}

export default function StatusPhase() {
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const leaders = useLeaders();
  const objectives = useObjectives();
  const options = useOptions();
  const planets = usePlanets();
  const relics = useRelics();
  const strategyCards = useStrategyCards();

  const wasOraclePlayed = !!getLogEntries<PlayLeaderData>(
    currentTurn,
    "PLAY_LEADER",
  )[0];

  const factionsWithBioplasmosis = useFactionsWithTech("Bioplasmosis");
  const factionsWithWormholeGenerator =
    useFactionsWithTech("Wormhole Generator");
  const factionsWithHydrothermalMining = useFactionsWithTech(
    "Hydrothermal Mining",
  );

  const agendaUnlocked = useAgendaUnlocked();
  const initiativeOrderedFactionIds =
    useCompleteOrderedFactionIds("INITIATIVE");
  const speaker = useSpeaker();
  const tyrant = useTyrant();
  const viewOnly = useViewOnly();

  const ministerOfPolicy = useAgenda("Minister of Policy");

  const intl = useIntl();

  interface Ability {
    name: string;
    description: string;
    onClick?: () => void;
    type: ReminderType;
    subType?: TechType | UnitType | LeaderType;
    used?: boolean;
  }

  function hasStartOfStatusPhaseAbilities() {
    if (
      options.expansions.includes("THUNDERS EDGE") &&
      !options.hide?.includes("TECHS")
    ) {
      return true;
    }
    for (const ability of Object.values(getStartOfStatusPhaseAbilities())) {
      if (ability.length > 0) {
        return true;
      }
    }
    return false;
  }

  function getStartOfStatusPhaseAbilities(): Partial<
    Record<FactionId, Ability[]>
  > {
    let abilities: Partial<Record<FactionId, Ability[]>> = {};
    for (const factionId of initiativeOrderedFactionIds) {
      const factionAbilities: Ability[] = [];
      if (factionId === "Arborec") {
        factionAbilities.push({
          name: intl.formatMessage({
            id: "Arborec.Abilities.Mitosis.Title",
            defaultMessage: "Mitosis",
            description: "Title of Faction Ability: Mitosis",
          }),
          description: intl.formatMessage({
            id: "Arborec.Abilities.Mitosis.Description",
            defaultMessage:
              "Your space docks cannot produce infantry. At the start of the status phase, place 1 infantry from your reinforcements on any planet you control.",
            description: "Description for Faction Ability: Mitosis",
          }),
          type: "ABILITY",
        });
      }
      if (
        !options.expansions.includes("CODEX ONE") &&
        !options.expansions.includes("THUNDERS EDGE") &&
        factionsWithWormholeGenerator.has(factionId)
      ) {
        factionAbilities.push({
          name: intl.formatMessage({
            id: "Ghosts of Creuss.Techs.Wormhole Generator.Title",
            defaultMessage: "Wormhole Generator",
            description: "Title of Tech: Wormhole Generator",
          }),
          description: intl.formatMessage({
            id: "Ghosts of Creuss.Techs.Wormhole Generator.Description",
            defaultMessage:
              "At the start of the status phase, place or move a Creuss wormhole token into either a system that contains a planet you control or a non-home system that does not contain another player's ships.",
            description: "Description for Tech: Wormhole Generator",
          }),
          type: "TECH",
          subType: "BLUE",
        });
      }
      if (factionsWithHydrothermalMining.has(factionId)) {
        factionAbilities.push({
          name: intl.formatMessage({
            id: "Deepwrought Scholarate.Techs.Hydrothermal Mining.Title",
            description: "Title of Tech: Hydrothermal Mining",
            defaultMessage: "Hydrothermal Mining",
          }),
          description: intl.formatMessage({
            id: "Deepwrought Scholarate.Techs.Hydrothermal Mining.Description",
            description: "Description for Tech: Hydrothermal Mining",
            defaultMessage:
              "At the start of the status phase, gain 1 trade good for each ocean card in play.",
          }),
          type: "TECH",
          subType: "GREEN",
        });
      }
      if (factionAbilities.length > 0) {
        abilities[factionId] = factionAbilities;
      }
    }
    return abilities;
  }

  const crownOfEmphidia = relics["The Crown of Emphidia"];

  const wasCrownPlayedThisTurn = getPlayedRelic(
    currentTurn,
    "The Crown of Emphidia",
  );
  const isCrownPurged = crownOfEmphidia?.state === "purged";
  const crownOwner = crownOfEmphidia?.owner;

  function hasEndOfStatusPhaseAbilities() {
    let canScoreCrown = false;
    for (const planet of Object.values(planets)) {
      if (
        planet.owner === crownOwner &&
        planet.attachments?.includes("Tomb of Emphidia")
      ) {
        canScoreCrown = true;
        break;
      }
    }
    if (canScoreCrown && (wasCrownPlayedThisTurn || !isCrownPurged)) {
      return true;
    }
    for (const ability of Object.values(getEndOfStatusPhaseAbilities())) {
      if (ability.length > 0) {
        return true;
      }
    }
    return false;
  }

  function getEndOfStatusPhaseAbilities() {
    let abilities: Partial<Record<FactionId, Ability[]>> = {};
    for (const factionId of initiativeOrderedFactionIds) {
      const faction = factions[factionId];

      const factionAbilities: Ability[] = [];
      if (factionId === crownOwner) {
        if (!isCrownPurged || wasCrownPlayedThisTurn) {
          factionAbilities.push({
            name: intl.formatMessage({
              id: "Relics.The Crown of Emphidia.Title",
              description: "Title of Relic: The Crown of Emphidia",
              defaultMessage: "The Crown of Emphidia",
            }),
            description: intl.formatMessage(
              {
                id: "Relics.The Crown of Emphidia.Description",
                description: "Description for Relic: The Crown of Emphidia",
                defaultMessage:
                  'After you perform a tactical action, you may exhaust this card to explore 1 planet you control.{br}At the end of the status phase, if you control the "Tomb of Emphidia", you may purge this card to gain 1 Victory Point.',
              },
              { br: "\n\n" },
            ),
            type: "RELIC",
            onClick: () => {
              if (wasCrownPlayedThisTurn) {
                dataUpdate({
                  action: "UNPLAY_RELIC",
                  event: {
                    relic: "The Crown of Emphidia",
                  },
                });
              } else {
                dataUpdate({
                  action: "PLAY_RELIC",
                  event: {
                    relic: "The Crown of Emphidia",
                  },
                });
              }
            },
            used: !!wasCrownPlayedThisTurn,
          });
        }
      }

      if (factionId === "Federation of Sol") {
        factionAbilities.push({
          name: intl.formatMessage({
            id: "Federation of Sol.Units.Genesis.Title",
            defaultMessage: "Genesis",
            description: "Title of Faction Unit: Genesis",
          }),
          description: intl.formatMessage({
            id: "Federation of Sol.Units.Genesis.Description",
            defaultMessage:
              "At the end of the status phase, place 1 infantry from your reinforcements in this system's space area.",
            description: "Description for Faction Unit: Genesis",
          }),
          type: "UNIT",
          subType: "Flagship",
        });
      }
      if (factionsWithBioplasmosis.has(factionId)) {
        factionAbilities.push({
          name: intl.formatMessage({
            id: "Arborec.Techs.Bioplasmosis.Title",
            defaultMessage: "Bioplasmosis",
            description: "Title of Tech: Bioplasmosis",
          }),
          description: intl.formatMessage({
            id: "Arborec.Techs.Bioplasmosis.Description",
            defaultMessage:
              "At the end of the status phase, you may remove any number of your infantry from planets you control and place them on 1 or more planets you control in the same or adjacent systems.",
            description: "Description for Tech: Bioplasmosis",
          }),
          type: "TECH",
          subType: "GREEN",
        });
      }
      if (
        factionId === "Naalu Collective" &&
        faction &&
        (hasLeader("The Oracle", faction, leaders) || wasOraclePlayed)
      ) {
        factionAbilities.push({
          name: intl.formatMessage({
            id: "Naalu Collective.Leaders.The Oracle.Name",
            defaultMessage: "The Oracle",
            description: "Name of Naalu Hero: The Oracle",
          }),
          description: intl.formatMessage(
            {
              id: "Naalu Collective.Leaders.The Oracle.Description",
              defaultMessage:
                "At the end of the status phase:{br}You may force each other player to give you 1 promissory note from their hand. If you do, purge this card.",
              description: "Description for Naalu Hero: The Oracle",
            },
            { br: "\n\n" },
          ),
          type: "LEADER",
          subType: "HERO",
          used: wasOraclePlayed,
          onClick: () => {
            if (wasOraclePlayed) {
              dataUpdate(Events.UnplayLeaderEvent("The Oracle"));
            } else {
              dataUpdate(Events.PlayLeaderEvent("The Oracle"));
            }
          },
        });
      }
      if (
        ministerOfPolicy &&
        ministerOfPolicy.resolved &&
        ministerOfPolicy.target == factionId
      ) {
        factionAbilities.push({
          name: intl.formatMessage({
            id: "Agendas.Minister of Policy.Title",
            defaultMessage: "Minister of Policy",
            description: "Title of Agenda Card: Minister of Policy",
          }),
          description:
            ministerOfPolicy.passedText ?? ministerOfPolicy.description,
          type: "AGENDA",
        });
      }
      if (factionAbilities.length > 0) {
        abilities[factionId] = factionAbilities;
      }
    }
    return abilities;
  }

  const revealedObjectives = currentTurn
    .filter((logEntry) => logEntry.data.action === "REVEAL_OBJECTIVE")
    .map((logEntry) => (logEntry.data as RevealObjectiveData).event.objective);
  const revealedObjective = revealedObjectives[0];

  const nextPhaseButtons = [];
  if (options.expansions.includes("TWILIGHTS FALL")) {
    if (!tyrant) {
      nextPhaseButtons.push({
        text: intl.formatMessage({
          id: "5WXn8l",
          defaultMessage: "Start Next Round",
          description: "Text on a button that will start the next round.",
        }),
        primary: true,
        onClick: () =>
          dataUpdate(Events.AdvancePhaseEvent(/* skipAgenda= */ true)),
      });
    }
    nextPhaseButtons.push({
      text: intl.formatMessage(
        {
          id: "8/h2ME",
          defaultMessage: "Advance to {phase} Phase",
          description:
            "Text on a button that will advance the game to a specific phase.",
        },
        { phase: phaseString("EDICT", intl) },
      ),
      primary: !!tyrant,
      onClick: () => dataUpdate(Events.AdvancePhaseEvent()),
    });
  } else {
    if (!agendaUnlocked) {
      nextPhaseButtons.push({
        text: intl.formatMessage({
          id: "5WXn8l",
          defaultMessage: "Start Next Round",
          description: "Text on a button that will start the next round.",
        }),
        primary: true,
        onClick: () =>
          dataUpdate(Events.AdvancePhaseEvent(/* skipAgenda= */ true)),
      });
    }
    nextPhaseButtons.push({
      text: intl.formatMessage(
        {
          id: "8/h2ME",
          defaultMessage: "Advance to {phase} Phase",
          description:
            "Text on a button that will advance the game to a specific phase.",
        },
        { phase: phaseString("AGENDA", intl) },
      ),
      primary: !!agendaUnlocked,
      onClick: () => dataUpdate(Events.AdvancePhaseEvent()),
    });
  }

  // Which step's screen is showing. Until someone picks a step it follows the
  // game: scoring until an objective is revealed, then clean-up.
  const [pickedView, setView] = useState<StatusView>();
  const hideObjectives = !!options.hide?.includes("OBJECTIVES");
  const view: StatusView =
    pickedView ?? (revealedObjective || hideObjectives ? "cleanup" : "score");
  const viewOrder: StatusView[] = ["score", "reveal", "cleanup"];
  const isDone = (v: StatusView) =>
    viewOrder.indexOf(v) < viewOrder.indexOf(view);

  // Rules: the speaker reveals a stage II only once all five stage I
  // objectives are faceup. Anything unusual is done from the objectives page.
  // The objective revealed this phase does not count, so the label holds.
  const stageOneRevealed = Object.values(objectives).filter(
    (objective) =>
      objective.type === "STAGE ONE" &&
      objective.selected &&
      objective.id !== revealedObjective,
  ).length;
  const revealStage =
    stageOneRevealed >= STAGE_ONE_DECK_SIZE ? "STAGE TWO" : "STAGE ONE";
  const revealLabel = (
    <FormattedMessage
      id="lDBTCO"
      description="Instruction telling the speaker to reveal objectives."
      defaultMessage="Reveal {count, number} {type} {count, plural, one {objective} other {objectives}}"
      values={{
        count: 1,
        type: objectiveTypeString(revealStage, intl),
      }}
    />
  );
  const revealChoices = sortObjectivesByName(
    Object.values(objectives).filter(
      (objective) => objective.type === revealStage && !objective.selected,
    ),
  );
  // TV: the reveal step has the whole window, so the choices are laid out
  // in it rather than behind a menu.
  const revealGrid = revealedObjective ? (
    <div className={styles.RevealedLarge}>
      <ObjectiveCard
        objectiveId={revealedObjective}
        removeObjective={() =>
          dataUpdate(Events.HideObjectiveEvent(revealedObjective))
        }
      />
    </div>
  ) : (
    <div className={styles.RevealGrid}>
      {revealChoices.map((objective) => (
        <button
          key={objective.id}
          type="button"
          className={styles.RevealChoice}
          disabled={viewOnly}
          onClick={() => dataUpdate(Events.RevealObjectiveEvent(objective.id))}
        >
          <span className={styles.RevealChoiceName}>{objective.name}</span>
          <span className={styles.RevealChoiceText}>
            {objective.description}
          </span>
        </button>
      ))}
    </div>
  );
  const revealPickers = revealedObjective ? (
    <ObjectiveCard
      objectiveId={revealedObjective}
      removeObjective={() =>
        dataUpdate(Events.HideObjectiveEvent(revealedObjective))
      }
    />
  ) : (
    <div className={styles.RevealPickers}>
      <ObjectiveSelectHoverMenu
        action={(objectiveId) =>
          dataUpdate(Events.RevealObjectiveEvent(objectiveId))
        }
        label={revealLabel}
        objectives={revealChoices}
      />
    </div>
  );

  // Reaching steps 3-8 means the group is done with scoring and revealing,
  // unless a faction still has an end-of-phase ability to resolve.
  const advanceUnlocked =
    statusPhaseComplete(currentTurn) ||
    (view === "cleanup" && !hasEndOfStatusPhaseAbilities());
  const cleanupLabel = (
    <span className={styles.SubSteps}>
      <SubStep num={3}>
        <FormattedMessage
          id="xtgxwA"
          description="Instruction telling players to draw action cards."
          defaultMessage="Draw Action Cards"
        />
      </SubStep>
      <SubStep num={4}>
        <FormattedMessage
          id="Jdx9F+"
          description="Instruction telling players to remove command tokens."
          defaultMessage="Remove Command Tokens"
        />
      </SubStep>
      <SubStep num={5}>
        <FormattedMessage
          id="YotjeE"
          description="Instruction telling players to gain and redistribute Tokens."
          defaultMessage="Gain and Redistribute Tokens"
        />
      </SubStep>
      <SubStep num={6}>
        <FormattedMessage
          id="OVn1wE"
          description="Instruction telling players to ready cards."
          defaultMessage="Ready Cards"
        />
      </SubStep>
      <SubStep num={7}>
        <FormattedMessage
          id="xhMq82"
          description="Instruction telling players to repair units."
          defaultMessage="Repair Units"
        />
      </SubStep>
      <SubStep num={8}>
        <FormattedMessage
          id="0NYmNN"
          description="Instruction telling players to return strategy cards."
          defaultMessage="Return Strategy Cards"
        />
      </SubStep>
    </span>
  );
  const scoreLabel = (
    <FormattedMessage
      id="WHJC8f"
      description="Text telling the players to score objectives."
      defaultMessage="Score Objectives"
    />
  );

  return (
    <>
      <ol
        className={`largeFont ${styles.LeftColumn}`}
        data-part="left-column"
        data-phase="status"
      >
        <span className="nf" aria-hidden>
          <i />
        </span>
        <span className={`nfTab ${styles.wideOnly}`}>
          <FormattedMessage
            id="neonStatusSteps"
            description="Tab label on the window listing the steps of the status phase."
            defaultMessage="Steps"
          />
        </span>
        {!hasStartOfStatusPhaseAbilities() ? null : (
          <Step
            current={false}
            done={false}
            label={
              <ClientOnlyHoverMenu
                label={
                  <FormattedMessage
                    id="4PYolM"
                    defaultMessage="Start of {phase} Phase"
                    description="Text showing that something will occur at the start of a specific phase."
                    values={{ phase: phaseString("STATUS", intl) }}
                  />
                }
              >
                <div
                  className="flexRow"
                  style={{ padding: rem(8), alignItems: "flex-start" }}
                >
                  <div className="flexColumn">
                    {objectEntries(getStartOfStatusPhaseAbilities())
                      .sort((a, b) => {
                        const initiativeA = getInitiativeForFaction(
                          strategyCards,
                          a[0] as FactionId,
                        );
                        const initiativeB = getInitiativeForFaction(
                          strategyCards,
                          b[0] as FactionId,
                        );
                        if (initiativeA > initiativeB) {
                          return 1;
                        }
                        return -1;
                      })
                      .map(([factionId, abilities]) => {
                        return (
                          <FactionCard key={factionId} factionId={factionId}>
                            <div
                              className="flexColumn"
                              style={{
                                alignItems: "flex-start",
                                fontSize: "0.875rem",
                                gap: "0.25rem",
                              }}
                            >
                              {abilities.map((ability) => {
                                return (
                                  <Reminder
                                    text={ability.name}
                                    type={ability.type}
                                    subType={ability.subType}
                                    onClick={ability.onClick}
                                    used={ability.used}
                                  />
                                );
                              })}
                            </div>
                          </FactionCard>
                        );
                      })}
                  </div>
                  {options.expansions.includes("THUNDERS EDGE") ? (
                    <Conditional appSection="TECHS">
                      <LabeledDiv
                        label={
                          <FormattedMessage
                            id="hl6LkY"
                            defaultMessage="Entropic Scar"
                            description="Name of an amomaly that grants techs."
                          />
                        }
                      >
                        {initiativeOrderedFactionIds.map((factionId) => {
                          return (
                            <EntropicScarResearch
                              key={factionId}
                              factionId={factionId}
                            />
                          );
                        })}
                      </LabeledDiv>
                    </Conditional>
                  ) : null}
                  <Conditional appSection="TECHS">
                    <RadicalAdvancement />
                  </Conditional>
                </div>
              </ClientOnlyHoverMenu>
            }
          />
        )}
        <Step
          num={1}
          current={view === "score"}
          done={isDone("score")}
          label={scoreLabel}
          onSelect={() => setView("score")}
        >
          {view === "score" ? (
            <div className={styles.EmbeddedObjectives}>
              <MiddleColumn embedded view="score" />
              <div className={styles.NextStepRow}>
                <NextStepButton onClick={() => setView("reveal")} />
              </div>
            </div>
          ) : null}
        </Step>
        <Step
          num={2}
          current={view === "reveal"}
          done={isDone("reveal")}
          label={revealLabel}
          onSelect={() => setView("reveal")}
        >
          <div className={`largeFont ${styles.narrowOnly} ${styles.phoneOnly}`}>
            <Conditional appSection="OBJECTIVES" fallback={null}>
              <PhoneRevealRow factionId={speaker}>{revealPickers}</PhoneRevealRow>
            </Conditional>
            {view === "reveal" ? (
              <div className={styles.NextStepRow}>
                <NextStepButton onClick={() => setView("cleanup")} />
              </div>
            ) : null}
          </div>
        </Step>
        <Step
          current={view === "cleanup"}
          done={false}
          label={cleanupLabel}
          onSelect={() => setView("cleanup")}
          className={styles.CleanupStep}
        >
          {view === "cleanup" ? (
            <div className={styles.EmbeddedObjectives}>
              <MiddleColumn embedded view="cleanup" />
            </div>
          ) : null}
        </Step>
        {!hasEndOfStatusPhaseAbilities() ? null : (
          <Step
            current={false}
            done={false}
            label={
              <ClientOnlyHoverMenu
                label={
                  <FormattedMessage
                    id="CG2MQj"
                    description="Text showing that something will occur at the end of a specific phase."
                    defaultMessage="End of {phase} Phase"
                    values={{ phase: phaseString("STATUS", intl) }}
                  />
                }
              >
                <div className="flexColumn" style={{ padding: rem(8) }}>
                  {objectEntries(getEndOfStatusPhaseAbilities())
                    .sort((a, b) => {
                      const initiativeA = getInitiativeForFaction(
                        strategyCards,
                        a[0] as FactionId,
                      );
                      const initiativeB = getInitiativeForFaction(
                        strategyCards,
                        b[0] as FactionId,
                      );
                      if (initiativeA > initiativeB) {
                        return 1;
                      }
                      return -1;
                    })
                    .map(([factionId, abilities]) => {
                      return (
                        <FactionCard key={factionId} factionId={factionId}>
                          <div
                            className="flexColumn"
                            style={{
                              width: "100%",
                              alignItems: "flex-start",
                              fontSize: "0.875rem",
                              gap: "0.25rem",
                            }}
                          >
                            {abilities.map((ability) => {
                              return (
                                <Reminder
                                  text={ability.name}
                                  type={ability.type}
                                  subType={ability.subType}
                                  onClick={ability.onClick}
                                  used={ability.used}
                                />
                              );
                            })}
                          </div>
                        </FactionCard>
                      );
                    })}
                </div>
              </ClientOnlyHoverMenu>
            }
          />
        )}
        <div className={styles.EmbeddedObjectives}>
          <LockedButtons
            unlocked={advanceUnlocked}
            buttons={nextPhaseButtons}
            viewOnly={viewOnly}
          />
        </div>
      </ol>
      <div className={styles.MainColumn}>
        <div className={styles.MainWindow}>
          <span className="nf" aria-hidden>
            <i />
          </span>
          <span className="nfTab">
            {view === "score" ? (
              <>01 &middot; {scoreLabel}</>
            ) : view === "reveal" ? (
              <>02 &middot; {revealLabel}</>
            ) : (
              <>
                03&ndash;08 &middot;{" "}
                <FormattedMessage
                  id="xtgxwA"
                  description="Instruction telling players to draw action cards."
                  defaultMessage="Draw Action Cards"
                />
                {" / "}
                <FormattedMessage
                  id="YotjeE"
                  description="Instruction telling players to gain and redistribute Tokens."
                  defaultMessage="Gain and Redistribute Tokens"
                />
              </>
            )}
          </span>
          <div className={styles.MainWindowBody}>
            {view === "reveal" ? (
              <div className={styles.RevealScreen}>
                <Conditional
                  appSection="OBJECTIVES"
                  fallback={
                    <span className={styles.RevealText}>{revealLabel}</span>
                  }
                >
                  {revealedObjective ? (
                    <span
                      className={styles.RevealScreenSpeaker}
                      title={speaker}
                    >
                      <FactionComponents.Icon factionId={speaker} size="100%" />
                    </span>
                  ) : null}
                  {revealGrid}
                </Conditional>
              </div>
            ) : (
              <MiddleColumn view={view} />
            )}
            {view !== "cleanup" ? (
              <div className={styles.NextStepRow}>
                <NextStepButton
                  onClick={() =>
                    setView(view === "score" ? "reveal" : "cleanup")
                  }
                />
              </div>
            ) : null}
          </div>
        </div>
        <div className={styles.BottomBar}>
          {/* Only once there is something to show: revealing is step 02. */}
          {revealedObjective || hideObjectives ? (
            <div className={`${styles.RevealWindow} ${styles.wideOnly}`}>
              <span className="nf" aria-hidden>
                <i />
              </span>
              <div className={styles.RevealBody}>
                <Conditional
                  appSection="OBJECTIVES"
                  fallback={
                    <span className={styles.RevealText}>{revealLabel}</span>
                  }
                >
                  <span className={styles.RevealSpeaker} title={speaker}>
                    <FactionComponents.Icon factionId={speaker} size="100%" />
                  </span>
                  {revealedObjective ? (
                    <div className={styles.Revealed}>
                      <ObjectiveCard
                        objectiveId={revealedObjective}
                        removeObjective={() =>
                          dataUpdate(
                            Events.HideObjectiveEvent(revealedObjective),
                          )
                        }
                      />
                    </div>
                  ) : null}
                </Conditional>
              </div>
            </div>
          ) : null}
          <div className={styles.AdvanceWindow}>
            <span className="nf" aria-hidden>
              <i />
            </span>
            <div className={styles.AdvanceBody}>
              <LockedButtons
                unlocked={advanceUnlocked}
                buttons={nextPhaseButtons}
                viewOnly={viewOnly}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function EntropicScarResearch({ factionId }: { factionId: FactionId }) {
  const currentTurn = useCurrentTurn();
  const factionColors = useFactionColors(factionId);
  const factionTechs = useFactionTechs(factionId);
  const intl = useIntl();
  const techs = useTechs();

  if (factionId === "Nekro Virus") {
    return null;
  }
  const numFactionTechs = Array.from(factionTechs).reduce((count, techId) => {
    const tech = techs[techId];
    if (!tech) {
      return count;
    }
    if (!!tech.faction) {
      return count + 1;
    }
    return count;
  }, 0);
  const researchedTechs = getResearchedTechs(currentTurn, factionId);
  const hasResearchedFactionTech = researchedTechs.reduce((result, techId) => {
    const techObj = techs[techId];
    if (!techObj) {
      return result;
    }
    return result || !!techObj.faction;
  }, false);
  if (numFactionTechs === 2 && !hasResearchedFactionTech) {
    return null;
  }
  return (
    <IconDiv
      key={factionId}
      color={factionColors.border}
      icon={<FactionComponents.Icon factionId={factionId} size={24} />}
      iconSize={24}
    >
      <TechResearchSection
        label={intl.formatMessage({
          id: "P/Y6Fo",
          description: "Message shown when a faction can gain a faction tech.",
          defaultMessage: "Gain Faction Tech",
        })}
        filter={(tech) => !!tech.faction}
        factionId={factionId}
        gain
      />
    </IconDiv>
  );
}

function RadicalAdvancement() {
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const techs = useTechs();

  const factionsWithRadicalAdvancement = useFactionsWithTech(
    "Radical Advancement",
  );
  const localFactions = new Set(factionsWithRadicalAdvancement);
  const radicalAdvancement = useTech("Radical Advancement");

  const deepwroughtTechs = getReplacedTechs(
    currentTurn,
    "Deepwrought Scholarate",
  );
  const nekroTechs = getReplacedTechs(currentTurn, "Nekro Virus");

  if (deepwroughtTechs.includes("Radical Advancement")) {
    localFactions.add("Deepwrought Scholarate");
  }
  if (nekroTechs.includes("Radical Advancement")) {
    localFactions.add("Nekro Virus");
  }

  if (
    localFactions.size === 0 ||
    !radicalAdvancement ||
    radicalAdvancement.state === "purged"
  ) {
    return null;
  }

  return (
    <div className="flexColumn">
      {Array.from(localFactions).map((factionId) => {
        const faction = factions[factionId];
        if (!faction) {
          return null;
        }
        const returnedTech = getReplacedTechs(currentTurn, factionId)[0];
        const returnedTechObj = returnedTech ? techs[returnedTech] : null;
        const canReturnTechs = objectKeys(faction.techs)
          .filter((techId) => {
            const techObj = techs[techId];
            if (!techObj) {
              return false;
            }
            if (!hasTech(faction, techObj)) {
              return false;
            }
            return techObj.type !== "UPGRADE";
          })
          .map((techId) => techs[techId])
          .filter((tech) => !!tech);
        const researchedTech = getResearchedTechs(currentTurn, factionId);
        return (
          <LabeledDiv
            key={factionId}
            label={<FactionComponents.Name factionId={factionId} />}
            color={convertToFactionColor(factions[factionId]?.color)}
          >
            <div
              className="flexColumn"
              style={{ width: "100%", fontSize: rem(14) }}
            >
              {returnedTech && returnedTechObj ? (
                <>
                  <LabeledDiv
                    label={
                      <FormattedMessage
                        id="sngfoO"
                        description="Label for a section listing returned techs."
                        defaultMessage="Returned {count, plural, one {Tech} other {Techs}}"
                        values={{ count: 1 }}
                      />
                    }
                  >
                    <TechRow
                      techId={returnedTech}
                      removeTech={() => {
                        researchedTech.forEach((techId) => {
                          dataUpdate(Events.RemoveTechEvent(factionId, techId));
                        });
                        dataUpdate(
                          Events.AddTechEvent(factionId, returnedTech),
                        );
                      }}
                    />
                  </LabeledDiv>
                  <TechResearchSection
                    factionId={factionId}
                    label={radicalAdvancement.name}
                    gain
                    filter={(tech) =>
                      tech.type === returnedTechObj.type &&
                      tech.prereqs.length - 1 === returnedTechObj.prereqs.length
                    }
                  />
                </>
              ) : (
                <TechSelectHoverMenu
                  factionId={factionId}
                  techs={canReturnTechs}
                  label={radicalAdvancement.name}
                  selectTech={(tech) =>
                    dataUpdate(Events.RemoveTechEvent(factionId, tech.id))
                  }
                />
              )}
            </div>
          </LabeledDiv>
        );
      })}
    </div>
  );
}
