"use client";
import { useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
import { useHasUnspentHero } from "../../context/factionDataHooks";
import styles from "./HeroMark.module.scss";

// The gold four-point star that says "this player's hero is unlocked and
// unspent". It is derived from the leader state, so a client that loads after
// the unlock just shows it at rest. A client that is open when the hero goes
// from locked to readied sees it trace in and breathe three times; when the
// hero is purged or the score undone it fades out like phosphor.
export default function HeroMark({
  factionId,
  label = true,
  className,
}: {
  factionId: FactionId;
  // Show the tiny HERO tag beside the star.
  label?: boolean;
  className?: string;
}) {
  const present = useHasUnspentHero(factionId);
  const previous = useRef(present);
  const [mounted, setMounted] = useState(present);
  const [leaving, setLeaving] = useState(false);
  const [moment, setMoment] = useState(false);

  useEffect(() => {
    if (present === previous.current) {
      return;
    }
    previous.current = present;
    if (present) {
      setMounted(true);
      setLeaving(false);
      setMoment(true);
      const timer = setTimeout(() => setMoment(false), 5200);
      return () => clearTimeout(timer);
    }
    setLeaving(true);
    const timer = setTimeout(() => {
      setMounted(false);
      setLeaving(false);
      setMoment(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [present]);

  if (!mounted) {
    return null;
  }
  return (
    <span
      className={`${styles.HeroMark} ${moment ? styles.moment : ""} ${
        leaving ? styles.leaving : ""
      } ${className ?? ""}`}
      data-part="hero-mark"
    >
      <svg
        className={styles.Star}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="miter"
        aria-hidden
      >
        <path
          d="M12 2 L14.6 9.4 L22 12 L14.6 14.6 L12 22 L9.4 14.6 L2 12 L9.4 9.4 Z"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {label ? (
        <span className={styles.Label}>
          <FormattedMessage
            id="neonHeroMark"
            description="Tiny tag beside a gold star on a player whose hero is unlocked and not yet played."
            defaultMessage="Hero"
          />
        </span>
      ) : null}
    </span>
  );
}
