import { CSSProperties, ReactNode } from "react";
import styles from "./LabeledLine.module.scss";

interface LabeledLineProps {
  className?: string;
  color?: string;
  borderColor?: string;
  leftLabel?: ReactNode;
  label?: ReactNode;
  rightLabel?: ReactNode;
  style?: CSSProperties;
}

interface LabeledLineCSS extends CSSProperties {
  "--border-color": string;
  "--color": string;
}

export default function LabeledLine({
  className,
  leftLabel,
  label,
  rightLabel,
  style = {},
  color = "var(--foreground-color)",
  borderColor = "var(--hidden-border)",
}: LabeledLineProps) {
  const labeledLineStyle: LabeledLineCSS = {
    "--border-color": borderColor ?? color,
    "--color": color,
    ...style,
  };
  // One row: label, rule, label. The rule fills the space between, so the
  // labels need no backing colour to sit on it.
  return (
    <div
      className={`${styles.LabeledLine} ${className ?? ""}`}
      data-part="labeled-line"
      style={labeledLineStyle}
    >
      {leftLabel ? <div className={styles.label}>{leftLabel}</div> : null}
      <hr />
      {label ? (
        <>
          <div className={styles.label}>{label}</div>
          <hr />
        </>
      ) : null}
      {rightLabel ? <div className={styles.label}>{rightLabel}</div> : null}
    </div>
  );
}
