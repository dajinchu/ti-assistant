"use client";

import { useSyncExternalStore } from "react";
import { isStandalone } from "./lastGame";

// Install prompt state. beforeinstallprompt can fire before any component is
// mounted (and only once per page load), so the listeners live at module level
// and this module is imported from the layout-level ServiceWorkerWrapper.
// Modelled on the approach in @khmyznikov/pwa-install (MIT): capture the event,
// preventDefault, call prompt() from our own button.

const DISMISSED_KEY = "tia.installDismissed";
// The card is only offered to people who arrived by scanning the TV's QR code
// (?source=qr). /game/<id> can redirect and drop the query string, so the flag
// is recorded at module load, as early as possible, and kept for the session.
const FROM_QR_KEY = "tia.fromQr";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: string }>;
}

let deferred: BeforeInstallPromptEvent | undefined;
let installed = false;
let dismissed = false;
let fromQr = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  try {
    dismissed = localStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    // ignore
  }
  try {
    if (new URLSearchParams(location.search).get("source") === "qr") {
      sessionStorage.setItem(FROM_QR_KEY, "1");
    }
    fromQr = sessionStorage.getItem(FROM_QR_KEY) === "1";
  } catch {
    // ignore
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = undefined;
    emit();
  });
}

export type InstallKind = "native" | "ios" | undefined;

// Real Safari on iOS/iPadOS only: not Chrome/Firefox/Edge/Opera on iOS, and
// not in-app browsers (which omit the "Safari/" token).
function isIosSafari() {
  const ua = navigator.userAgent;
  const ios =
    /iPhone|iPad|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!ios) {
    return false;
  }
  if (
    /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|FBAN|FBAV|Instagram/.test(
      ua,
    )
  ) {
    return false;
  }
  return /Version\/[\d.]+/.test(ua) && /Safari\//.test(ua);
}

export function getInstallKind(): InstallKind {
  if (typeof window === "undefined" || installed || dismissed || !fromQr) {
    return undefined;
  }
  if (isStandalone()) {
    return undefined;
  }
  if (deferred) {
    return "native";
  }
  return isIosSafari() ? "ios" : undefined;
}

export function useInstallKind(): InstallKind {
  // Server snapshot is "nothing", so hydration matches; the client snapshot
  // takes over right after.
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getInstallKind,
    () => undefined,
  );
}

export function dismissInstall() {
  dismissed = true;
  try {
    localStorage.setItem(DISMISSED_KEY, "1");
  } catch {
    // ignore
  }
  emit();
}

export async function promptInstall() {
  const event = deferred;
  if (!event) {
    return;
  }
  deferred = undefined;
  try {
    await event.prompt();
    const choice = await event.userChoice;
    if (choice?.outcome === "dismissed") {
      dismissInstall();
      return;
    }
  } catch {
    // ignore
  }
  emit();
}
