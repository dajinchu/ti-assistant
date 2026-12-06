"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
import FactionCircle from "../../../../../src/components/FactionCircle/FactionCircle";
import { useGameId } from "../../../../../src/context/dataHooks";
import {
  useFaction,
  useFactionDisplayNameObject,
} from "../../../../../src/context/factionDataHooks";
import { getFactionBorder } from "../../../../../src/util/factions";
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
        aria-label="Play As"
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
