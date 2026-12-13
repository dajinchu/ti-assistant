import { CSSProperties } from "react";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import {
  StrategyCardMini,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import TimerDisplay from "../../../../../../../src/components/TimerDisplay/TimerDisplay";
import { useDisplayedTurnTime } from "../../../../../../../src/components/TurnTimer/TurnTimer";
import { useStrategyCards } from "../../../../../../../src/context/dataHooks";
import {
  useFactionColors,
  useIsFactionPassed,
} from "../../../../../../../src/context/factionDataHooks";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";
import { Optional } from "../../../../../../../src/util/types/types";
import styles from "./InitiativeList.module.scss";

type CardWithFaction = StrategyCard & { faction: FactionId };

// The round's turn order, read-only: for a player who has passed and would
// otherwise see nothing. One line per player in initiative order, with the
// strategy card(s) at the right edge and the turn timer on whoever is up.
export default function InitiativeList({
  activeFactionId,
  showTime = true,
}: {
  activeFactionId: Optional<FactionId>;
  // Off turn the waiting card above already shows the active player's clock.
  showTime?: boolean;
}) {
  const strategyCards = useStrategyCards();
  const cardsByFaction: Partial<Record<FactionId, CardWithFaction[]>> = {};
  sortStrategyCards(Object.values(strategyCards)).forEach((card) => {
    const faction = card.faction;
    if (!faction) {
      return;
    }
    (cardsByFaction[faction] ??= []).push({ ...card, faction });
  });

  return (
    <div className={styles.List}>
      {Object.entries(cardsByFaction).map(([factionId, cards]) => (
        <InitiativeRow
          key={factionId}
          factionId={factionId as FactionId}
          cards={cards}
          isActive={factionId === activeFactionId}
          showTime={showTime}
        />
      ))}
    </div>
  );
}

function InitiativeRow({
  factionId,
  cards,
  isActive,
  showTime,
}: {
  factionId: FactionId;
  cards: CardWithFaction[];
  isActive: boolean;
  showTime: boolean;
}) {
  const colors = useFactionColors(factionId);
  const passed = useIsFactionPassed(factionId);
  const turnTime = useDisplayedTurnTime();

  return (
    <div
      className={`${styles.Row} ${isActive ? styles.active : ""} ${
        passed ? styles.passed : ""
      }`}
      style={{ "--fc": colors.color, "--rc": colors.color } as CSSProperties}
    >
      <span className={styles.Emblem}>
        <FactionIcon factionId={factionId} size={24} />
      </span>
      <FactionLabel
        factionId={factionId}
        colored={!passed}
        className={styles.Who}
      />
      <span className={styles.Time}>
        {showTime && isActive && turnTime ? (
          <TimerDisplay
            time={turnTime.time}
            hideHours
            style={{
              fontWeight: 700,
              color: turnTime.color,
              transition: "color 300ms",
            }}
          />
        ) : null}
      </span>
      <span className={styles.Cards}>
        {cards.map((card) => (
          <span
            key={card.id}
            className={`${styles.Card} ${card.used ? styles.used : ""}`}
          >
            <span className={styles.CardName}>{card.name}</span>
            <StrategyCardMini
              number={strategyCardNumber(card)}
              height={28}
              played={!!card.used}
            />
          </span>
        ))}
      </span>
    </div>
  );
}
