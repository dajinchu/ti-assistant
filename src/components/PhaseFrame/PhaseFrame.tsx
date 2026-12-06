import { PropsWithChildren, ReactNode } from "react";
import styles from "./PhaseFrame.module.scss";

// Ivory chamfered frame with a large uppercase title, for the main card of a
// phase (e.g. "Score Objectives").
export default function PhaseFrame({
  title,
  children,
}: PropsWithChildren<{ title: ReactNode }>) {
  return (
    <div className={styles.Frame}>
      <div className={styles.Inner}>
        <h2 className={styles.Title}>{title}</h2>
        <div className={styles.Body}>{children}</div>
      </div>
    </div>
  );
}
