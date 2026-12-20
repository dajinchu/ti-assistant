import { use } from "react";
import { DatabaseFnsContext } from "../../context/contexts";
import { updateGameData } from "./handler";
import { getOppositeHandler } from "./opposite";
import { updateActionLog } from "./update";
import { LogTop, clearRedo, popRedo, pushRedo } from "../redo";
import { getHandler } from "./gameLog";
import { reportUpdateFailed } from "./updateError";
import { poster } from "./util";

export function useUndo() {
  const databaseFns = use(DatabaseFnsContext);
  return async (gameId: string) => {
    const data: GameUpdateData = {
      action: "UNDO",
    };

    const now = Date.now();
    const gameTime: number = databaseFns.getValue("timers.game") ?? 0;

    const log: ActionLogEntry<GameUpdateData>[] =
      databaseFns.getValue("actionLog") ?? [];
    const undone = log[0];
    const second = log[1];
    const expectedTop: LogTop | undefined = second
      ? {
          timestamp: second.timestampMillis,
          action: second.data.action,
          length: log.length - 1,
        }
      : undefined;

    const updatePromise = poster(
      `/api/${gameId}/dataUpdate`,
      data,
      now,
      gameTime,
    );

    databaseFns.update((storedGameData) => {
      const actionLog = storedGameData.actionLog ?? [];
      let actionToUndo = actionLog[0];
      if (!actionToUndo) {
        return storedGameData;
      }

      const handler = getOppositeHandler(storedGameData, actionToUndo.data);
      if (!handler) {
        return storedGameData;
      }

      if (!handler.validate()) {
        return storedGameData;
      }

      const gameTimer = storedGameData.timers?.game;

      updateGameData(storedGameData, handler.getUpdates());
      updateActionLog(storedGameData, handler, now, gameTimer ?? 0);

      if (storedGameData.timers) {
        storedGameData.timers.paused = false;
      }

      return storedGameData;
    }, "CLIENT");

    const afterLog: ActionLogEntry<GameUpdateData>[] =
      databaseFns.getValue("actionLog") ?? [];
    const applied =
      !!undone && afterLog[0]?.timestampMillis !== undone.timestampMillis;
    if (applied) {
      pushRedo(gameId, undone.data, expectedTop);
      databaseFns.trackPending(updatePromise);
    }

    try {
      return await updatePromise;
    } catch (error) {
      clearRedo();
      reportUpdateFailed(error);
      databaseFns.reset();
    }
  };
}

// Sends the most recently undone update again, exactly like the original tap.
export function useRedo() {
  const databaseFns = use(DatabaseFnsContext);
  return async (gameId: string) => {
    const data = popRedo(gameId);
    if (!data) {
      return;
    }
    const sent = structuredClone(data);
    const now = Date.now();
    const gameTime: number = databaseFns.getValue("timers.game") ?? 0;

    let valid = false;
    databaseFns.update((storedGameData) => {
      const handler = getHandler(storedGameData, sent);
      if (!handler || !handler.validate()) {
        return storedGameData;
      }
      valid = true;
      updateGameData(storedGameData, handler.getUpdates());
      const gameTimer = storedGameData.timers?.game;
      updateActionLog(storedGameData, handler, now, gameTimer ?? 0);
      if (storedGameData.timers) {
        storedGameData.timers.paused = false;
      }
      return storedGameData;
    }, "CLIENT");

    if (!valid) {
      clearRedo();
      return;
    }

    try {
      return await poster(`/api/${gameId}/dataUpdate`, sent, now, gameTime);
    } catch (error) {
      clearRedo();
      reportUpdateFailed(error);
      databaseFns.reset();
    }
  };
}
