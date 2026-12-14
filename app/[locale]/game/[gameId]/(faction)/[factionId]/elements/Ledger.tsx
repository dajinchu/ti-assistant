import { CSSProperties, PropsWithChildren, ReactNode } from "react";
import { IntlShape } from "react-intl";
import { SheetFrame } from "../../../../../../../src/components/PickerSheet/PickerSheet";
import { useViewOnly } from "../../../../../../../src/context/dataHooks";
import {
  useAllFactionColors,
  useFactions,
} from "../../../../../../../src/context/factionDataHooks";
import { objectiveTypeString } from "../../../../../../../src/util/strings";
import styles from "./Ledger.module.scss";

// Pieces shared by the Objectives tab's ledger: section labels, rows that
// open a page, the page itself, and the per-player pick rows on it.

export function usePlayerName() {
  const factions = useFactions();
  return (id: FactionId) =>
    factions[id]?.playerName || factions[id]?.shortname || id;
}

// A player's name in their colour.
export function Who({ factionId }: { factionId: FactionId }) {
  const colors = useAllFactionColors();
  const name = usePlayerName();
  return (
    <b
      className={styles.Who}
      style={{ "--fc": colors[factionId]?.color } as CSSProperties}
    >
      {name(factionId)}
    </b>
  );
}

export function SectionLabel({
  color,
  children,
}: PropsWithChildren<{ color: string }>) {
  return (
    <h3 className={styles.Label} style={{ "--lc": color } as CSSProperties}>
      {children}
    </h3>
  );
}

// One dot per player: filled when they have it, ringed for the viewer.
export function Dots({
  order,
  on,
  viewer,
}: {
  order: FactionId[];
  on: (id: FactionId) => boolean;
  viewer: FactionId;
}) {
  const colors = useAllFactionColors();
  return (
    <span className={styles.Dots} aria-hidden>
      {order.map((id) => (
        <i
          key={id}
          data-on={on(id) ? "" : undefined}
          data-you={id === viewer ? "" : undefined}
          style={{ "--fc": colors[id]?.color } as CSSProperties}
        />
      ))}
    </span>
  );
}

// A ledger row. With onClick it opens a page (and ends in a chevron).
export function LedgerRow({
  mark,
  lit,
  title,
  detail,
  side,
  onClick,
}: {
  mark?: boolean;
  lit?: boolean;
  title: ReactNode;
  detail?: ReactNode;
  side?: ReactNode;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className={styles.Mark} aria-hidden>
        {mark ? "✓" : ""}
      </span>
      <span className={styles.Text}>
        <span className={styles.Name}>{title}</span>
        {detail ? <span className={styles.Detail}>{detail}</span> : null}
      </span>
      {side}
      {onClick ? <span className={styles.Chevron} aria-hidden /> : null}
    </>
  );
  if (!onClick) {
    return (
      <div className={styles.Row} data-lit={lit ? "" : undefined}>
        {body}
      </div>
    );
  }
  return (
    <button
      type="button"
      className={styles.Row}
      data-lit={lit ? "" : undefined}
      onClick={onClick}
      aria-haspopup="dialog"
    >
      {body}
    </button>
  );
}

// A row with a small key on the left and a sentence on the right.
export function KeyRow({
  label,
  children,
  onClick,
}: PropsWithChildren<{ label: ReactNode; onClick?: () => void }>) {
  const body = (
    <>
      <span className={styles.Key}>{label}</span>
      <span className={styles.Value}>{children}</span>
      {onClick ? <span className={styles.Chevron} aria-hidden /> : null}
    </>
  );
  if (!onClick) {
    return <div className={`${styles.Row} ${styles.KeyRow}`}>{body}</div>;
  }
  return (
    <button
      type="button"
      className={`${styles.Row} ${styles.KeyRow}`}
      onClick={onClick}
      aria-haspopup="dialog"
    >
      {body}
    </button>
  );
}

// A full page on the phone (a window on wide screens).
export function LedgerPage({
  title,
  onClose,
  children,
}: PropsWithChildren<{ title: ReactNode; onClose: () => void }>) {
  return (
    <SheetFrame title={title} onClose={onClose} tall>
      <div className={styles.Page}>{children}</div>
    </SheetFrame>
  );
}

export function PageText({ children }: PropsWithChildren) {
  return <div className={styles.PageText}>{children}</div>;
}

// One choice on a page: a ring in the player's colour (filled when on), the
// player and faction, and an optional state word at the right.
export function PickRow({
  factionId,
  label,
  on,
  state,
  disabled,
  onClick,
}: {
  factionId?: FactionId;
  label?: ReactNode;
  on: boolean;
  state?: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  const viewOnly = useViewOnly();
  const colors = useAllFactionColors();
  const factions = useFactions();
  const name = usePlayerName();
  const faction = factionId ? factions[factionId] : undefined;
  return (
    <button
      type="button"
      className={styles.Pick}
      data-on={on ? "" : undefined}
      aria-pressed={on}
      disabled={viewOnly || disabled}
      onClick={onClick}
      style={
        {
          "--fc": factionId ? colors[factionId]?.color : "var(--neon-dim)",
        } as CSSProperties
      }
    >
      <i className={styles.Ring} aria-hidden />
      <span className={styles.PickName}>
        {label ??
          (factionId ? (
            <>
              {name(factionId)}
              {faction?.playerName ? (
                <span className={styles.PickFaction}>
                  {" · "}
                  {faction.shortname}
                </span>
              ) : null}
            </>
          ) : null)}
      </span>
      {state ? <span className={styles.State}>{state}</span> : null}
    </button>
  );
}

export function stagePoints(
  objective: Objective,
  intl: IntlShape,
  kind?: string,
) {
  return intl.formatMessage(
    {
      id: "neonObjStagePoints",
      description:
        "Under an objective's name: its kind (Stage I, Stage II, Secrets…) and how many victory points it is worth.",
      defaultMessage:
        "{kind} · {points, plural, one {# point} other {# points}}",
    },
    {
      kind: kind ?? objectiveTypeString(objective.type, intl),
      points: objective.points,
    },
  );
}
