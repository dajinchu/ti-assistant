"use client";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
import { useFactionColors, useHasUnspentHero } from "../../context/factionDataHooks";
import styles from "./HeroMark.module.scss";

// The three-bar hero mark (the upright bars with a slanted foot on a hero card) that says "this player's hero is unlocked and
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
  // Show the tiny HERO tag beside the stripes.
  label?: boolean;
  className?: string;
}) {
  const present = useHasUnspentHero(factionId);
  const colors = useFactionColors(factionId);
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
      style={{ "--hm": colors.color } as CSSProperties}
      data-part="hero-mark"
    >
      <svg
        className={styles.Stripes}
        viewBox="0 0 26 24"
        aria-hidden
      >
        {[1.5, 10, 18.5].map((x) => (
          <path
            key={x}
            d={`M${x} 2 L${x + 6} 2 L${x + 6} 22 L${x} 17.5 Z`}
            pathLength={1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {label ? (
        <span className={styles.Label}>
          <FormattedMessage
            id="neonHeroMark"
            description="Tiny tag beside the three-bar hero mark on a player whose hero is unlocked and not yet played."
            defaultMessage="Hero"
          />
        </span>
      ) : null}
    </span>
  );
}
