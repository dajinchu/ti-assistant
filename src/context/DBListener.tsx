"use client";

import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  Unsubscribe,
  where,
} from "firebase/firestore";
import { use, useEffect } from "react";
import DBConnection from "../../src/data/DBConnection";
import { ActionLog, Optional } from "../../src/util/types/types";
import { PHASE_BOUNDARIES } from "../util/api/actionLog";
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

    const logCollection = collection(db, gameCollection, gameId, "actionLog");

    // Live screens only look back to the start of the current phase, so listen
    // to that window and move it whenever the phase boundary changes (advance,
    // or an undo back across one). Once the game has ended, Results needs the
    // whole history, and archives always do.
    let unlistenLog: Optional<Unsubscribe>;
    let windowStart: Optional<number>;
    function listenToLogSince(since: number) {
      if (since === windowStart) {
        return;
      }
      windowStart = since;
      unlistenLog?.();
      const logQuery =
        since > 0
          ? query(
              logCollection,
              orderBy("timestampMillis", "desc"),
              where("timestampMillis", ">=", since),
            )
          : query(logCollection, orderBy("timestampMillis", "desc"));
      unlistenLog = onSnapshot(logQuery, (querySnapshot) => {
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
      });
    }

    if (archive) {
      listenToLogSince(0);
    } else {
      const boundaryQuery = query(
        logCollection,
        orderBy("timestampMillis", "desc"),
        where("data.action", "in", PHASE_BOUNDARIES),
        limit(1),
      );
      unlistenFns.push(
        onSnapshot(boundaryQuery, (querySnapshot) => {
          // An empty answer from the local cache only means this device hasn't
          // seen the boundary yet; wait for the server rather than reading the
          // whole log.
          if (querySnapshot.empty && querySnapshot.metadata.fromCache) {
            return;
          }
          const boundary = querySnapshot.docs[0]?.data() as Optional<
            ActionLogEntry<GameUpdateData>
          >;
          if (!boundary || boundary.data.action === "END_GAME") {
            listenToLogSince(0);
            return;
          }
          listenToLogSince(boundary.timestampMillis);
        }),
      );
    }
    unlistenFns.push(() => unlistenLog?.());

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
