import { CSSProperties, ReactNode } from "react";

interface TimerDisplayProps {
  time: number;
  // Kept for existing callers; the display sizes itself to its text.
  width?: number;
  label?: ReactNode;
  hideHours?: boolean;
  style?: CSSProperties;
}

// Always the body font with tabular numerals so digits do not jump around as the
// time changes.
export default function TimerDisplay({
  time,
  label,
  hideHours = false,
  style = {},
}: TimerDisplayProps) {
  const hours = Math.min(Math.floor(time / 3600), 99);
  const minutes = Math.floor((time % 3600) / 60);
  const seconds = time % 60;

  const pad = (n: number) => n.toString().padStart(2, "0");
  const text =
    hideHours && hours === 0
      ? `${pad(minutes)}:${pad(seconds)}`
      : `${hours}:${pad(minutes)}:${pad(seconds)}`;

  const timerStyle: CSSProperties = {
    position: "relative",
    display: "inline-flex",
    justifyContent: "center",
    whiteSpace: "nowrap",
    lineHeight: 1,
    fontWeight: 700,
    ...style,
    fontFamily: "var(--primary-font)",
    fontVariantNumeric: "tabular-nums lining-nums",
    fontFeatureSettings: '"tnum" 1, "lnum" 1',
  };

  // Running clocks move on between the server render and hydration (devices
  // count from the shared game clock anchor), so the text is expected to differ.
  return (
    <div style={timerStyle} suppressHydrationWarning>
      {label ? (
        <div
          style={{
            position: "absolute",
            bottom: "100%",
            left: 0,
            marginBottom: "0.1rem",
            fontSize: "0.75rem",
            fontWeight: 600,
            lineHeight: 1,
            letterSpacing: 0,
          }}
        >
          {label}
        </div>
      ) : null}
      {text}
    </div>
  );
}
