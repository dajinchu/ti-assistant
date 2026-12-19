"use client";

import HeroMark from "../../../../../src/components/HeroMark/HeroMark";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Conditional from "../../../../../src/components/Conditional/Conditional";
import { FormattedMessage, useIntl } from "react-intl";
import FactionIcon from "../../../../../src/components/FactionIcon/FactionIcon";
import QRCodeButtonWrapper from "../../../../../src/components/QRCode/QRCodeButtonWrapper";
import TimerDisplay from "../../../../../src/components/TimerDisplay/TimerDisplay";
import { useActionLog, useTimers } from "../../../../../src/context/dataHooks";
import { usePhase, useRound } from "../../../../../src/context/stateDataHooks";
import { getNthMostRecentAction } from "../../../../../src/util/api/actionLog";
import { phaseString } from "../../../../../src/util/strings";
import FactionCircle from "../../../../../src/components/FactionCircle/FactionCircle";
import { useGameId } from "../../../../../src/context/dataHooks";
import {
  useFaction,
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../src/context/factionDataHooks";
import { isFactionPath } from "../../../../../src/util/factionPath";
import { getFactionBorder } from "../../../../../src/util/factions";
import { useFactionSwitcherOrder } from "./factions-section";
import styles from "./FactionSwitcher.module.scss";
import { TurnReadout } from "./[factionId]/elements/StatusStrip";

// Nav bar control on a faction page: the current faction's emblem, opening a
// list of every faction. Renders nothing elsewhere.
export default function FactionSwitcher() {
  const pathname = usePathname();
  const match = /\/game\/[^/]+\/([^/?#]+)\/?$/.exec(pathname);
  if (!match || !match[1] || !isFactionPath(pathname)) {
    return null;
  }
  return (
    <>
      <Switcher current={decodeURIComponent(match[1]) as FactionId} />
      <PhaseTag factionId={decodeURIComponent(match[1]) as FactionId} />
    </>
  );
}

// Phone top bar: "R2 · ACTION", the phase clock, and the status line: what
// the game wants from you, or who is up with the turn order as a dot track.
function PhaseTag({ factionId }: { factionId: FactionId }) {
  const actionLog = useActionLog();
  const intl = useIntl();
  const phase = usePhase();
  const round = useRound();
  const timers = useTimers();

  const phaseStart = getNthMostRecentAction(actionLog, "ADVANCE_PHASE", 1);
  const phaseSeconds = Math.max(
    (timers.game ?? 0) - (phaseStart?.gameSeconds ?? 0),
    0,
  );
  const showTimer = phase !== "SETUP" && phase !== "END";

  return (
    <div className={styles.PhaseTag}>
      <span className={styles.PhaseLine}>
        <span className={styles.PhaseName}>
          {phase !== "SETUP" ? (
            <>
              <FormattedMessage
                id="neonRoundShort"
                description="Very short form of the current round number, e.g. R2."
                defaultMessage="R{value}"
                values={{ value: round }}
              />
              <span aria-hidden> · </span>
            </>
          ) : null}
          {phaseString(phase, intl)}
        </span>
        {showTimer ? (
          <TimerDisplay
            time={phaseSeconds}
            width={56}
            style={{ fontSize: "0.6875rem", color: "var(--dimmed-text)" }}
          />
        ) : null}
      </span>
      <TurnReadout factionId={factionId} />
    </div>
  );
}

function Switcher({ current }: { current: FactionId }) {
  const currentFaction = useFaction(current);
  const orderedFactionIds = useFactionSwitcherOrder();
  const gameId = useGameId();
  const names = useFactionDisplayNameObject(current);
  const colors = useFactionColors(current);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [current]);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onDown(e: Event) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  if (!currentFaction) {
    return null;
  }

  return (
    <div ref={ref} className={styles.Switcher}>
      <button
        className={styles.Trigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Play As"
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.TriggerIcon}>
          <FactionIcon factionId={current} size={26} />
        </span>
        {/* Player over faction: two short lines leave the header room. */}
        <span className={styles.TriggerNames}>
          <span className={styles.Name} style={{ color: colors.color }}>
            {names.playerName || names.shortName}
          </span>
          {names.playerName ? (
            <span className={styles.Short}>{names.shortName}</span>
          ) : null}
        </span>
        <HeroMark factionId={current} label={false} />
        <span className={styles.Chevron} aria-hidden />
      </button>
      {open ? (
        <div className={styles.Menu} role="listbox">
          <div className={styles.MenuTitle}>
            <FormattedMessage
              id="BMcDn8"
              description="Title of the menu for switching which player the device is acting as."
              defaultMessage="Play As"
            />
          </div>
          {orderedFactionIds.map((factionId) => (
            <SwitcherRow
              key={factionId}
              factionId={factionId}
              selected={factionId === current}
              close={() => setOpen(false)}
            />
          ))}
          <div className={styles.Views}>
            <span className={styles.ViewQR}>
              <QRCodeButtonWrapper variant="icon" />
            </span>
            <Link
              href={`/game/${gameId}/main`}
              className={styles.ViewLink}
              onClick={() => setOpen(false)}
            >
              <FormattedMessage
                id="yBACfb"
                description="Text on a button that opens the main screen of the assistant."
                defaultMessage="Main Screen"
              />
            </Link>
            <Conditional appSection="OBJECTIVES">
              <Link
                href={`/game/${gameId}/objectives`}
                className={styles.ViewLink}
                onClick={() => setOpen(false)}
              >
                <FormattedMessage
                  id="9m91nk"
                  description="Text on a button that opens the objective view of the assistant."
                  defaultMessage="Objective View"
                />
              </Link>
            </Conditional>
            <Link
              href={`/game/${gameId}`}
              className={styles.ViewLink}
              onClick={() => setOpen(false)}
            >
              <FormattedMessage
                id="eNt1tO"
                description="Link in the play-as menu to the page listing every view and faction of the game."
                defaultMessage="All Views"
              />
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SwitcherRow({
  factionId,
  selected,
  close,
}: {
  factionId: FactionId;
  selected: boolean;
  close: () => void;
}) {
  const faction = useFaction(factionId);
  const gameId = useGameId();
  const names = useFactionDisplayNameObject(factionId);
  const router = useRouter();

  if (!faction) {
    return null;
  }
  const color = faction.passed
    ? "var(--passed-text)"
    : getFactionBorder(faction);

  return (
    <button
      role="option"
      aria-selected={selected}
      className={`${styles.Row} ${selected ? "selected" : ""}`}
      style={{ ["--fc" as string]: color }}
      onClick={() => {
        close();
        if (!selected) {
          router.push(`/game/${gameId}/${factionId}`);
        }
      }}
    >
      <FactionCircle borderColor={color} factionId={factionId} size={32} />
      <span className={styles.Names}>
        {names.playerName ? (
          <>
            <span>{names.playerName}</span>
            <span className={styles.Dot}>&middot;</span>
          </>
        ) : null}
        <span className={styles.Faction}>
          {names.playerName ? names.shortName : names.name}
        </span>
      </span>
    </button>
  );
}
