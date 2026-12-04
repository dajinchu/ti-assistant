"use client";

import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  Unsubscribe,
} from "firebase/firestore";
import { use, useEffect } from "react";
import DBConnection from "../../src/data/DBConnection";
import { ActionLog } from "../../src/util/types/types";
import {
  mergeServerTimers,
  resetKnownServerTimers,
  setKnownServerTimers,
} from "../util/timerSync";
import { DatabaseFnsContext } from "./contexts";

export default function DBListener({
  gameId,
  archive,
}: {
  gameId: string;
  archive: boolean;
}) {
  const databaseFns = use(DatabaseFnsContext);

  useEffect(() => {
    const db = DBConnection.get();

    const unlistenFns: Unsubscribe[] = [];
    resetKnownServerTimers();

    const gameCollection = archive ? "archive" : "games";
    const timerCollection = archive ? "archiveTimers" : "timers";

    const actionLogQuery = query(
      collection(db, gameCollection, gameId, "actionLog"),
      orderBy("timestampMillis", "desc"),
      limit(10000),
    );
    unlistenFns.push(
      onSnapshot(actionLogQuery, (querySnapshot) => {
        const actionLog: ActionLog = [];
        querySnapshot.forEach((doc) => {
          const logEntry = doc.data() as ActionLogEntry<GameUpdateData>;
          delete logEntry.deleteAt;
          actionLog.push(logEntry);
        });

        databaseFns.update((storedData) => {
          storedData.actionLog = actionLog;
          return storedData;
        }, "SERVER");
      }),
    );

    unlistenFns.push(
      onSnapshot(doc(db, timerCollection, gameId), (doc) => {
        const storedTimers = doc.data() as Timers;
        const prevServerTimers = setKnownServerTimers(storedTimers);

        databaseFns.update((storedData) => {
          // Each device may have counted time the others haven't seen yet, so
          // keep the larger value for every timer rather than replacing them.
          storedData.timers = mergeServerTimers(
            storedData.timers,
            storedTimers,
            prevServerTimers,
          );
          return storedData;
        }, "SERVER");
      }),
    );

    unlistenFns.push(
      onSnapshot(doc(db, gameCollection, gameId), (doc) => {
        const storedData = doc.data() as StoredGameData;

        databaseFns.update((oldData) => {
          const actionLog = oldData.actionLog ?? [];
          const timers = oldData.timers ?? {};
          const newData = structuredClone(storedData);
          newData.actionLog = actionLog;
          newData.timers = timers;
          return newData;
        }, "SERVER");
      }),
    );
    return () => {
      for (const unlistenFn of unlistenFns) {
        unlistenFn();
      }
    };
  }, [archive, gameId]);

  return null;
}
