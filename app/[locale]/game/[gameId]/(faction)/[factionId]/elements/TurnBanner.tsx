import { CSSProperties, ReactNode } from "react";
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

// Top of the Turn tab when a player is up: a "YOUR TURN" window with the turn
// time huge and the player's game total under it. With the turn timer turned
// off, their game total takes the big slot. Same time the main screen's
// active frame shows. `pick` is the strategy phase's slimmer "YOUR PICK"
// window: what pick this is on the left, the time on the right.
export default function TurnBanner({
  factionId,
  mine,
  pick,
}: {
  factionId: FactionId;
  mine: boolean;
  pick?: ReactNode;
}) {
  const turnTime = useDisplayedTurnTime();
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const activeCombat = useActiveCombat();
  const primaryCompleted = usePrimaryCompleted();
  const allSecondariesCompleted = useAllSecondariesCompleted();

  const active =
    (!primaryCompleted || allSecondariesCompleted) && !activeCombat;
  const bigStyle: CSSProperties = {
    color: turnTime?.color,
    transition: "color 300ms",
  };

  const tab = pick ? (
    <FormattedMessage
      id="neonYourPick"
      description="Phone, strategy phase: title of the window shown while it is the viewing player's pick."
      defaultMessage="Your pick"
    />
  ) : mine ? (
    <FormattedMessage
      id="HPbyPj"
      description="Label showing it is the viewing player's turn."
      defaultMessage="Your turn"
    />
  ) : (
    (names.playerName ?? names.name)
  );

  return (
    <div
      className={`${styles.Banner} ${pick ? styles.Pick : ""}`}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <span className="nf" aria-hidden>
        <i />
      </span>
      <span className={`nfTab ${styles.BannerTab}`}>{tab}</span>
      {mine ? null : (
        <div className={styles.Who}>
          <FactionIcon factionId={factionId} size={28} />
          <span className={styles.WhoName}>{names.name}</span>
        </div>
      )}
      {pick ? <div className={styles.PickText}>{pick}</div> : null}
      <div className={styles.Big}>
        {turnTime ? (
          <TimerDisplay time={turnTime.time} hideHours style={bigStyle} />
        ) : (
          <FactionTimer active={active} factionId={factionId} hideHours />
        )}
      </div>
      {/* The game total; it stays mounted so this device keeps counting. */}
      {turnTime ? (
        <div className={styles.Total} hidden={!!pick}>
          <FormattedMessage
            id="neonTotalTime"
            description="Label before a player's total time used in the game so far."
            defaultMessage="Total"
          />
          <span aria-hidden>:</span>
          <FactionTimer active={active} factionId={factionId} />
        </div>
      ) : null}
    </div>
  );
}
