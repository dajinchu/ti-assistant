import { CSSProperties, PropsWithChildren, ReactNode } from "react";
import styles from "./Chip.module.scss";

export default function ChipGroup({
  children,
  label,
  style = {},
  className,
}: PropsWithChildren<{
  label?: ReactNode;
  style?: CSSProperties;
  className?: string;
}>) {
  if (label) {
    return (
      <div className={styles.ChipGroupOuter}>
        {label}
        <div
          className={`${styles.ChipGroup} ${className ?? ""}`}
          data-part="chip-group"
          style={style}
        >
          {children}
        </div>
      </div>
    );
  }
  return (
    <div className={`${styles.ChipGroup} ${className ?? ""}`}
          data-part="chip-group" style={style}>
      {children}
    </div>
  );
}
