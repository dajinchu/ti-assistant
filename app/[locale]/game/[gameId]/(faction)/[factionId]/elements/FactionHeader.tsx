import dynamic from "next/dynamic";
import { CSSProperties } from "react";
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

  return (
    <div
      className={styles.Header}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <FactionVPControl factionId={factionId} />
      <div className={styles.Identity}>
        <div className={styles.Name}>
          <span className={styles.NameText}>{names.name}</span>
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
