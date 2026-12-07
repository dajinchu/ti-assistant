"use client";

import { useSyncExternalStore } from "react";
import { NON_FACTION_SEGMENTS, isStandalone } from "./lastGame";

// Install prompt state. beforeinstallprompt can fire before any component is
// mounted (and only once per page load), so the listeners live at module level
// and this module is imported from the layout-level ServiceWorkerWrapper.
// Modelled on the approach in @khmyznikov/pwa-install (MIT): capture the event,
// preventDefault, call prompt() from our own button.

const SEEN_KEY = "tia.installSeen";
const MAX_SEEN = 20;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: string }>;
}

let deferred: BeforeInstallPromptEvent | undefined;
let installed = false;
let sheetOpen = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = undefined;
    sheetOpen = false;
    emit();
  });
}

// "native": Chromium with a captured beforeinstallprompt.
// "ios": real Safari, where the user adds it by hand.
// "ios-other": Chrome/Firefox/in-app browsers on iOS, which cannot add to the
// home screen; the user has to switch to Safari.
export type InstallKind = "native" | "ios" | "ios-other" | undefined;

function isIos() {
  const ua = navigator.userAgent;
  return (
    /iPhone|iPad|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function isIosSafari() {
  const ua = navigator.userAgent;
  if (
    /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|FBAN|FBAV|Instagram/.test(
      ua,
    )
  ) {
    return false;
  }
  return /Version\/[\d.]+/.test(ua) && /Safari\//.test(ua);
}

// Safari's major version, which matches the iOS release (Safari 26 on iOS 26).
// The "OS 18_6" token is frozen from iOS 26 on, so read "Version/" instead.
export function safariMajorVersion(): number | undefined {
  if (typeof navigator === "undefined") {
    return undefined;
  }
  const match = /Version\/(\d+)/.exec(navigator.userAgent);
  return match ? parseInt(match[1] ?? "", 10) : undefined;
}

export function getInstallKind(): InstallKind {
  if (typeof window === "undefined" || installed || isStandalone()) {
    return undefined;
  }
  if (isIos()) {
    return isIosSafari() ? "ios" : "ios-other";
  }
  // Desktop Chrome also fires beforeinstallprompt; only offer it on phones.
  if (deferred && /Android|Mobi/i.test(navigator.userAgent)) {
    return "native";
  }
  return undefined;
}

export function useInstallKind(): InstallKind {
  // Server snapshot is "nothing", so hydration matches; the client snapshot
  // takes over right after.
  return useSyncExternalStore(subscribe, getInstallKind, () => undefined);
}

const PHONE_QUERY = "(max-width: 600px)";

export function usePhoneWidth(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(PHONE_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}

// Phone game pages: the faction picker (/game/<id>) and a faction page
// (/game/<id>/<faction>). Not the TV main screen, objectives or demo.
export function isPhoneGamePath(pathname: string) {
  const match = pathname.match(/\/game\/[^/]+(?:\/([^/?#]+))?\/?$/);
  if (!match) {
    return false;
  }
  return !match[1] || !NON_FACTION_SEGMENTS.has(match[1]);
}

function readSeen(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function hasSeenInstall(gameId: string) {
  return readSeen().includes(gameId);
}

export function markInstallSeen(gameId: string) {
  try {
    const seen = readSeen().filter((id) => id !== gameId);
    seen.push(gameId);
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-MAX_SEEN)));
  } catch {
    // ignore
  }
}

export function setInstallSheetOpen(open: boolean) {
  sheetOpen = open;
  emit();
}

export function useInstallSheetOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => sheetOpen,
    () => false,
  );
}

export async function promptInstall() {
  const event = deferred;
  if (!event) {
    return;
  }
  deferred = undefined;
  setInstallSheetOpen(false);
  try {
    await event.prompt();
    await event.userChoice;
  } catch {
    // ignore
  }
  emit();
}
