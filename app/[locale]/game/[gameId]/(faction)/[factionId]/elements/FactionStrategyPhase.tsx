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
    </div>
  );
}
