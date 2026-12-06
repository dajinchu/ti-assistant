import { CSSProperties, PropsWithChildren } from "react";
import styles from "../ObjectivePanel.module.scss";

export default function GridHeader({
  children,
  color,
  column,
}: PropsWithChildren<{ color?: string; column?: number }>) {
  return (
    <div
      className={styles.gHeader}
      style={
        {
          "--edge": color ?? "var(--panel-4)",
          gridColumn: column,
          gridRow: 2,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
