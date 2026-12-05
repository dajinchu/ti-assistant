import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from "firebase-admin/app";
import fs from "fs";
import path from "path";
import { getFirestore } from "firebase-admin/firestore";
import jsSHA from "jssha";
import { cookies } from "next/headers";
import { createIntl, createIntlCache, IntlShape } from "react-intl";
import "server-only";
import { intlErrorFn } from "./util";

export const SCHEMA_VERSION = "2.0.0" as const;

export async function getMessages(
  locale: string,
): Promise<Record<string, string>> {
  const messages = await import(`../../server/compiled-lang/${locale}.json`);

  return JSON.parse(JSON.stringify(messages));
}

export async function getIntl(locale: string): Promise<IntlShape> {
  const intlCache = createIntlCache();
  const messages = await getMessages(locale);

  return createIntl({ locale, messages, onError: intlErrorFn }, intlCache);
}

export async function getSessionIdFromCookie() {
  const cookieValues = await cookies();
  const sessionIdCookie = cookieValues.get("session");
  if (!sessionIdCookie) {
    return;
  }
  return sessionIdCookie.value;
}

export async function setSessionIdCookie(sessionId: string) {
  const cookieValues = await cookies();
  cookieValues.set("session", sessionId);
}

export function hashPassword(password: string) {
  const sha = new jsSHA("SHA-512", "TEXT", { encoding: "UTF8" });
  sha.update(password);
  return sha.getHash("HEX");
}

// Service account credentials, in order of preference:
// 1. FIREBASE_SERVICE_ACCOUNT env var containing the JSON key (e.g. Vercel).
// 2. The key file in server/ (ti-assistant.com's App Engine deployment).
// 3. Application default credentials.
function getAdminCredential() {
  const fromEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (fromEnv) {
    return cert(JSON.parse(fromEnv));
  }
  const keyPath = path.join(
    process.cwd(),
    "server",
    "twilight-imperium-360307-ea7cce25efeb.json",
  );
  if (fs.existsSync(keyPath)) {
    return cert(JSON.parse(fs.readFileSync(keyPath, "utf8")));
  }
  return applicationDefault();
}

// Self-hosted projects may use a named database instead of "(default)".
function getAdminDatabase() {
  const databaseId = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID;
  return databaseId ? getFirestore(databaseId) : getFirestore();
}

export async function getFirestoreAdmin() {
  const apps = getApps();
  if (apps.length > 0) {
    return getAdminDatabase();
  }
  const env = process.env.NODE_ENV;
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  const projectId = process.env.NEXT_PUBLIC_TI_PROJECT;
  if (env === "production" || !emulator) {
    initializeApp({
      credential: getAdminCredential(),
    });
  } else {
    initializeApp({ projectId });
  }

  return getAdminDatabase();
}
