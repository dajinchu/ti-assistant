"use client";

import dynamic from "next/dynamic";
import { CSSProperties, useLayoutEffect, useRef, useState } from "react";
import {
  FactionCCSummary,
  FactionVPControl,
} from "../../../../../../../src/FactionSummary";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import {
  StrategyCardMini,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import {
  useOptions,
  useStrategyCards,
} from "../../../../../../../src/context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import { StaticFactionTimer } from "../../../../../../../src/Timer";
import { getStrategyCardsForFaction } from "../../../../../../../src/util/helpers";
import styles from "./FactionHeader.module.scss";

const FactionPanel = dynamic(
  () => import("../../../../../../../src/components/FactionPanel"),
  {
    loading: () => <div className="popupIcon">&#x24D8;</div>,
    ssr: false,
  },
);

// Top of the phone view: VP, faction, player, and what the faction holds.
export default function FactionHeader({ factionId }: { factionId: FactionId }) {
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const options = useOptions();
  const strategyCards = useStrategyCards();
  const cards = getStrategyCardsForFaction(strategyCards, factionId);

  // Use the short name when the full name does not fit on one line, so a name
  // is never cut off mid-word.
  const nameRow = useRef<HTMLDivElement>(null);
  const sizer = useRef<HTMLSpanElement>(null);
  const [useShort, setUseShort] = useState(false);
  useLayoutEffect(() => {
    const row = nameRow.current;
    const full = sizer.current;
    if (!row || !full) {
      return;
    }
    function measure() {
      if (!row || !full) {
        return;
      }
      const panel = row.lastElementChild as HTMLElement | null;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const available = row.clientWidth - (panel ? panel.offsetWidth + gap : 0);
      setUseShort(full.offsetWidth > available);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    if (row.lastElementChild) {
      observer.observe(row.lastElementChild);
    }
    return () => observer.disconnect();
  }, [names.name]);

  return (
    <div
      className={styles.Header}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <FactionVPControl factionId={factionId} />
      <div className={styles.Identity}>
        <div className={styles.Name} ref={nameRow}>
          <span className={styles.NameText}>
            {useShort ? names.shortName : names.name}
          </span>
          <span className={`${styles.NameText} ${styles.Sizer}`} ref={sizer}>
            {names.name}
          </span>
          <FactionPanel factionId={factionId} options={options} />
        </div>
        <div className={styles.Player}>
          {names.playerName ? <span>{names.playerName}</span> : null}
          <StaticFactionTimer
            active={false}
            factionId={factionId}
            width={80}
            style={{ fontSize: "0.9375rem" }}
          />
        </div>
      </div>
      <div className={styles.Held}>
        {cards.map((card) => (
          <StrategyCardMini
            key={card.id}
            number={strategyCardNumber(card)}
            faded={card.used}
            height={40}
            label={card.name}
          />
        ))}
        <Conditional appSection="COMMAND_COUNTERS">
          <FactionCCSummary factionId={factionId} />
        </Conditional>
      </div>
    </div>
  );
}
