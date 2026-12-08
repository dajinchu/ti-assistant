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
import { useActiveFactionId } from "../../../../../../../src/context/gameDataHooks";
import UndoSVG from "../../../../../../../src/icons/ui/Undo";
import { useUndo } from "../../../../../../../src/util/api/undo";
import { rem } from "../../../../../../../src/util/util";
import { StrategyCardSelectList } from "../../../main/phase/strategy/StrategyPhase";
import styles from "./Strategy.module.scss";
import TurnBanner from "./TurnBanner";
import { useUndoLabel } from "./VoteCard";
import WaitingCard from "./WaitingCard";
import tabs from "./Tabs.module.scss";
import { FormattedMessage } from "react-intl";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";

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
  const lastPickId =
    lastData?.action === "ASSIGN_STRATEGY_CARD" &&
    lastData.event.pickedBy === factionId
      ? lastData.event.id
      : undefined;
  // Every card you hold; only the pick just made can be undone from here.
  const myCards = sortStrategyCards(
    Object.values(strategyCards).filter((card) => card.faction === factionId),
  );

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
        <WaitingCard activeFactionId={activeFactionId} />
      ) : null}
      {myCards.length > 0 ? (
        <h3 className={tabs.GroupTitle}>
          <FormattedMessage
            id="dDe9l8"
            description="Phone, strategy phase: heading above the strategy cards the player has picked."
            defaultMessage="{count, plural, one {Your Strategy Card} other {Your Strategy Cards}}"
            values={{ count: myCards.length }}
          />
        </h3>
      ) : null}
      {myCards.map((card) => (
        <div key={card.id} className={styles.Settled}>
          <span className={styles.SettledCard}>
            <StrategyCardMini number={strategyCardNumber(card)} height={32} />
            {card.name}
          </span>
          {card.id === lastPickId ? (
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
          ) : null}
        </div>
      ))}
    </div>
  );
}
