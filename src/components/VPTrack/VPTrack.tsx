import { CSSProperties, useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
import { useOptions } from "../../context/dataHooks";
import {
  useManualFactionVPs,
  useScoredFactionVPs,
} from "../../context/gameDataHooks";
import styles from "./VPTrack.module.scss";

// Score track: one beam-edged cell per point needed to win (more if a faction
// has passed the target), scored cells raster-filled in the faction colour
// (--fc), then the numeral with a small VP unit. Renders two siblings so a
// parent grid can give the cells and the numeral their own fixed columns.
export default function VPTrack({
  factionId,
  trackClassName = "",
  numClassName = "",
}: {
  factionId: FactionId;
  trackClassName?: string;
  numClassName?: string;
}) {
  const options = useOptions();
  const vps = useManualFactionVPs(factionId) + useScoredFactionVPs(factionId);
  const cells = Math.max(options["victory-points"] || 10, vps);
  const fresh = useFreshRange(vps);
  return (
    <>
      <span className={`${styles.Track} ${trackClassName}`} title={`${vps} VP`}>
        {Array.from({ length: cells }, (_, i) => (
          <i
            key={i}
            className={`${i < vps ? styles.on : ""} ${
              fresh && i >= fresh[0] && i < fresh[1] ? styles.fresh : ""
            }`}
            style={
              fresh && i >= fresh[0]
                ? ({ "--n": i - fresh[0] } as CSSProperties)
                : undefined
            }
          />
        ))}
      </span>
      <span
        className={`${styles.Num} ${numClassName} ${fresh ? styles.fresh : ""}`}
      >
        <span className={styles.Digits}>{vps}</span>
        <small>
          <FormattedMessage
            id="neonVpShort"
            description="Short label for victory points."
            defaultMessage="VP"
          />
        </small>
      </span>
    </>
  );
}

// The cells just scored, [from, to), for a moment after the score goes up
// (not on first render, not when it goes down).
function useFreshRange(vps: number) {
  const previous = useRef(vps);
  const [fresh, setFresh] = useState<[number, number]>();
  useEffect(() => {
    const before = previous.current;
    previous.current = vps;
    if (vps <= before) {
      return;
    }
    setFresh([before, vps]);
    const timer = setTimeout(() => setFresh(undefined), 2400);
    return () => clearTimeout(timer);
  }, [vps]);
  return fresh;
}
