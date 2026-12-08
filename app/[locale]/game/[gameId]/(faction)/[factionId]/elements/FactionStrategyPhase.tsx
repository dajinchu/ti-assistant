import { CSSProperties } from "react";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import {
  StrategyCardMini,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import {
  useActionLog,
  useGameId,
  useStrategyCards,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useFactionColors } from "../../../../../../../src/context/factionDataHooks";
import {
  useActiveFactionId,
  useOrderedFactionIds,
} from "../../../../../../../src/context/gameDataHooks";
import TradeGoodSVG from "../../../../../../../src/icons/ui/TradeGood";
import UndoSVG from "../../../../../../../src/icons/ui/Undo";
import { useUndo } from "../../../../../../../src/util/api/undo";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";
import { rem } from "../../../../../../../src/util/util";
import { StrategyCardSelectList } from "../../../main/phase/strategy/StrategyPhase";
import styles from "./Strategy.module.scss";
import TurnBanner from "./TurnBanner";
import { useUndoLabel } from "./VoteCard";

export default function FactionStrategyPhase({
  factionId,
}: {
  factionId: FactionId;
}) {
  const activeFactionId = useActiveFactionId();
  const actionLog = useActionLog();
  const gameId = useGameId();
  const undo = useUndo();
  const viewOnly = useViewOnly();
  const undoLabel = useUndoLabel();
  const strategyCards = useStrategyCards();

  // ASSIGN_STRATEGY_CARD ends the turn, so the pick is the top of the log
  // rather than part of the current turn.
  const lastData = actionLog[0]?.data;
  const myPick =
    lastData?.action === "ASSIGN_STRATEGY_CARD" &&
    lastData.event.pickedBy === factionId
      ? strategyCards[lastData.event.id]
      : undefined;

  if (factionId === activeFactionId) {
    return (
      <div className="flexColumn" style={{ width: "100%", gap: rem(8) }}>
        <TurnBanner factionId={factionId} mine />
        <div
          className="flexColumn "
          style={{ alignItems: "stretch", width: "100%", gap: rem(4) }}
        >
          <StrategyCardSelectList mobile={true} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.Waiting}>
      {activeFactionId ? (
        <TurnBanner factionId={activeFactionId} mine={false} />
      ) : null}
      <PickOrder factionId={factionId} />
      {myPick ? (
        <div className={styles.Settled}>
          <span className={styles.SettledCard}>
            <StrategyCardMini number={strategyCardNumber(myPick)} height={32} />
            {myPick.name}
          </span>
          <button
            className={styles.UndoButton}
            disabled={viewOnly}
            aria-label={undoLabel}
            title={undoLabel}
            onClick={() => {
              undo(gameId);
            }}
          >
            <UndoSVG />
          </button>
        </div>
      ) : null}
      <CardList factionId={factionId} />
    </div>
  );
}

// Everyone's emblem in speaker order, which is pick order: picked players
// dimmed, the one picking now ringed in their colour, and you outlined.
function PickOrder({ factionId }: { factionId: FactionId }) {
  const order = useOrderedFactionIds("SPEAKER");
  const strategyCards = useStrategyCards();
  const activeFactionId = useActiveFactionId();
  const picked = new Set(
    Object.values(strategyCards).flatMap((card) =>
      card.faction ? [card.faction] : [],
    ),
  );
  return (
    <div className={styles.Order}>
      {order.map((id) => (
        <OrderChip
          key={id}
          factionId={id}
          mine={id === factionId}
          active={id === activeFactionId}
          done={picked.has(id) && id !== activeFactionId && id !== factionId}
        />
      ))}
    </div>
  );
}

function OrderChip({
  factionId,
  mine,
  active,
  done,
}: {
  factionId: FactionId;
  mine: boolean;
  active: boolean;
  done: boolean;
}) {
  const colors = useFactionColors(factionId);
  return (
    <span
      className={`${styles.Chip} ${mine ? styles.mine : ""} ${
        active ? styles.active : ""
      } ${done ? styles.done : ""}`}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <FactionIcon factionId={factionId} size={26} />
    </span>
  );
}

// The eight cards, read-only: who has each one, or what it is worth.
function CardList({ factionId }: { factionId: FactionId }) {
  const strategyCards = useStrategyCards();
  const cards = sortStrategyCards(Object.values(strategyCards), true);
  return (
    <div className={styles.Cards}>
      {cards.map((card) => {
        const number = strategyCardNumber(card);
        const tradeGoods = card.tradeGoods ?? 0;
        const taken = !!card.faction || !!card.invalid;
        return (
          <div
            key={card.id}
            className={`${styles.Card} ${taken ? styles.taken : ""} ${
              card.faction === factionId ? styles.mine : ""
            }`}
            style={{ "--cc": `var(--sc-${number})` } as CSSProperties}
          >
            <span className={styles.CardNumber}>{number}</span>
            <span className={styles.CardName}>{card.name}</span>
            {card.faction ? (
              <FactionLabel
                factionId={card.faction}
                layout="stacked"
                iconSize={24}
                className={styles.Holder}
              />
            ) : tradeGoods > 0 ? (
              <span className={styles.Goods}>
                {tradeGoods}
                <span className={styles.GoodsIcon}>
                  <TradeGoodSVG />
                </span>
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
