import { CSSProperties, ReactNode } from "react";
import { Optional } from "../../util/types/types";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../context/factionDataHooks";
import FactionIcon from "../FactionIcon/FactionIcon";
import styles from "./FactionChips.module.scss";

function Chip({
  factionId,
  selected,
  disabled,
  note,
  onClick,
}: {
  factionId: FactionId;
  selected: boolean;
  disabled: boolean;
  note?: ReactNode;
  onClick: () => void;
}) {
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  return (
    <button
      type="button"
      className={`${styles.Chip} ${selected ? styles.selected : ""}`}
      data-part="faction-chip"
      style={{ "--fc": colors.color } as CSSProperties}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      <FactionIcon factionId={factionId} size={26} />
      <span className={styles.Names}>
        <span className={styles.Name}>
          {names.playerName ?? names.shortName}
        </span>
        {note ? (
          <span className={styles.Note}>{note}</span>
        ) : names.playerName ? (
          <span className={styles.Short}>{names.shortName}</span>
        ) : null}
      </span>
    </button>
  );
}

// One-tap faction choice: a grid of cells (emblem, player, faction).
// Tapping the chosen one again clears it. `notes` replaces the faction line
// for a cell (e.g. who holds the speaker token now).
export default function FactionChips({
  factions,
  selected,
  invalid = [],
  notes = {},
  onSelect,
  viewOnly,
}: {
  factions: FactionId[];
  selected?: FactionId;
  invalid?: FactionId[];
  notes?: Partial<Record<FactionId, ReactNode>>;
  onSelect: (factionId: Optional<FactionId>) => void;
  viewOnly?: boolean;
}) {
  return (
    <div className={styles.Chips} data-part="faction-chips">
      {factions.map((id) => {
        const isSelected = id === selected;
        return (
          <Chip
            key={id}
            factionId={id}
            selected={isSelected}
            disabled={!!viewOnly || (invalid.includes(id) && !isSelected)}
            note={notes[id]}
            onClick={() => onSelect(isSelected ? undefined : id)}
          />
        );
      })}
    </div>
  );
}
