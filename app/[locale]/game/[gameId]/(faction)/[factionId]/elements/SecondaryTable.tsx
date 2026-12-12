import { CSSProperties } from "react";
import { FormattedMessage } from "react-intl";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import {
  useFactionColors,
  useFactionDisplayNameObject,
  useFactionSecondary,
} from "../../../../../../../src/context/factionDataHooks";
import {
  useActiveFactionId,
  useCompleteOrderedFactionIds,
} from "../../../../../../../src/context/gameDataHooks";
import NeonWindow from "./NeonWindow";
import styles from "./OffTurn.module.scss";

function TableRow({
  factionId,
  viewer,
}: {
  factionId: FactionId;
  viewer: boolean;
}) {
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const secondary = useFactionSecondary(factionId);

  let state;
  let tone;
  switch (secondary) {
    case "DONE":
      tone = styles.done;
      state = (
        <FormattedMessage
          id="neonSecondaryDone"
          description="Phone secondary table: this player has used the secondary."
          defaultMessage="Done"
        />
      );
      break;
    case "SKIPPED":
      tone = styles.skipped;
      state = (
        <FormattedMessage
          id="neonSecondarySkipped"
          description="Phone secondary table: this player skipped the secondary."
          defaultMessage="Skipped"
        />
      );
      break;
    default:
      tone = viewer ? styles.deciding : "";
      state = viewer ? (
        <FormattedMessage
          id="neonSecondaryDeciding"
          description="Phone secondary table: the viewing player has not chosen yet."
          defaultMessage="Deciding"
        />
      ) : (
        <FormattedMessage
          id="neonSecondaryWaiting"
          description="Phone secondary table: another player has not chosen yet."
          defaultMessage="Waiting"
        />
      );
  }

  return (
    <div
      className={styles.TableRow}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <FactionIcon factionId={factionId} size={26} />
      <span className={styles.TableName}>
        {names.playerName ?? names.shortName}
      </span>
      {names.playerName ? (
        <span className={styles.TableShort}>{names.shortName}</span>
      ) : null}
      <span className={`${styles.TableState} ${tone}`}>{state}</span>
    </div>
  );
}

// Everyone else's answer to the strategy card's secondary.
export default function SecondaryTable({ viewerId }: { viewerId: FactionId }) {
  const activeFactionId = useActiveFactionId();
  const order = useCompleteOrderedFactionIds("INITIATIVE");
  const others = order.filter((id) => id !== activeFactionId);
  if (others.length === 0) {
    return null;
  }
  return (
    <NeonWindow
      color="var(--neon-blue)"
      label={
        <FormattedMessage
          id="neonTable"
          description="Phone: title of the window listing every other player and their secondary status."
          defaultMessage="Table"
        />
      }
    >
      <div className={styles.Table}>
        {others.map((id) => (
          <TableRow key={id} factionId={id} viewer={id === viewerId} />
        ))}
      </div>
    </NeonWindow>
  );
}
