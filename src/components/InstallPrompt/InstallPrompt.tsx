"use client";

import { ReactNode } from "react";
import { useIntl } from "react-intl";
import {
  dismissInstall,
  promptInstall,
  useInstallKind,
} from "../../util/install";
import styles from "./InstallPrompt.module.scss";

// Small dismissible "install the app" card. Android/Chromium gets a real
// Install button (beforeinstallprompt); iOS Safari gets the Add to Home Screen
// path as icon steps, since sites cannot trigger that flow on iOS.
// Layout idea (icon steps) borrowed from @khmyznikov/pwa-install, MIT.

// Simple hand-drawn glyphs (not Apple artwork).
function DotsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="5.5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="18.5" cy="12" r="2" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 15V3.5M8 7l4-4 4 4" />
      <path d="M8.5 10H6.5a1.5 1.5 0 0 0-1.5 1.500v7A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.500v-7A1.5 1.5 0 0 0 17.5 10h-2" />
    </svg>
  );
}

function AddIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden
    >
      <rect x="4" y="4" width="16" height="16" rx="3.5" />
      <path d="M12 8.500v7M8.5 12h7" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg className={styles.Arrow} viewBox="0 0 24 24" aria-hidden>
      <path
        d="M9 5l7 7-7 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Step({
  icon,
  label,
  wide,
}: {
  icon: ReactNode;
  label?: ReactNode;
  wide?: boolean;
}) {
  return (
    <span className={`${styles.Step} ${wide ? styles.wide : ""}`}>
      <span className={styles.StepIcon}>{icon}</span>
      {label ? <span className={styles.StepLabel}>{label}</span> : null}
    </span>
  );
}

export default function InstallPrompt() {
  const intl = useIntl();
  const kind = useInstallKind();
  if (!kind) {
    return null;
  }

  const addToHome = intl.formatMessage({
    id: "TMaFHI",
    defaultMessage: "Add to Home Screen",
    description:
      "Name of the iPhone menu action that installs a website as an app.",
  });

  return (
    <section className={styles.Card} aria-label="Install">
      <div className={styles.Header}>
        <span className={styles.Title}>
          {intl.formatMessage({
            id: "sgCXq9",
            defaultMessage: "Install TI Assistant",
            description: "Title of the install card.",
          })}
        </span>
        <button
          className={`outline ${styles.Dismiss}`}
          onClick={dismissInstall}
          aria-label={intl.formatMessage({
            id: "+59pI2",
            defaultMessage: "Dismiss",
            description: "Button label that hides the install card.",
          })}
        >
          <svg viewBox="0 0 24 24" aria-hidden>
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      {kind === "native" ? (
        <button className={`primary ${styles.Install}`} onClick={promptInstall}>
          {intl.formatMessage({
            id: "aVokin",
            defaultMessage: "Install",
            description: "Button that installs the app on the device.",
          })}
        </button>
      ) : (
        <div className={styles.Steps}>
          <Step icon={<DotsIcon />} />
          <span className={styles.Or}>
            {intl.formatMessage({
              id: "XtEKZ5",
              defaultMessage: "or",
              description:
                "Joins two alternatives, as in: this icon or that icon.",
            })}
          </span>
          <Step icon={<ShareIcon />} />
          <Arrow />
          <Step
            icon={<DotsIcon />}
            label={intl.formatMessage({
              id: "Dk6c1o",
              defaultMessage: "More",
              description:
                "Name of a menu entry in the iPhone browser that may hold Add to Home Screen.",
            })}
          />
          <Arrow />
          <Step icon={<AddIcon />} label={addToHome} wide />
        </div>
      )}
    </section>
  );
}
