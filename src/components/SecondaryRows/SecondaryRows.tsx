import { CSSProperties, ReactNode } from "react";
import { FormattedMessage } from "react-intl";
import { useViewOnly } from "../../context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
  useFactionSecondary,
} from "../../context/factionDataHooks";
import { FactionSecondaryTimer } from "../../Timer";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import FactionIcon from "../FactionIcon/FactionIcon";
import styles from "./SecondaryRows.module.scss";

function Row({
  factionId,
  primaryCompleted,
  extra,
}: {
  factionId: FactionId;
  primaryCompleted: boolean;
  extra?: ReactNode;
}) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const secondary = useFactionSecondary(factionId);
  const timerActive = primaryCompleted && secondary === "PENDING";

  // Tap cycles: waiting -> done -> skipped -> waiting.
  const next =
    secondary === "DONE"
      ? "SKIPPED"
      : secondary === "SKIPPED"
        ? "PENDING"
        : "DONE";
  const tone =
    secondary === "DONE"
      ? styles.done
      : secondary === "SKIPPED"
        ? styles.skipped
        : styles.waiting;

  const row = (
    <button
      type="button"
      className={`${styles.Row} ${tone}`}
      style={{ "--fc": colors.color } as CSSProperties}
      disabled={viewOnly}
      onClick={() => dataUpdate(Events.MarkSecondaryEvent(factionId, next))}
    >
      <FactionIcon factionId={factionId} size={24} />
      <span className={styles.Name}>{names.playerName ?? names.shortName}</span>
      {names.playerName ? (
        <span className={styles.Short}>{names.shortName}</span>
      ) : null}
      <span className={styles.Meta}>
        <span className={styles.Timer}>
          <FactionSecondaryTimer
            factionId={factionId}
            active={timerActive}
            style={{ width: "auto", fontSize: "inherit" }}
          />
        </span>
        <span className={styles.State}>
          {secondary === "DONE" ? (
            <FormattedMessage
              id="neonSecondaryDone"
              description="Phone secondary table: this player has used the secondary."
              defaultMessage="Done"
            />
          ) : secondary === "SKIPPED" ? (
            <FormattedMessage
              id="neonSecondarySkipped"
              description="Phone secondary table: this player skipped the secondary."
              defaultMessage="Skipped"
            />
          ) : (
            <FormattedMessage
              id="neonSecondaryWaiting"
              description="Phone secondary table: another player has not chosen yet."
              defaultMessage="Waiting"
            />
          )}
        </span>
      </span>
    </button>
  );

  if (!extra) {
    return row;
  }
  // A control of the player's own (a research picker) under the row, inside
  // the same cell.
  return (
    <div
      className={`${styles.Cell} ${tone}`}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      {row}
      <div className={styles.Extra}>{extra}</div>
    </div>
  );
}

// Everyone else's secondary as table rows: who, their secondary time, and
// where they stand. Tapping a row cycles it.
export default function SecondaryRows({
  factionIds,
  primaryCompleted,
  columns = 1,
  extra,
}: {
  factionIds: FactionId[];
  primaryCompleted: boolean;
  columns?: 1 | 3;
  // Per-player content drawn inside that player's cell.
  extra?: (factionId: FactionId) => ReactNode;
}) {
  return (
    <div
      className={`${styles.Rows} ${columns === 3 ? styles.cells : ""}`}
      role="group"
    >
      {factionIds.map((id) => (
        <Row
          key={id}
          factionId={id}
          primaryCompleted={primaryCompleted}
          extra={extra?.(id)}
        />
      ))}
    </div>
  );
}
