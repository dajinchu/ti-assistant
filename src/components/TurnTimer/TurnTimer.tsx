import { useContext } from "react";
import { SettingsContext } from "../../context/contexts";
import {
  useActionLog,
  useCombats,
  usePrimaryCompleted,
  useTimers,
} from "../../context/dataHooks";
import { useAllSecondariesCompleted } from "../../context/factionDataHooks";
import { useGameState } from "../../context/stateDataHooks";
import { getCombatSeconds } from "../../util/actionLog";
import { useNow } from "../../util/useNow";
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

// Seconds of the current player's turn, not counting combat time.
function useTurnSeconds(gameTime: number) {
  const actionLog = useActionLog();
  const finalAction = getFinalActionOfPreviousTurn(actionLog);
  const combats = useCombats();
  const now = useNow(combats.some((combat) => combat.endMillis === undefined));

  const turnTime = finalAction
    ? Math.max(
        gameTime -
          (finalAction.gameSeconds ?? 0) -
          getCombatSeconds(combats, now ?? 0),
        0,
      )
    : 0;
  return { turnTime, hasTurn: !!finalAction };
}

// The turn time for display in a phase body, coloured by alert state. Returns
// undefined when the player has turned the turn timer off or there is no turn
// yet.
export function useDisplayedTurnTime() {
  const timers = useTimers();
  const { settings } = useContext(SettingsContext);
  const { turnTime, hasTurn } = useTurnSeconds(timers.game ?? 0);
  if (!settings["show-turn-timer"] || !hasTurn) {
    return undefined;
  }
  const state = getTurnAlertState(turnTime, settings);
  return {
    time: turnTime,
    color: ALERT_COLORS[state],
    state,
  };
}

// Drives turn alerts. The time itself is shown in each phase's body, so the
// header mounts this with `hidden`.
export default function TurnTimer({
  gameTime,
  hidden = false,
}: {
  gameTime: number;
  hidden?: boolean;
}) {
  const state = useGameState();
  const { turnTime, hasTurn } = useTurnSeconds(gameTime);
  const finalAction = hasTurn ? true : undefined;

  const { settings } = useContext(SettingsContext);
  const primaryCompleted = usePrimaryCompleted();
  const allSecondariesCompleted = useAllSecondariesCompleted();

  // Alerts only apply to individual player turns, not whole phases.
  const isPlayerTurn = state.phase === "STRATEGY" || state.phase === "ACTION";
  // Secondaries are usually quick, so stay quiet while they are resolved.
  const resolvingSecondaries = primaryCompleted && !allSecondariesCompleted;
  useTurnAlerts(
    turnTime,
    !!finalAction && isPlayerTurn && !resolvingSecondaries,
  );

  if (hidden) {
    return null;
  }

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
