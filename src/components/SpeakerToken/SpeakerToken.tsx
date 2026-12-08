import { Strings } from "../strings";
import styles from "./SpeakerToken.module.scss";

// The speaker token: a red plate with chamfered ends. Only for the speaker's
// row in the speaker order and the agenda step the speaker runs.
export default function SpeakerToken({ height = 24 }: { height?: number }) {
  return (
    <span
      className={styles.Token}
      style={{ height, width: height * 4.2, fontSize: height * 0.475 }}
    >
      <svg
        className={styles.Plate}
        viewBox="0 0 168 40"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M14 1H154L167 20L154 39H14L1 20Z"
          fill="#1a0b0d"
          stroke="var(--speaker-color)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M18 5H150L160 20L150 35H18L8 20Z"
          fill="none"
          stroke="var(--speaker-color)"
          strokeOpacity="0.35"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className={styles.Text}>
        <Strings.Speaker />
      </span>
    </span>
  );
}
