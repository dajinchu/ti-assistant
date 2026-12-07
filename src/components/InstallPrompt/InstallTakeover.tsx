"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { useGameId } from "../../context/dataHooks";
import {
  hasSeenInstall,
  InstallKind,
  isPhoneGamePath,
  markInstallSeen,
  promptInstall,
  safariMajorVersion,
  setInstallSheetOpen,
  useInstallKind,
  useInstallSheetOpen,
  usePhoneWidth,
} from "../../util/install";
import { useEscapeToClose } from "../../util/useEscapeToClose";
import { IosSteps } from "./IosSteps";
import styles from "./InstallTakeover.module.scss";

// Full-screen "install the app" sheet, shown the first time this device views
// a game on a phone, and again from the nav bar entry. Android/Chromium gets a
// real Install button (beforeinstallprompt); iOS Safari gets illustrated
// steps in a stack, since sites cannot trigger Add to Home Screen on iOS.
// Layout idea (icon steps) borrowed from @khmyznikov/pwa-install, MIT.
export default function InstallTakeover() {
  const pathname = usePathname();
  const gameId = useGameId();
  const kind = useInstallKind();
  const phone = usePhoneWidth();
  const open = useInstallSheetOpen();
  const pathOk = isPhoneGamePath(pathname);

  useEffect(() => {
    if (!kind || !phone || !pathOk || !gameId || hasSeenInstall(gameId)) {
      return;
    }
    markInstallSeen(gameId);
    setInstallSheetOpen(true);
  }, [kind, phone, pathOk, gameId]);

  const visible = open && !!kind && phone && pathOk;
  const close = () => setInstallSheetOpen(false);
  useEscapeToClose(visible, close);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  if (!visible || !kind) {
    return null;
  }
  return <Sheet kind={kind} close={close} />;
}

function Sheet({
  kind,
  close,
}: {
  kind: Exclude<InstallKind, undefined>;
  close: () => void;
}) {
  const intl = useIntl();
  const [copied, setCopied] = useState(false);

  const primary =
    kind === "native" ? (
      <button className={`primary ${styles.Primary}`} onClick={promptInstall}>
        {intl.formatMessage({
          id: "aVokin",
          defaultMessage: "Install",
          description: "Button that installs the app on the device.",
        })}
      </button>
    ) : kind === "ios" ? null : (
      <button
        className={`primary ${styles.Primary}`}
        onClick={async () => {
          const url = location.origin + location.pathname;
          try {
            await navigator.clipboard.writeText(url);
          } catch {
            // Clipboard unavailable (insecure context): nothing to do.
          }
          setCopied(true);
        }}
      >
        {copied
          ? intl.formatMessage({
              id: "MY1df7",
              defaultMessage: "Copied",
              description:
                "Confirmation shown after the page address was copied.",
            })
          : intl.formatMessage({
              id: "OOsf97",
              defaultMessage: "Copy link",
              description:
                "Button that copies the page address to the clipboard.",
            })}
      </button>
    );

  return (
    <div className={styles.Sheet} role="dialog" aria-modal="true">
      <div
        className={`${styles.Column} ${kind === "ios" ? styles.pointing : ""}`}
      >
        <div className={styles.Head}>
          <h2 className={styles.Headline}>
            {intl.formatMessage({
              id: "sgCXq9",
              defaultMessage: "Install TI Assistant",
              description: "Title of the install card.",
            })}
          </h2>
          <p className={styles.Benefit}>
            {intl.formatMessage({
              id: "VBzPuv",
              defaultMessage: "Full screen, and opens straight to your game.",
              description:
                "One-line benefit of installing the app, on the install screen.",
            })}
          </p>
        </div>
        <div className={styles.Body}>
          {kind === "ios" ? (
            <IosSteps />
          ) : kind === "ios-other" ? (
            <p className={styles.Safari}>
              {intl.formatMessage({
                id: "fNTzDH",
                defaultMessage: "Open this page in Safari to install",
                description:
                  "Shown on iPhone browsers other than Safari, which cannot install the app.",
              })}
            </p>
          ) : null}
        </div>
        <div className={styles.Actions}>
          {primary}
          <button className={styles.NotNow} onClick={close}>
            {intl.formatMessage({
              id: "w1ETdx",
              defaultMessage: "Not now",
              description:
                "Quiet button that closes the install screen without installing.",
            })}
          </button>
        </div>
      </div>
      {kind === "ios" ? <SafariPointer /> : null}
    </div>
  );
}

// A bouncing arrow at the bottom edge, over where Safari's first button sits:
// the page menu at the left of the address bar from iOS 26, the centred
// Share button before that. Assumes Safari's default bottom bar.
function SafariPointer() {
  const version = safariMajorVersion();
  const legacy = version !== undefined && version < 26;
  return (
    <div
      className={styles.Pointer}
      style={{ left: legacy ? "50%" : "30%" }}
      aria-hidden
    >
      <svg viewBox="0 0 24 32" fill="none">
        <path
          d="M12 2v24M4 18l8 8 8-8"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
