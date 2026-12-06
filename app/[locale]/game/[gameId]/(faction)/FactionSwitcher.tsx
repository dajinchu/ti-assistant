"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
import FactionCircle from "../../../../../src/components/FactionCircle/FactionCircle";
import { useGameId, useStrategyCards } from "../../../../../src/context/dataHooks";
import {
  useFaction,
  useFactionDisplayNameObject,
} from "../../../../../src/context/factionDataHooks";
import { useActiveFactionId } from "../../../../../src/context/gameDataHooks";
import { usePhase } from "../../../../../src/context/stateDataHooks";
import { getFactionBorder } from "../../../../../src/util/factions";
import { getStrategyCardsForFaction } from "../../../../../src/util/helpers";
import { rem } from "../../../../../src/util/util";
import { useFactionSwitcherOrder } from "./factions-section";
import styles from "./FactionSwitcher.module.scss";

// Nav bar control on a faction page: the current faction's emblem, opening a
// list of every faction. Renders nothing elsewhere.
export default function FactionSwitcher() {
  const pathname = usePathname();
  const match = /\/game\/[^/]+\/([^/?#]+)\/?$/.exec(pathname);
  if (!match || !match[1]) {
    return null;
  }
  return <Switcher current={decodeURIComponent(match[1]) as FactionId} />;
}

function Switcher({ current }: { current: FactionId }) {
  const currentFaction = useFaction(current);
  const orderedFactionIds = useFactionSwitcherOrder();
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
        className={`iconButton ${styles.Trigger}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Switch player"
        onClick={() => setOpen((o) => !o)}
      >
        <FactionCircle
          borderColor={getFactionBorder(currentFaction)}
          factionId={current}
          size={30}
        />
        <span className={styles.Chevron} aria-hidden>
          &#9662;
        </span>
      </button>
      {open ? (
        <div className={styles.Menu} role="listbox">
          <div className={styles.MenuTitle}>
            <FormattedMessage
              id="NcQEV0"
              description="Label for a list of the players in the game."
              defaultMessage="Players"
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
  const activeFactionId = useActiveFactionId();
  const faction = useFaction(factionId);
  const gameId = useGameId();
  const names = useFactionDisplayNameObject(factionId);
  const phase = usePhase();
  const router = useRouter();
  const strategyCards = useStrategyCards();

  if (!faction) {
    return null;
  }
  const isActive =
    (phase === "ACTION" || phase === "STRATEGY") &&
    activeFactionId === factionId;
  const cards = getStrategyCardsForFaction(strategyCards, factionId);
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
      {isActive ? <span className={styles.Turn}>&bull;</span> : null}
      {cards.length > 0 ? (
        <span
          className={styles.Cards}
          style={{ opacity: cards.every((c) => c.used) ? 0.5 : 1 }}
        >
          {cards.map((c) => c.order).join(" ")}
        </span>
      ) : null}
    </button>
  );
}
