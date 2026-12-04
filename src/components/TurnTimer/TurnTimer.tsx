import { useContext } from "react";
import { SettingsContext } from "../../context/contexts";
import { useActionLog } from "../../context/dataHooks";
import { useGameState } from "../../context/stateDataHooks";
import { getFinalActionOfPreviousTurn } from "../../util/api/actionLog";
import { rem } from "../../util/util";
import TimerDisplay from "../TimerDisplay/TimerDisplay";
import { FormattedMessage } from "react-intl";
import {
  getTurnAlertState,
  TurnAlertState,
  useTurnAlerts,
} from "./useTurnAlerts";

const ALERT_COLORS: Record<TurnAlertState, string | undefined> = {
  NORMAL: undefined,
  CHIME_PASSED: "#e8c547",
  COUNTDOWN: "#ff9f43",
  TIME_UP: "#ff5c5c",
};

export default function TurnTimer({ gameTime }: { gameTime: number }) {
  const actionLog = useActionLog();
  const state = useGameState();
  const finalAction = getFinalActionOfPreviousTurn(actionLog);

  const { settings } = useContext(SettingsContext);

  const turnTime = finalAction
    ? Math.max(gameTime - (finalAction.gameSeconds ?? 0), 0)
    : 0;
  // Alerts only apply to individual player turns, not whole phases.
  const isPlayerTurn = state.phase === "STRATEGY" || state.phase === "ACTION";
  useTurnAlerts(turnTime, !!finalAction && isPlayerTurn);

  if (!settings["show-turn-timer"]) {
    return null;
  }

  if (!finalAction) {
    return null;
  }

  let label = (
    <FormattedMessage
      id="Hp1kqe"
      defaultMessage="Turn"
      description="A single player's turn."
    />
  );
  switch (state.phase) {
    case "AGENDA":
    case "STATUS":
      label = (
        <FormattedMessage
          id="rmSsKq"
          defaultMessage="Phase"
          description="A section of the game (e.g. Strategy Phase)."
        />
      );
      break;
  }

  return (
    <div style={{ width: "100%", whiteSpace: "nowrap" }}>
      <div
        className="flexColumn"
        style={{
          alignItems: "center",
          justifyContent: "center",
          gap: rem(4),
        }}
      >
        <TimerDisplay
          time={turnTime}
          label={label}
          width={120}
          style={{
            fontSize: rem(20),
            fontFamily: "var(--main-font)",
            color: isPlayerTurn
              ? ALERT_COLORS[getTurnAlertState(turnTime, settings)]
              : undefined,
            transition: "color 300ms",
          }}
        />
      </div>
    </div>
  );
}
