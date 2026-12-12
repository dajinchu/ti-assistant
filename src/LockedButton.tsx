import { CSSProperties, useState } from "react";
import { useIntl } from "react-intl";
import styles from "./LockedButton.module.scss";
import BeamSVG from "./icons/BeamSVG";

export function LockedButtons({
  buttons,
  style = {},
  unlocked,
  viewOnly,
}: {
  buttons: {
    text: string;
    className?: string;
    style?: CSSProperties;
    onClick: () => void;
    primary: boolean;
  }[];
  buttonStyle?: CSSProperties;
  style?: CSSProperties;
  unlocked: boolean;
  viewOnly?: boolean;
}) {
  const [locked, setLocked] = useState(true);
  const intl = useIntl();

  return (
    <div className="flexRow" style={style}>
      {!unlocked && !viewOnly ? (
        <button
          className={`${styles.Lock} ${locked ? "" : styles.open}`}
          aria-pressed={!locked}
          aria-label={
            locked
              ? intl.formatMessage({
                  id: "neonUnlock",
                  defaultMessage: "Unlock",
                  description: "Accessible label of the padlock that unlocks the advance-phase buttons.",
                })
              : intl.formatMessage({
                  id: "neonLock",
                  defaultMessage: "Lock",
                  description: "Accessible label of the padlock that locks the advance-phase buttons again.",
                })
          }
          onClick={() => setLocked(!locked)}
        >
          <LockGlyph open={!locked} />
        </button>
      ) : null}
      {buttons.map((button) => {
        return (
          <button
            key={button.text}
            className={`${button.className ?? ""} ${button.primary ? "primary" : "outline"}`}
            disabled={(!unlocked && locked) || viewOnly}
            onClick={button.onClick}
            style={button.style ?? {}}
          >
            {button.text}
          </button>
        );
      })}
    </div>
  );
}

// Neon padlock: square body with a keyhole; the shackle lifts and swings
// open when unlocked.
export function LockGlyph({ open = false }: { open?: boolean }) {
  return (
    <BeamSVG viewBox="0 0 20 24" width="20" height="24" aria-hidden>
      <path
        className={styles.Shackle}
        d={open ? "M6 11 V6.5 a4 4 0 0 1 8 0" : "M6 11 V7 a4 4 0 0 1 8 0 V11"}
        strokeLinecap="square"
      />
      <path d="M3 11 H17 V20 L15 22 H3 Z" strokeLinejoin="miter" />
      <path d="M10 14.5 V18" strokeLinecap="square" />
    </BeamSVG>
  );
}
