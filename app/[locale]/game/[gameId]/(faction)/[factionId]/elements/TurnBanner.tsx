import { CSSProperties } from "react";
import { FormattedMessage } from "react-intl";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import TimerDisplay from "../../../../../../../src/components/TimerDisplay/TimerDisplay";
import { useDisplayedTurnTime } from "../../../../../../../src/components/TurnTimer/TurnTimer";
import {
  useActiveCombat,
  usePrimaryCompleted,
} from "../../../../../../../src/context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
  useAllSecondariesCompleted,
} from "../../../../../../../src/context/factionDataHooks";
import { FactionTimer } from "../../../../../../../src/Timer";
import styles from "./Turn.module.scss";

// Top of the Turn tab when a player is up: one row, whose turn on the left and
// the turn time on the right. With the turn timer turned off, their game total
// takes its place. Same time the main screen's active frame shows.
export default function TurnBanner({
  factionId,
  mine,
}: {
  factionId: FactionId;
  mine: boolean;
}) {
  const turnTime = useDisplayedTurnTime();
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const activeCombat = useActiveCombat();
  const primaryCompleted = usePrimaryCompleted();
  const allSecondariesCompleted = useAllSecondariesCompleted();

  const factionTimer = (
    <FactionTimer
      active={(!primaryCompleted || allSecondariesCompleted) && !activeCombat}
      factionId={factionId}
      hideHours
      style={
        turnTime
          ? { fontSize: "0.875rem", fontWeight: 700 }
          : { fontSize: "2.25rem", fontWeight: 800 }
      }
    />
  );

  return (
    <div
      className={styles.Banner}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <div className={styles.Who}>
        <FactionIcon factionId={factionId} size={28} />
        <div className={styles.WhoText}>
          <span className={styles.WhoName}>{names.name}</span>
          <span className={styles.WhoSub}>
            {mine ? (
              <FormattedMessage
                id="HPbyPj"
                description="Label showing it is the viewing player's turn."
                defaultMessage="Your turn"
              />
            ) : (
              names.playerName
            )}
          </span>
        </div>
      </div>
      <div className={styles.Time}>
        {turnTime ? (
          <>
            <TimerDisplay
              time={turnTime.time}
              hideHours
              style={{
                fontSize: "2.25rem",
                fontWeight: 800,
                lineHeight: 1,
                color: turnTime.color,
                transition: "color 300ms",
              }}
            />
            {/* The game total isn't shown on the phone, but stays mounted so
                this device keeps counting it. */}
            <span hidden>{factionTimer}</span>
          </>
        ) : (
          factionTimer
        )}
      </div>
    </div>
  );
}
