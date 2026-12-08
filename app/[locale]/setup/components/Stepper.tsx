import { useState } from "react";
import styles from "./Stepper.module.scss";

// A number with minus and plus buttons. The number can also be typed.
export default function Stepper({
  value,
  onChange,
  minValue = 0,
}: {
  value: number;
  onChange: (value: number) => void;
  minValue?: number;
}) {
  const [draft, setDraft] = useState<string | undefined>();

  function commit() {
    const parsed = parseInt(draft ?? "");
    if (!isNaN(parsed) && parsed >= minValue) {
      onChange(parsed);
    }
    setDraft(undefined);
  }

  return (
    <div className={styles.Stepper}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= minValue}
      >
        &minus;
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={draft ?? String(value)}
        onFocus={(e) => {
          setDraft(String(value));
          e.currentTarget.select();
        }}
        onChange={(e) => setDraft(e.currentTarget.value.replace(/\D/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
          }
        }}
      />
      <button type="button" onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}
