"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import FactionIcon from "../../src/components/FactionIcon/FactionIcon";
import {
  gamePath,
  hasLaunched,
  isStandalone,
  LastGame,
  markLaunched,
  readLastGame,
  RESUME_WINDOW_MS,
} from "../../src/util/lastGame";
import styles from "./home-page.module.scss";

// Home page entry for getting back into the last game. When the installed app
// is launched (first page of the session, standalone display mode) within
// RESUME_WINDOW_MS of the last game being opened, it goes straight there.
// Browser tabs and in-app visits to the home page never auto-redirect.
export default function ResumeGame({ prevGameId }: { prevGameId?: string }) {
  const intl = useIntl();
  const router = useRouter();
  const [last, setLast] = useState<LastGame>();

  useEffect(() => {
    const stored = readLastGame();
    const launch = !hasLaunched();
    markLaunched();
    if (
      launch &&
      stored &&
      isStandalone() &&
      Date.now() - stored.timestamp < RESUME_WINDOW_MS
    ) {
      router.replace(gamePath(stored.gameId, stored.factionId));
      return;
    }
    // First launch of an install made from a game page: the installed app has
    // its own empty storage, so the start URL carries the game instead.
    const params = new URLSearchParams(window.location.search);
    const resume = params.get("resume");
    if (launch && !stored && isStandalone() && resume) {
      router.replace(gamePath(resume, params.get("faction") ?? undefined));
      return;
    }
    setLast(stored);
  }, [router]);

  if (last) {
    return (
      <Link
        href={gamePath(last.gameId, last.factionId)}
        className={styles.Resume}
        style={
          {
            "--resume-color": last.factionColor ?? "var(--muted-text)",
          } as React.CSSProperties
        }
      >
        {last.factionId ? (
          <FactionIcon factionId={last.factionId as FactionId} size={40} />
        ) : null}
        <span className={styles.ResumeText}>
          <span className={styles.ResumeLabel}>
            {intl.formatMessage({
              id: "B4pfzo",
              defaultMessage: "Resume",
              description:
                "Button on the home page that returns to the most recently opened game.",
            })}
          </span>
          <span className={styles.ResumeGame}>{last.gameId}</span>
          {last.factionId ? (
            <span className={styles.ResumeFaction}>
              {last.factionName ?? last.factionId}
            </span>
          ) : null}
        </span>
        <span className={styles.ResumeOpen}>
          {intl.formatMessage({
            id: "ZHR13w",
            defaultMessage: "Open",
            description:
              "Right-hand text on the home page's resume card, opening the last game.",
          })}
          <span className={styles.Chevron} aria-hidden />
        </span>
      </Link>
    );
  }
  if (prevGameId) {
    return (
      <Link
        href={`/game/${prevGameId}`}
        className="outline"
        style={{ fontSize: "2rem" }}
      >
        {intl.formatMessage({
          id: "+/Qpw/",
          defaultMessage: "Continue Game",
          description: "A button that will rejoin the previous game.",
        })}
      </Link>
    );
  }
  return null;
}
