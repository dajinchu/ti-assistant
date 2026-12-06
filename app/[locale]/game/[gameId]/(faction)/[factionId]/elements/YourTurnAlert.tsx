import { useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import { useActiveFactionId } from "../../../../../../../src/context/gameDataHooks";
import { usePhase } from "../../../../../../../src/context/stateDataHooks";
import styles from "./OffTurn.module.scss";

// True while this faction is up: picking a strategy card or taking an action.
function useIsMyTurn(factionId: FactionId) {
  const activeFactionId = useActiveFactionId();
  const phase = usePhase();
  return (
    activeFactionId === factionId &&
    (phase === "STRATEGY" || phase === "ACTION")
  );
}

// When the turn arrives while another tab is open: a bar above the tab bar
// that takes you to the Turn tab. Only on the change into your turn, not when
// the page loads mid-turn. It goes once you are on the Turn tab or the turn
// ends. Phones that can buzz do, whichever tab is showing.
export default function YourTurnAlert({
  factionId,
  onTurnTab,
  goToTurn,
}: {
  factionId: FactionId;
  onTurnTab: boolean;
  goToTurn: () => void;
}) {
  const myTurn = useIsMyTurn(factionId);
  const wasMyTurn = useRef(myTurn);
  const [alerted, setAlerted] = useState(false);

  useEffect(() => {
    if (myTurn && !wasMyTurn.current) {
      setAlerted(true);
      try {
        navigator.vibrate?.(200);
      } catch {
        // Not allowed before the page has been touched; the bar still shows.
      }
    }
    if (!myTurn) {
      setAlerted(false);
    }
    wasMyTurn.current = myTurn;
  }, [myTurn]);

  if (!alerted || !myTurn || onTurnTab) {
    return null;
  }

  return (
    <button className={styles.Alert} onClick={goToTurn}>
      <FactionIcon factionId={factionId} size={32} />
      <span className={styles.AlertTitle}>
        <span className={styles.AlertName}>
          <FormattedMessage
            id="HPbyPj"
            description="Label showing it is the viewing player's turn."
            defaultMessage="Your turn"
          />
        </span>
      </span>
      <span className={styles.AlertGo}>
        <FormattedMessage
          id="/rOy8m"
          description="Label on the alert that switches to the Turn tab when it becomes the viewing player's turn."
          defaultMessage="Go to Turn"
        />{" "}
        &rsaquo;
      </span>
    </button>
  );
}
