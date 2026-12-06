import React, { PropsWithChildren, useState } from "react";
import { VPHexagon } from "../../../../../../../src/FactionSummary";
import {
  useManualFactionVPs,
  useScoredFactionVPs,
  useCompleteOrderedFactionIds,
} from "../../../../../../../src/context/gameDataHooks";
import { StrategyCardMini } from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import ActiveFrame from "../../../../../../../src/components/ActiveFrame/ActiveFrame";
import {
  StrategyCardBig,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import TimerDisplay from "../../../../../../../src/components/TimerDisplay/TimerDisplay";
import { useDisplayedTurnTime } from "../../../../../../../src/components/TurnTimer/TurnTimer";
import TradeGoodSVG from "../../../../../../../src/icons/ui/TradeGood";
import { FormattedMessage, useIntl } from "react-intl";
import FancyFactionDiv from "../../../../../../../src/components/FactionCard/FactionCard";
import FactionComponents from "../../../../../../../src/components/FactionComponents/FactionComponents";
import FactionSelectRadialMenu from "../../../../../../../src/components/FactionSelectRadialMenu/FactionSelectRadialMenu";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import LabeledDiv from "../../../../../../../src/components/LabeledDiv/LabeledDiv";
import { Selector } from "../../../../../../../src/components/Selector/Selector";
import { StrategyCardElement } from "../../../../../../../src/components/StrategyCardElement/StrategyCardElement";
import {
  useAbilities,
  useAgenda,
  useStrategyCards,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useAllFactionColors,
  useFactionColors,
  useFactionDisplayNameObject,
  useFactionHasTech,
} from "../../../../../../../src/context/factionDataHooks";
import {
  useActiveFactionId,
  useOnDeckFactionId,
  useOrderedFactionIds,
} from "../../../../../../../src/context/gameDataHooks";
import { useRound } from "../../../../../../../src/context/stateDataHooks";
import { ClientOnlyHoverMenu } from "../../../../../../../src/HoverMenu";
import { InfoRow } from "../../../../../../../src/InfoRow";
import { NumberedItem } from "../../../../../../../src/NumberedItem";
import {
  FactionTimer,
  StaticFactionTimer,
} from "../../../../../../../src/Timer";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";
import { phaseString } from "../../../../../../../src/util/strings";
import { Optional } from "../../../../../../../src/util/types/types";
import { objectEntries, rem } from "../../../../../../../src/util/util";
import styles from "./StrategyPhase.module.scss";

function ChecksAndBalancesMenu({
  factionId,
  strategyCards,
  onSelect,
}: {
  factionId: Optional<FactionId>;
  strategyCards: StrategyCard[];
  onSelect: (factionId: FactionId) => void;
}) {
  const checksAndBalances = useAgenda("Checks and Balances");
  const mapOrderedFactionIds = useOrderedFactionIds("MAP");
  const viewOnly = useViewOnly();

  if (!factionId || !checksAndBalances || !checksAndBalances.passed) {
    return null;
  }

  const numPlayers = mapOrderedFactionIds.length;

  const cardsPerFaction: Partial<Record<FactionId, number>> = {};
  strategyCards.forEach((card) => {
    if (!card.faction) {
      return;
    }
    let cardCount = cardsPerFaction[card.faction] ?? 0;
    cardCount++;
    cardsPerFaction[card.faction] = cardCount;
  });
  const otherFactions = mapOrderedFactionIds.filter((otherFactionId) => {
    if (factionId === otherFactionId) {
      return false;
    }
    const numCards = cardsPerFaction[otherFactionId] ?? 0;
    if (numPlayers > 4) {
      return numCards < 1;
    }
    return numCards < 2;
  });

  // If no other factions remaining, allow picking it yourself
  if (otherFactions.length === 0) {
    otherFactions.push(factionId);
  }

  return (
    <div
      className="flexRow"
      style={{
        fontSize: rem(16),
        alignItems: "center",
        justifyContent: "flex-end",
        width: "100%",
      }}
    >
      Give to:
      <FactionSelectRadialMenu
        onSelect={(factionId) => {
          if (!factionId) {
            return;
          }
          onSelect(factionId);
        }}
        factions={otherFactions}
        size={32}
        viewOnly={viewOnly}
      />
    </div>
  );
}

function QuantumDatahubNode({
  factionId,
  strategyCards,
}: {
  factionId: FactionId;
  strategyCards: StrategyCard[];
}) {
  const abilities = useAbilities();
  const colors = useFactionColors(factionId);
  const dataUpdate = useDataUpdate();
  let hasQuantum = useFactionHasTech(factionId, "Quantum Datahub Node");
  const viewOnly = useViewOnly();

  if (abilities["Quantum Datahub Node"]?.owner === factionId) {
    hasQuantum = true;
  }

  const [quantum, setQuantum] = useState<{
    mainCard: Optional<StrategyCardId>;
    otherCard: Optional<StrategyCardId>;
  }>({
    mainCard: undefined,
    otherCard: undefined,
  });

  if (!hasQuantum) {
    return null;
  }

  function quantumDatahubNode() {
    if (!quantum.mainCard || !quantum.otherCard) {
      return;
    }

    const cardOne = strategyCards.find((card) => card.id === quantum.mainCard);
    const cardTwo = strategyCards.find((card) => card.id === quantum.otherCard);
    if (!cardOne || !cardTwo) {
      return;
    }

    dataUpdate(
      Events.SwapStrategyCardsEvent(quantum.mainCard, quantum.otherCard),
    );
  }

  return (
    <LabeledDiv
      label={<FactionComponents.Name factionId={factionId} />}
      color={colors.color}
      borderColor={colors.border}
    >
      <ClientOnlyHoverMenu
        label={
          <FormattedMessage
            id="Emirates of Hacan.Techs.Quantum Datahub Node.Title"
            description="Title of Tech: Quantum Datahub Node"
            defaultMessage="Quantum Datahub Node"
          />
        }
      >
        <div
          className="flexColumn"
          style={{
            padding: rem(8),
            gap: rem(4),
            boxSizing: "border-box",
            alignItems: "flex-start",
            width: "100%",
          }}
        >
          <FormattedMessage
            id="l6pQCt"
            description="Text describing which strategy card a player is swapping for a different card."
            defaultMessage="Swap {firstCard} for {secondCard}"
            values={{
              firstCard: (
                <Selector
                  hoverMenuLabel={
                    <FormattedMessage
                      id="0DDRZv"
                      description="Strategy card."
                      defaultMessage="Strategy Card"
                    />
                  }
                  autoSelect={true}
                  options={strategyCards
                    .filter((card) => card.faction === factionId)
                    .map((card) => {
                      return { id: card.id, name: card.name };
                    })}
                  toggleItem={(cardId, add) => {
                    const localCardName = add ? cardId : undefined;
                    setQuantum((quantum) => {
                      return { ...quantum, mainCard: localCardName };
                    });
                  }}
                  selectedItem={quantum.mainCard}
                  viewOnly={viewOnly}
                />
              ),
              secondCard: (
                <Selector
                  hoverMenuLabel={
                    <FormattedMessage
                      id="0DDRZv"
                      description="Strategy card."
                      defaultMessage="Strategy Card"
                    />
                  }
                  options={strategyCards
                    .filter(
                      (card) => card.faction && card.faction !== factionId,
                    )
                    .map((card) => {
                      return { id: card.id, name: card.name };
                    })}
                  toggleItem={(cardId, add) => {
                    const localCardName = add ? cardId : undefined;
                    setQuantum((quantum) => {
                      return { ...quantum, otherCard: localCardName };
                    });
                  }}
                  selectedItem={quantum.otherCard}
                  viewOnly={viewOnly}
                />
              ),
            }}
          />
          <div
            className="flexColumn"
            style={{
              paddingTop: rem(4),
              boxSizing: "border-box",
              width: "100%",
            }}
          >
            <button
              className="outline"
              disabled={viewOnly || !quantum.mainCard || !quantum.otherCard}
              onClick={() => {
                quantumDatahubNode();
                setQuantum({
                  mainCard: undefined,
                  otherCard: undefined,
                });
              }}
            >
              <FormattedMessage
                id="GFfdMB"
                description="Text on a button that will apply a Strategy Card swap."
                defaultMessage="Confirm Swap"
              />
            </button>
          </div>
        </div>
      </ClientOnlyHoverMenu>
    </LabeledDiv>
  );
}

function ImperialArbiter({ strategyCards }: { strategyCards: StrategyCard[] }) {
  const arbiter = useAgenda("Imperial Arbiter");
  const dataUpdate = useDataUpdate();
  const factionColors = useAllFactionColors();
  const viewOnly = useViewOnly();

  const [quantum, setQuantum] = useState<{
    mainCard: Optional<StrategyCardId>;
    otherCard: Optional<StrategyCardId>;
  }>({
    mainCard: undefined,
    otherCard: undefined,
  });

  function quantumDatahubNode() {
    if (!quantum.mainCard || !quantum.otherCard) {
      return;
    }

    dataUpdate(
      Events.SwapStrategyCardsEvent(
        quantum.mainCard,
        quantum.otherCard,
        /* imperialArbiter= */ true,
      ),
    );
  }

  if (!arbiter || !arbiter.resolved || !arbiter.passed || !arbiter.target) {
    return null;
  }

  const factionId = arbiter.target as FactionId;

  return (
    <LabeledDiv
      label={<FactionComponents.Name factionId={factionId} />}
      color={factionColors[factionId]?.color}
      borderColor={factionColors[factionId]?.border}
    >
      <ClientOnlyHoverMenu
        label={
          <FormattedMessage
            id="Agendas.Imperial Arbiter.Title"
            description="Title of Agenda Card: Imperial Arbiter"
            defaultMessage="Imperial Arbiter"
          />
        }
      >
        <div
          className="flexColumn"
          style={{
            padding: rem(8),
            gap: rem(4),
            alignItems: "flex-start",
            boxSizing: "border-box",
            width: "100%",
          }}
        >
          <FormattedMessage
            id="l6pQCt"
            description="Text describing which strategy card a player is swapping for a different card."
            defaultMessage="Swap {firstCard} for {secondCard}"
            values={{
              firstCard: (
                <Selector
                  hoverMenuLabel={
                    <FormattedMessage
                      id="0DDRZv"
                      description="Strategy card."
                      defaultMessage="Strategy Card"
                    />
                  }
                  autoSelect={true}
                  options={strategyCards
                    .filter((card) => card.faction === factionId)
                    .map((card) => {
                      return { id: card.id, name: card.name };
                    })}
                  toggleItem={(cardId, add) => {
                    const localCardName = add ? cardId : undefined;
                    setQuantum((quantum) => {
                      return { ...quantum, mainCard: localCardName };
                    });
                  }}
                  selectedItem={quantum.mainCard}
                  viewOnly={viewOnly}
                />
              ),
              secondCard: (
                <Selector
                  hoverMenuLabel={
                    <FormattedMessage
                      id="0DDRZv"
                      description="Strategy card."
                      defaultMessage="Strategy Card"
                    />
                  }
                  options={strategyCards
                    .filter(
                      (card) => card.faction && card.faction !== factionId,
                    )
                    .map((card) => {
                      return { id: card.id, name: card.name };
                    })}
                  toggleItem={(cardId, add) => {
                    const localCardName = add ? cardId : undefined;
                    setQuantum((quantum) => {
                      return { ...quantum, otherCard: localCardName };
                    });
                  }}
                  selectedItem={quantum.otherCard}
                  viewOnly={viewOnly}
                />
              ),
            }}
          />
          <div
            className="flexColumn"
            style={{
              paddingTop: rem(4),
              boxSizing: "border-box",
              width: "100%",
            }}
          >
            <button
              disabled={viewOnly || !quantum.mainCard || !quantum.otherCard}
              onClick={() => {
                quantumDatahubNode();
                setQuantum({
                  mainCard: undefined,
                  otherCard: undefined,
                });
              }}
            >
              <FormattedMessage
                id="YKkcsO"
                description="Text on a button that will apply a Imperial Arbiter Strategy Card swap."
                defaultMessage="Discard to Swap"
              />
            </button>
          </div>
        </div>
      </ClientOnlyHoverMenu>
    </LabeledDiv>
  );
}

function InfoContent({ children }: PropsWithChildren) {
  return (
    <div
      style={{
        minWidth: rem(320),
        padding: rem(4),
        whiteSpace: "pre-line",
        textAlign: "center",
        fontSize: rem(32),
      }}
    >
      {children}
    </div>
  );
}

export function StrategyCardSelectList({ mobile }: { mobile: boolean }) {
  if (!mobile) {
    return <StrategyCardPicker />;
  }
  return <CompactStrategyCardSelectList mobile={mobile} />;
}

// Compact pick order for the left column: who picks when, what they hold,
// their time and victory points.
function PickOrder() {
  const factionIds = useCompleteOrderedFactionIds("SPEAKER", "SPEAKER");
  return (
    <div className={styles.PickOrder}>
      <h3 className={styles.PickHeading}>
        <FormattedMessage
          id="L4UH+0"
          description="An ordering of factions based on the speaker."
          defaultMessage="Speaker Order"
        />
      </h3>
      {factionIds.map((factionId) => (
        <PickOrderRow key={factionId} factionId={factionId} />
      ))}
    </div>
  );
}

function PickOrderRow({ factionId }: { factionId: FactionId }) {
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const strategyCards = useStrategyCards();
  const manualVPs = useManualFactionVPs(factionId);
  const scoredVPs = useScoredFactionVPs(factionId);
  const activeFactionId = useActiveFactionId();

  const held = sortStrategyCards(
    Object.values(strategyCards).filter((card) => card.faction === factionId),
    /* ignoreZero */ true,
  );

  return (
    <div
      className={`${styles.PickRow} ${
        activeFactionId === factionId ? styles.activeRow : ""
      }`}
      style={{ "--fc": colors.color } as React.CSSProperties}
    >
      <div className={styles.PickMain}>
        <div className={styles.PickName}>
          <FactionIcon factionId={factionId} size={20} />
          {names.playerName ? (
            <>
              <span className={styles.PickPlayer}>{names.playerName}</span>
              <span>&middot;</span>
            </>
          ) : null}
          <span style={{ color: colors.color }}>{names.shortName}</span>
        </div>
        <div className={styles.PickMeta}>
          {held.map((card) => (
            <StrategyCardMini
              key={card.id}
              number={strategyCardNumber(card)}
              height={28}
            />
          ))}
          <span className={styles.PickTime}>
            <StaticFactionTimer active={false} factionId={factionId} />
          </span>
        </div>
      </div>
      <VPHexagon value={manualVPs + scoredVPs} size={34} />
    </div>
  );
}

function HolderTag({ factionId }: { factionId: FactionId }) {
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  return (
    <div
      className={styles.Holder}
      style={{ "--fb": colors.color } as React.CSSProperties}
    >
      <span className={styles.HolderIcon}>
        <FactionIcon factionId={factionId} size={22} />
      </span>
      <div className={styles.HolderText}>
        <div className={styles.HolderFaction} style={{ color: colors.color }}>
          {names.shortName}
        </div>
        {names.playerName ? (
          <div className={styles.HolderPlayer}>{names.playerName}</div>
        ) : null}
      </div>
    </div>
  );
}

// The eight strategy cards, as the printed cards: trade goods on the ones
// still available, the holder on the ones taken.
function StrategyCardPicker() {
  const dataUpdate = useDataUpdate();
  const checksAndBalancesAgenda = useAgenda("Checks and Balances");
  const activeFactionId = useActiveFactionId();
  const strategyCards = useStrategyCards();
  const viewOnly = useViewOnly();

  const orderedStrategyCards = sortStrategyCards(
    Object.values(strategyCards),
    /* ignoreZero */ true,
  );

  const checksAndBalances =
    !!checksAndBalancesAgenda && !!checksAndBalancesAgenda.passed;

  return (
    <div className={styles.CardGrid}>
      {orderedStrategyCards.map((card) => {
        const taken = !!card.faction || !!card.invalid;
        const canPick =
          !checksAndBalances &&
          !card.faction &&
          !!activeFactionId &&
          !card.invalid &&
          !viewOnly;
        const tradeGoods = card.tradeGoods ?? 0;
        return (
          <StrategyCardBig
            key={card.id}
            number={strategyCardNumber(card)}
            name={card.name}
            faded={taken}
            onClick={
              canPick && activeFactionId
                ? () =>
                    dataUpdate(
                      Events.AssignStrategyCardEvent(
                        activeFactionId,
                        card.id,
                        activeFactionId,
                      ),
                    )
                : undefined
            }
            upper={
              !card.faction && tradeGoods > 0 ? (
                <div className={styles.TradeGoods}>
                  {tradeGoods <= 4 ? (
                    Array.from({ length: tradeGoods }).map((_, i) => (
                      <div key={i} className={styles.TradeGood}>
                        <TradeGoodSVG />
                      </div>
                    ))
                  ) : (
                    <>
                      <span>{tradeGoods}</span>
                      <div className={styles.TradeGood}>
                        <TradeGoodSVG />
                      </div>
                    </>
                  )}
                </div>
              ) : null
            }
            lower={
              card.faction ? (
                <HolderTag factionId={card.faction} />
              ) : (
                <ChecksAndBalancesMenu
                  factionId={activeFactionId}
                  strategyCards={orderedStrategyCards}
                  onSelect={(factionId) => {
                    if (!activeFactionId) {
                      return;
                    }
                    dataUpdate(
                      Events.AssignStrategyCardEvent(
                        factionId,
                        card.id,
                        activeFactionId,
                      ),
                    );
                  }}
                />
              )
            }
          />
        );
      })}
    </div>
  );
}

function CompactStrategyCardSelectList({ mobile }: { mobile: boolean }) {
  const dataUpdate = useDataUpdate();
  const checksAndBalancesAgenda = useAgenda("Checks and Balances");
  const activeFactionId = useActiveFactionId();
  const strategyCards = useStrategyCards();
  const viewOnly = useViewOnly();

  const orderedStrategyCards = sortStrategyCards(
    Object.values(strategyCards),
    /* ignoreZero */ true,
  );

  const checksAndBalances =
    !!checksAndBalancesAgenda && !!checksAndBalancesAgenda.passed;

  return (
    <div
      style={{
        display: "grid",
        gridTemplate: "repeat(8, 1fr) / 2.8rem auto auto auto",
        gridAutoFlow: "column",
        gap: rem(4),
      }}
    >
      {orderedStrategyCards.map((card) => {
        return (
          <StrategyCardElement
            key={card.id}
            card={card}
            active={
              card.faction || !activeFactionId || card.invalid ? false : true
            }
            onClick={
              checksAndBalances ||
              card.faction ||
              !activeFactionId ||
              card.invalid ||
              viewOnly
                ? undefined
                : () =>
                    dataUpdate(
                      Events.AssignStrategyCardEvent(
                        activeFactionId,
                        card.id,
                        activeFactionId,
                      ),
                    )
            }
            fontSize={mobile ? 20 : 24}
          >
            <ChecksAndBalancesMenu
              factionId={activeFactionId}
              strategyCards={orderedStrategyCards}
              onSelect={(factionId) => {
                if (!activeFactionId) {
                  return;
                }
                dataUpdate(
                  Events.AssignStrategyCardEvent(
                    factionId,
                    card.id,
                    activeFactionId,
                  ),
                );
              }}
            />
          </StrategyCardElement>
        );
      })}
    </div>
  );
}

// The player who is picking: faction frame with their picking time, plus who
// is next.
function PickerFrame({
  activeFactionId,
  onDeckFactionId,
}: {
  activeFactionId: Optional<FactionId>;
  onDeckFactionId: Optional<FactionId>;
}) {
  const intl = useIntl();
  const turnTime = useDisplayedTurnTime();
  const onDeckColors = useFactionColors(onDeckFactionId ?? "Vuil'raith Cabal");

  if (!activeFactionId) {
    return (
      <div className={styles.PhaseComplete}>
        <FormattedMessage
          id="Gns4AS"
          description="Text showing that the current phase is complete"
          defaultMessage="{phase} Phase Complete"
          values={{ phase: phaseString("STRATEGY", intl) }}
        />
      </div>
    );
  }

  const factionTimer = (
    <FactionTimer
      active
      factionId={activeFactionId}
      style={
        turnTime
          ? { fontSize: rem(15), fontWeight: 700 }
          : { fontSize: rem(36), fontWeight: 800 }
      }
    />
  );

  return (
    <div className={styles.Picker}>
      <ActiveFrame
        factionId={activeFactionId}
        compact
        time={
          turnTime ? (
            <TimerDisplay
              time={turnTime.time}
              hideHours
              style={{
                fontSize: rem(36),
                fontWeight: 800,
                color: turnTime.color,
                transition: "color 300ms",
              }}
            />
          ) : (
            factionTimer
          )
        }
        subTime={turnTime ? factionTimer : undefined}
      />
      {onDeckFactionId ? (
        <div className={styles.OnDeck}>
          <FormattedMessage
            id="S0vXJt"
            description="Label showing that the specific player is up next."
            defaultMessage="On Deck"
          />
          <FactionIcon factionId={onDeckFactionId} size={20} />
          <span
            style={{
              color: onDeckColors.color,
              fontFamily: "var(--main-font)",
              fontWeight: 800,
            }}
          >
            <FactionComponents.Name factionId={onDeckFactionId} />
          </span>
        </div>
      ) : null}
    </div>
  );
}

export default function StrategyPhase() {
  const dataUpdate = useDataUpdate();
  // Agendas
  const aiRevolution = useAgenda("Anti-Intellectual Revolution");
  const armsReduction = useAgenda("Arms Reduction");
  const imperialArbiter = useAgenda("Imperial Arbiter");
  const newConstitution = useAgenda("New Constitution");

  // Techs
  const hacanHasQuantum = useFactionHasTech(
    "Emirates of Hacan",
    "Quantum Datahub Node",
  );
  const nekroHasQuantum = useFactionHasTech(
    "Nekro Virus",
    "Quantum Datahub Node",
  );
  const abilities = useAbilities();

  const qdnOwner = abilities["Quantum Datahub Node"]?.owner;

  const mapOrderedFactionIds = useOrderedFactionIds("MAP");
  const factionColors = useAllFactionColors();
  const strategyCards = useStrategyCards();
  const intl = useIntl();
  const viewOnly = useViewOnly();

  const activeFactionId = useActiveFactionId();
  const onDeckFactionId = useOnDeckFactionId();
  const round = useRound();

  const onDeckColors = onDeckFactionId
    ? factionColors[onDeckFactionId]
    : undefined;

  interface Ability {
    name: string;
    description: string;
  }

  function getStartOfStrategyPhaseAbilities() {
    let abilities: Partial<Record<FactionId | "Every Player", Ability[]>> = {};
    abilities["Every Player"] = [];
    if (
      aiRevolution &&
      aiRevolution.resolved &&
      aiRevolution.target === "Against" &&
      aiRevolution.activeRound === round
    ) {
      abilities["Every Player"].push({
        name: `${aiRevolution.name} [${intl.formatMessage({
          id: "SOC2Bh",
          defaultMessage: "Against",
          description: "Outcome choosing to vote down a law.",
        })}]`,
        description: aiRevolution.failedText ?? aiRevolution.description,
      });
    }
    if (
      armsReduction &&
      armsReduction.resolved &&
      armsReduction.target === "Against" &&
      armsReduction.activeRound === round
    ) {
      abilities["Every Player"].push({
        name: `${armsReduction.name} [${intl.formatMessage({
          id: "SOC2Bh",
          defaultMessage: "Against",
          description: "Outcome choosing to vote down a law.",
        })}]`,
        description: armsReduction.failedText ?? armsReduction.description,
      });
    }
    if (
      newConstitution &&
      newConstitution.resolved &&
      newConstitution.target === "For" &&
      newConstitution.activeRound === round
    ) {
      abilities["Every Player"].push({
        name: `${newConstitution.name} [${intl.formatMessage({
          id: "ymJxS0",
          defaultMessage: "For",
          description: "Outcome choosing to pass a law.",
        })}]`,
        description: newConstitution.passedText ?? newConstitution.description,
      });
    }
    if (abilities["Every Player"].length === 0) {
      delete abilities["Every Player"];
    }
    for (const factionId of mapOrderedFactionIds) {
      const factionAbilities: Ability[] = [];
      if (factionId === "Council Keleres") {
        factionAbilities.push({
          name: intl.formatMessage({
            id: "Council Keleres.Abilities.Council Patronage.Title",
            defaultMessage: "Council Patronage",
            description: "Title of Faction Ability: Council Patronage",
          }),
          description: intl.formatMessage({
            id: "Council Keleres.Abilities.Council Patronage.Description",
            defaultMessage:
              "Replenish your commodities at the start of the strategy phase, then gain 1 trade good.",
            description: "Description for Faction Ability: Council Patronage",
          }),
        });
      }
      if (factionAbilities.length > 0) {
        abilities[factionId] = factionAbilities;
      }
    }
    return abilities;
  }

  function hasStartOfStrategyPhaseAbilities() {
    for (const abilities of Object.values(getStartOfStrategyPhaseAbilities())) {
      if (abilities.length > 0) {
        return true;
      }
    }
    return false;
  }

  function hasEndOfStrategyPhaseAbilities() {
    if (mapOrderedFactionIds.includes("Naalu Collective")) {
      return true;
    }
    if (hacanHasQuantum) {
      return true;
    }
    if (nekroHasQuantum) {
      return true;
    }
    if (qdnOwner) {
      return true;
    }
    if (imperialArbiter && imperialArbiter.resolved && imperialArbiter.target) {
      return true;
    }
    return false;
  }

  function haveAllFactionsPicked() {
    const numFactions = mapOrderedFactionIds.length;
    let numPicked = Object.values(strategyCards).reduce((num, card) => {
      if (card.faction) {
        return num + 1;
      }
      return num;
    }, 0);
    if (numFactions === 3 || numFactions === 4) {
      return numFactions * 2 === numPicked;
    }
    return numFactions === numPicked;
  }

  const updatedStrategyCards = Object.values(strategyCards).map((card) => {
    const updatedCard = structuredClone(card);

    return updatedCard;
  });

  const orderedStrategyCards = sortStrategyCards(
    updatedStrategyCards,
    /* ignoreZero= */ true,
  );

  const giftFaction = Object.values(strategyCards).reduce(
    (faction: Optional<FactionId>, card) => {
      if (card.order === 0 && card.faction !== "Naalu Collective") {
        return card.faction;
      }
      return faction;
    },
    undefined,
  );

  return (
    <React.Fragment>
      <div className={styles.LeftColumn}>
        <PickerFrame
          activeFactionId={activeFactionId}
          onDeckFactionId={onDeckFactionId}
        />
        <PickOrder />
        {hasStartOfStrategyPhaseAbilities() ? (
          <div className="flexColumn">
            <FormattedMessage
              id="4PYolM"
              description="Text showing that something will occur at the start of a specific phase."
              defaultMessage="Start of {phase} Phase"
              values={{ phase: phaseString("STRATEGY", intl) }}
            />
            <ol className="flexColumn" style={{ alignItems: "stretch" }}>
              {objectEntries(getStartOfStrategyPhaseAbilities()).map(
                ([factionId, abilities]) => {
                  if (abilities.length === 0) {
                    return null;
                  }
                  const label =
                    factionId !== "Every Player" ? (
                      <FactionComponents.Name factionId={factionId} />
                    ) : (
                      factionId
                    );
                  return (
                    <NumberedItem key={factionId}>
                      <LabeledDiv
                        label={label}
                        color={
                          factionId !== "Every Player"
                            ? factionColors[factionId]?.color
                            : "var(--passed-text)"
                        }
                        borderColor={
                          factionId !== "Every Player"
                            ? factionColors[factionId]?.border
                            : "var(--passed-text)"
                        }
                      >
                        <div
                          className="flexColumn"
                          style={{ width: "100%", alignItems: "flex-start" }}
                        >
                          {abilities.map((ability) => {
                            return (
                              <InfoRow
                                key={ability.name}
                                infoTitle={ability.name}
                                infoContent={
                                  <InfoContent>
                                    <FormattedDescription
                                      description={ability.description}
                                    />
                                  </InfoContent>
                                }
                              >
                                {ability.name}
                              </InfoRow>
                            );
                          })}
                        </div>
                      </LabeledDiv>
                    </NumberedItem>
                  );
                },
              )}
            </ol>
          </div>
        ) : null}
        {haveAllFactionsPicked() && hasEndOfStrategyPhaseAbilities() ? (
          <div className="flexColumn">
            <FormattedMessage
              id="CG2MQj"
              description="Text showing that something will occur at the end of a specific phase."
              defaultMessage="End of {phase} Phase"
              values={{ phase: phaseString("STRATEGY", intl) }}
            />
            {mapOrderedFactionIds.includes("Naalu Collective") ? (
              <Selector
                hoverMenuLabel={
                  <FormattedMessage
                    id="Naalu Collective.Promissories.Gift of Prescience.Title"
                    description="Title of Faction Promissory: Gift of Prescience"
                    defaultMessage="Gift of Prescience"
                  />
                }
                selectedLabel={
                  <FormattedMessage
                    id="Naalu Collective.Promissories.Gift of Prescience.Title"
                    description="Title of Faction Promissory: Gift of Prescience"
                    defaultMessage="Gift of Prescience"
                  />
                }
                options={mapOrderedFactionIds
                  .filter((factionId) => factionId !== "Naalu Collective")
                  .map((factionId) => {
                    return { id: factionId, name: factionId };
                  })}
                toggleItem={(factionId, add) => {
                  const newFaction = add ? factionId : undefined;
                  dataUpdate(
                    Events.GiftOfPrescienceEvent(
                      newFaction ?? "Naalu Collective",
                    ),
                  );
                }}
                selectedItem={giftFaction}
                viewOnly={viewOnly}
              />
            ) : null}
            <QuantumDatahubNode
              factionId={"Emirates of Hacan"}
              strategyCards={orderedStrategyCards}
            />
            <QuantumDatahubNode
              factionId={"Nekro Virus"}
              strategyCards={orderedStrategyCards}
            />
            {qdnOwner ? (
              <QuantumDatahubNode
                factionId={qdnOwner}
                strategyCards={orderedStrategyCards}
              />
            ) : null}
            <ImperialArbiter strategyCards={orderedStrategyCards} />
          </div>
        ) : null}
      </div>
      <div className={styles.MainColumn}>
        <StrategyCardSelectList mobile={false} />
        {activeFactionId ? null : (
          <button
            className="primary"
            style={{ fontSize: rem(28) }}
            onClick={() => dataUpdate(Events.AdvancePhaseEvent())}
            disabled={viewOnly}
          >
            <FormattedMessage
              id="8/h2ME"
              description="Text on a button that will advance the game to a specific phase."
              defaultMessage="Advance to {phase} Phase"
              values={{ phase: phaseString("ACTION", intl) }}
            />
          </button>
        )}
      </div>
    </React.Fragment>
  );
}
