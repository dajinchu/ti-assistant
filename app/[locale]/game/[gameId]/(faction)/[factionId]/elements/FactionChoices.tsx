import { CSSProperties } from "react";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import styles from "./Give.module.scss";

function Choice({
  factionId,
  picked,
  disabled,
  onPick,
}: {
  factionId: FactionId;
  picked: boolean;
  disabled?: boolean;
  onPick: () => void;
}) {
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  return (
    <button
      className={`${styles.Choice} ${picked ? styles.picked : ""}`}
      style={{ "--fc": colors.color } as CSSProperties}
      aria-pressed={picked}
      disabled={disabled}
      onClick={onPick}
    >
      <FactionIcon factionId={factionId} size={26} />
      <span className={styles.ChoiceName}>
        {names.playerName || names.shortName}
      </span>
    </button>
  );
}

// A wrapped row of factions to pick from.
export default function FactionChoices({
  factions,
  picked,
  onPick,
  disabled,
}: {
  factions: FactionId[];
  picked?: FactionId | FactionId[];
  onPick: (factionId: FactionId) => void;
  disabled?: boolean;
}) {
  const isPicked = (id: FactionId) =>
    Array.isArray(picked) ? picked.includes(id) : picked === id;
  return (
    <div className={styles.Choices}>
      {factions.map((id) => (
        <Choice
          key={id}
          factionId={id}
          picked={isPicked(id)}
          disabled={disabled}
          onPick={() => onPick(id)}
        />
      ))}
    </div>
  );
}
