"use client";

import { PropsWithChildren } from "react";
import stableHash from "stable-hash";
import { buildCompleteGameData } from "../data/gameDataBuilder";
import { poster } from "../util/api/util";
import { mergeServerTimers } from "../util/timerSync";
import { Optional } from "../util/types/types";
import { objectEntries } from "../util/util";
import {
  DatabaseFns,
  DatabaseFnsContext,
  UpdateFn,
  UpdateSource,
} from "./contexts";

type CallbackFn<DataType> = (data: DataType) => void;

interface Subscriber {
  callbackFn: CallbackFn<any>;
}

interface Database {
  gameId: Optional<string>;
  data: Optional<GameData>;
  baseData: BaseData;
  storedData: Optional<StoredGameData>;
  latestServerData: Optional<StoredGameData>;
  lastLocalSequenceNum: number;
  // Local updates still waiting on the server, by id, with when they started.
  pendingLocal: Map<number, number>;
  nextPendingId: number;
  // Server snapshots were held back, so storedData has to be rebuilt from
  // latestServerData before it can take another incremental server update.
  resyncNeeded: boolean;
  // Helper values
  listeners: Record<string, () => void>;
  subscribers: Record<string, Record<string, Subscriber>>;
  hashes: Record<string, string>;
}

// A request that never settles must not freeze the screen for good.
const PENDING_LOCAL_MAX_MS = 15000;
// If no snapshot follows a settled request, catch up anyway after this long.
const RESYNC_FALLBACK_MS = 3000;

interface PopulatedDatabase {
  gameId: string;
  data: GameData;
  baseData: BaseData;
  storedData: StoredGameData;
  latestServerData: StoredGameData;
  lastLocalSequenceNum: number;
  pendingLocal: Map<number, number>;
  nextPendingId: number;
  resyncNeeded: boolean;
  // Helper values
  listeners: Record<string, () => void>;
  subscribers: Record<string, Record<string, Subscriber>>;
  hashes: Record<string, string>;
}

function buildDatabaseFns(database: Database): DatabaseFns {
  function publish() {
    const updatedHashes = structuredClone(database.hashes);
    for (const [path, subscribers] of objectEntries(database.subscribers)) {
      const value = getValueAtPath(path, database.data);
      const valueHash = stableHash(value);
      const storedHash = updatedHashes[path];

      if (storedHash && storedHash === valueHash) {
        continue;
      }
      updatedHashes[path] = valueHash;
      for (const subscriber of Object.values(subscribers)) {
        subscriber.callbackFn(structuredClone(value));
      }
    }
    database.hashes = updatedHashes;
  }

  function getBaseDataValueAtPath<Type>(path: string, data: BaseData) {
    const pathSections = path.split(".");
    if (path === "") {
      return data as Type;
    }
    let dataRef: any = data;
    for (const section of pathSections) {
      if (!dataRef[section]) {
        return undefined;
      }
      dataRef = dataRef[section];
    }
    return dataRef as Type;
  }

  function getValueAtPath<Type>(path: string, data: Optional<GameData>) {
    if (!data) {
      return;
    }
    const pathSections = path.split(".");
    if (path === "") {
      return data as Type;
    }
    let dataRef: any = data;
    for (const section of pathSections) {
      if (!dataRef[section]) {
        return undefined;
      }
      dataRef = dataRef[section];
    }
    return dataRef as Type;
  }

  function hasPendingLocal() {
    const now = Date.now();
    for (const [id, startedAt] of database.pendingLocal) {
      if (now - startedAt > PENDING_LOCAL_MAX_MS) {
        database.pendingLocal.delete(id);
      }
    }
    return database.pendingLocal.size > 0;
  }

  function rebuildData(viewOnly: boolean | undefined) {
    database.data = buildCompleteGameData(
      database.storedData as StoredGameData,
      database.baseData,
    );
    database.data.gameId = database.gameId;
    database.data.viewOnly = viewOnly;
  }

  // Replaces the local copy with the latest server state, keeping any time
  // this device has counted that the server has not seen.
  function stateFromServer() {
    const localTimers = database.storedData?.timers;
    const fresh = structuredClone(database.latestServerData as StoredGameData);
    if (localTimers) {
      fresh.timers = mergeServerTimers(localTimers, fresh.timers, {});
    }
    database.storedData = fresh;
  }

  // Catches the local copy up with the server after held-back snapshots.
  function resyncFromServer() {
    if (!isInitialized(database) || !database.resyncNeeded) {
      return;
    }
    if (hasPendingLocal()) {
      return;
    }
    if (database.lastLocalSequenceNum > database.latestServerData.sequenceNum) {
      return;
    }
    database.resyncNeeded = false;
    stateFromServer();
    rebuildData(database.data.viewOnly);
    publish();
  }

  function isInitialized(database: Database): database is PopulatedDatabase {
    return !!database.data;
  }

  const fns: DatabaseFns = {
    initialize: (gameId: string, gameData: StoredGameData) => {
      database.gameId = gameId;

      database.storedData = gameData;
      database.latestServerData = gameData;

      database.data = buildCompleteGameData(
        database.storedData,
        database.baseData,
      );
      database.lastLocalSequenceNum = 0;
      database.pendingLocal.clear();
      database.resyncNeeded = false;
    },
    listen: (callback: () => void) => {
      const id = makeUniqueId(database.listeners, 12);
      database.listeners[id] = callback;
      return () => {
        delete database.listeners[id];
      };
    },
    subscribe: (callbackFn: CallbackFn<any>, path: string) => {
      const existingSubscribers = database.subscribers[path] ?? {};
      const id = makeUniqueId(existingSubscribers, 12);
      existingSubscribers[id] = { callbackFn };
      database.subscribers[path] = existingSubscribers;

      if (!database.hashes[path]) {
        const value = getValueAtPath(path, database.data);
        database.hashes[path] = stableHash(value);
      }

      return () => {
        const existingSubscribers = database.subscribers[path] ?? {};
        delete existingSubscribers[id];
        if (Object.values(existingSubscribers).length === 0) {
          delete database.subscribers[path];
        } else {
          database.subscribers[path] = existingSubscribers;
        }
      };
    },
    reset: () => {
      if (!isInitialized(database)) {
        return;
      }
      const viewOnly = database.data.viewOnly;
      database.storedData = structuredClone(database.latestServerData);
      database.data = buildCompleteGameData(
        database.storedData,
        database.baseData,
      );

      database.data.viewOnly = viewOnly;
      database.data.gameId = database.gameId;

      database.lastLocalSequenceNum = database.storedData.sequenceNum;
      database.resyncNeeded = false;

      publish();
    },
    trackPending: (request: Promise<unknown>) => {
      const id = database.nextPendingId++;
      database.pendingLocal.set(id, Date.now());
      const settle = () => {
        database.pendingLocal.delete(id);
        if (database.pendingLocal.size === 0 && database.resyncNeeded) {
          // The next server snapshot will include this update; only catch up
          // by hand if none arrives.
          setTimeout(resyncFromServer, RESYNC_FALLBACK_MS);
        }
      };
      request.then(settle, settle);
    },
    getValue: (path: string) => {
      return getValueAtPath(path, database.data);
    },
    getBaseValue: <T extends keyof BaseData>(path: T) => {
      return database.baseData[path];
    },
    update: (updateFn: UpdateFn<StoredGameData>, source: UpdateSource) => {
      if (!isInitialized(database)) {
        return;
      }
      if (source === "SERVER") {
        database.latestServerData = structuredClone(
          updateFn(database.latestServerData),
        );

        // This device has an update the server has not confirmed yet. Server
        // snapshots may not include it (another device's update can bring the
        // sequence number level), and applying them would wipe it from the
        // screen, so hold them back until it settles.
        if (
          database.lastLocalSequenceNum >
            database.latestServerData.sequenceNum ||
          hasPendingLocal()
        ) {
          database.resyncNeeded = true;
          return;
        }

        if (database.resyncNeeded) {
          database.resyncNeeded = false;
          stateFromServer();
        } else {
          database.storedData = structuredClone(updateFn(database.storedData));
        }
        rebuildData(database.data.viewOnly);
      } else {
        database.storedData = structuredClone(updateFn(database.storedData));

        const viewOnly = database.data.viewOnly;
        database.data = buildCompleteGameData(
          database.storedData,
          database.baseData,
        );
        database.data.gameId = database.gameId;
        database.data.viewOnly = viewOnly;

        database.lastLocalSequenceNum = database.storedData.sequenceNum;
      }

      publish();
    },
    setViewOnly: (value: boolean) => {
      if (!isInitialized(database)) {
        return;
      }
      database.data.viewOnly = value;
      publish();
    },
    saveTimers: () => {
      if (!isInitialized(database)) {
        return;
      }
      if (!database.data.timers) {
        return;
      }
      const timerUpdateData: TimerUpdateData = {
        timers: database.data.timers,
      };

      const now = Date.now();
      poster(`/api/${database.gameId}/timerUpdate`, timerUpdateData, now, 0);
    },
  };

  return fns;
}

// TODO: Move to shared location.
function makeId(length: number) {
  let result = "";
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const charactersLength = characters.length;
  let counter = 0;
  while (counter < length) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
    counter += 1;
  }
  return result;
}

function makeUniqueId(record: Record<string, any>, length: number) {
  let id = makeId(length);
  while (!!record[id]) {
    id = makeId(length);
  }
  return id;
}

export default function DataStore({
  baseData,
  children,
}: PropsWithChildren<{ baseData: BaseData }>) {
  const database: Database = {
    // Data
    gameId: undefined,
    data: undefined,
    baseData,
    storedData: undefined,
    latestServerData: undefined,
    lastLocalSequenceNum: 0,
    pendingLocal: new Map(),
    nextPendingId: 0,
    resyncNeeded: false,
    listeners: {},
    subscribers: {},
    hashes: {},
  };
  const fns = buildDatabaseFns(database);

  return (
    <DatabaseFnsContext.Provider value={fns}>
      {children}
    </DatabaseFnsContext.Provider>
  );
}
