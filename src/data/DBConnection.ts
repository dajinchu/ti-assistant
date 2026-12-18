"use client";

import { initializeApp } from "firebase/app";
import {
  connectFirestoreEmulator,
  Firestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";
import { Optional } from "../util/types/types";

export default class DBConnection {
  private static db: Optional<Firestore>;

  public static get() {
    if (this.db) {
      return this.db;
    }
    // Self-hosted deployments set NEXT_PUBLIC_FIREBASE_* to their own project.
    // These must be referenced literally so Next.js can inline them.
    const firebaseConfig = {
      apiKey:
        process.env.NEXT_PUBLIC_FIREBASE_API_KEY ??
        "AIzaSyCtN7R96q0Xa3wasE0b6JQRyb52e0KSINY",
      authDomain:
        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ??
        "twilight-imperium-360307.firebaseapp.com",
      projectId:
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ??
        "twilight-imperium-360307",
      storageBucket:
        process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ??
        "twilight-imperium-360307.appspot.com",
      messagingSenderId:
        process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "881312315045",
      appId:
        process.env.NEXT_PUBLIC_FIREBASE_APP_ID ??
        "1:881312315045:web:d43e66019ce64ecf623f4c",
    };

    const isDev = !!process && process.env.NODE_ENV !== "production";
    if (isDev) {
      firebaseConfig.projectId =
        process.env.NEXT_PUBLIC_TI_PROJECT ?? firebaseConfig.projectId;
    }

    const app = initializeApp(firebaseConfig);
    const databaseId = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID;
    // In production keep a copy of the game in IndexedDB, so a reload or a
    // phone waking up only fetches what changed instead of re-reading the
    // whole action log (Firestore bills every document a fresh listener
    // returns). Dev stays in memory so rebuilt sandbox games never show stale
    // cached data.
    const settings = isDev
      ? {}
      : {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          }),
        };
    this.db = databaseId
      ? initializeFirestore(app, settings, databaseId)
      : initializeFirestore(app, settings);

    if (isDev) {
      // Reach the emulator on whichever host served the page, so a phone on
      // the LAN can use a dev server running on this machine.
      const host =
        typeof window !== "undefined" &&
        window.location.hostname !== "localhost"
          ? window.location.hostname
          : "127.0.0.1";
      connectFirestoreEmulator(this.db, host, 8020);
    }

    return this.db;
  }
}
