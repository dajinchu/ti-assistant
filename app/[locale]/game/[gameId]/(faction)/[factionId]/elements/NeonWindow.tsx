import { CSSProperties, PropsWithChildren, ReactNode } from "react";
import styles from "./NeonWindow.module.scss";

// A neon window: framed panel in one colour with its title in a raised tab.
export default function NeonWindow({
  label,
  color = "var(--neon-violet)",
  className = "",
  compact,
  style,
  children,
}: PropsWithChildren<{
  label?: ReactNode;
  color?: string;
  className?: string;
  // Denser padding for windows stacked several deep on a phone.
  compact?: boolean;
  style?: CSSProperties;
}>) {
  return (
    <div
      className={`${styles.Window} ${label ? styles.Tabbed : ""} ${className}`}
      data-compact={compact ? "" : undefined}
      style={{ "--wc": color, ...style } as CSSProperties}
    >
      <span className="nf" aria-hidden>
        <i />
      </span>
      {label ? <span className="nfTab">{label}</span> : null}
      <div className={styles.Body}>{children}</div>
    </div>
  );
}
