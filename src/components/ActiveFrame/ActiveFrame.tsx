import dynamic from "next/dynamic";
import { CSSProperties, PropsWithChildren, ReactNode } from "react";
import { FormattedMessage } from "react-intl";
import { useOptions } from "../../context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../context/factionDataHooks";
import { useSpeaker } from "../../context/stateDataHooks";
import FactionIcon from "../FactionIcon/FactionIcon";
import styles from "./ActiveFrame.module.scss";

const FactionPanel = dynamic(() => import("../FactionPanel"), {
  loading: () => <div className="popupIcon">&#x24D8;</div>,
  ssr: false,
});

interface ActiveFrameCSS extends CSSProperties {
  "--fc": string;
}

// The framed card for the player whose turn it is: large faction name and
// emblem in the faction colour, the time that matters on the right.
export default function ActiveFrame({
  factionId,
  time,
  subTime,
  children,
  compact = false,
  hideInfo = false,
  style,
}: PropsWithChildren<{
  factionId: FactionId;
  // Large time, top right.
  time?: ReactNode;
  // Small time under it.
  subTime?: ReactNode;
  // Narrow variant for the left column: time moves under the name.
  compact?: boolean;
  // No faction-sheet button (strategy phase).
  hideInfo?: boolean;
  style?: CSSProperties;
}>) {
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const options = useOptions();
  const speaker = useSpeaker();

  // The longest word caps the size too, otherwise it gets split mid-word.
  // A line holds about 12rem (compact) or 18rem of uppercase text.
  const longestWord = Math.max(...names.name.split(/\s+/).map((w) => w.length));
  const nameSize = compact
    ? Math.min(names.name.length > 14 ? 1.375 : 1.875, 12 / longestWord)
    : Math.min(
        names.name.length > 16 ? 1.5 : names.name.length > 11 ? 2 : 2.75,
        Math.max(1.25, 18 / longestWord),
      );

  return (
    <div
      className={`${styles.Frame} ${compact ? styles.compact : ""}`}
      style={{ "--fc": colors.color, ...style } as ActiveFrameCSS}
    >
      <span className="nf" aria-hidden>
        <i />
      </span>
      <div className={styles.Inner}>
        <div className={styles.Band}></div>
        <div className={styles.Head}>
          <div className={styles.Emblem}>
            <FactionIcon factionId={factionId} size="100%" />
          </div>
          <div className={styles.Who}>
            <div className={styles.Name} style={{ fontSize: `${nameSize}rem` }}>
              {names.name}
              {hideInfo ? null : (
                <span className={styles.Info}>
                  <FactionPanel factionId={factionId} options={options} />
                </span>
              )}
            </div>
            <div className={styles.Sub}>
              {names.playerName ? <span>{names.playerName}</span> : null}
              {speaker === factionId ? (
                <span className={styles.Tag}>
                  <FormattedMessage
                    id="knjCH0"
                    description="The title of the player that has the Speaker token."
                    defaultMessage="Speaker"
                  />
                </span>
              ) : null}
            </div>
          </div>
          <div className={styles.Times}>
            {time ? <div className={styles.Time}>{time}</div> : null}
            {subTime ? <div className={styles.SubTime}>{subTime}</div> : null}
          </div>
        </div>
        {children ? <div className={styles.Body}>{children}</div> : null}
      </div>
    </div>
  );
}
