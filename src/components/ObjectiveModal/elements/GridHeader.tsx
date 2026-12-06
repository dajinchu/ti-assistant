import { CSSProperties, PropsWithChildren } from "react";
import styles from "../ObjectivePanel.module.scss";

export default function GridHeader({
  children,
  color,
}: PropsWithChildren<{ color?: string }>) {
  return (
    <div
      className={styles.gridHeader}
      style={{ "--edge": color ?? "var(--panel-4)" } as CSSProperties}
    >
      {children}
    </div>
  );
}
