import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { CSSProperties, KeyboardEvent } from "react";
import { FormattedMessage } from "react-intl";
import { VPNumeral } from "../../../../../../../src/FactionSummary";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import {
  StrategyCardMini,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import { Strings } from "../../../../../../../src/components/strings";
import {
  useAttachments,
  useGameId,
  useOptions,
  usePlanets,
  useStrategyCards,
} from "../../../../../../../src/context/dataHooks";
import {
  useFaction,
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import {
  useCompleteOrderedFactionIds,
  useManualFactionVPs,
  useScoredFactionVPs,
} from "../../../../../../../src/context/gameDataHooks";
import { useSpeaker } from "../../../../../../../src/context/stateDataHooks";
import { getStrategyCardsForFaction } from "../../../../../../../src/util/helpers";
import {
  applyAllPlanetAttachments,
  filterToClaimedPlanets,
} from "../../../../../../../src/util/planets";
import styles from "./Tabs.module.scss";
import { setRememberedTab } from "./tabState";

const FactionPanel = dynamic(
  () => import("../../../../../../../src/components/FactionPanel"),
  {
    loading: () => <span className="popupIcon">&#x24D8;</span>,
    ssr: false,
  },
);

// Every faction in speaker order. Tapping a row opens that faction's page.
export default function PlayersTab({ factionId }: { factionId: FactionId }) {
  const order = useCompleteOrderedFactionIds("SPEAKER");
  return (
    <div className={styles.Stack} style={{ gap: "0.375rem" }}>
      {order.map((id) => (
        <PlayerRow key={id} factionId={id} isYou={id === factionId} />
      ))}
    </div>
  );
}

function PlayerRow({
  factionId,
  isYou,
}: {
  factionId: FactionId;
  isYou: boolean;
}) {
  const router = useRouter();
  const gameId = useGameId();
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const faction = useFaction(factionId);
  const options = useOptions();
  const speaker = useSpeaker();
  const strategyCards = useStrategyCards();
  const planets = usePlanets();
  const attachments = useAttachments();
  const manual = useManualFactionVPs(factionId);
  const scored = useScoredFactionVPs(factionId);

  if (!faction) {
    return null;
  }

  const cards = getStrategyCardsForFaction(strategyCards, factionId);
  let resources = 0;
  let influence = 0;
  for (const planet of applyAllPlanetAttachments(
    filterToClaimedPlanets(planets, factionId),
    attachments,
  )) {
    resources += planet.resources;
    influence += planet.influence;
  }

  function open() {
    // Land on that faction's turn view, as the faction circles do.
    setRememberedTab("turn");
    router.push(`/game/${gameId}/${factionId}`);
  }

  function onKey(event: KeyboardEvent) {
    if (event.target === event.currentTarget && event.key === "Enter") {
      open();
    }
  }

  return (
    <div
      className={`${styles.PlayerRow} ${isYou ? styles.you : ""} ${
        faction.passed ? styles.passed : ""
      }`}
      style={{ "--fc": colors.color } as CSSProperties}
      role="link"
      tabIndex={0}
      onClick={open}
      onKeyDown={onKey}
    >
      <div className={styles.PlayerVP}>
        <VPNumeral value={manual + scored} size={34} />
      </div>
      <div className={styles.PlayerBody}>
        <div className={styles.PlayerName}>
          <FactionIcon factionId={factionId} size={24} />
          <span className={styles.PlayerNameText}>
            {names.playerName ? `${names.playerName} · ` : ""}
            <span className={styles.FactionWord}>{names.name}</span>
          </span>
          <span
            className={styles.Info}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <FactionPanel factionId={factionId} options={options} />
          </span>
          {isYou ? (
            <span className={styles.YouMark}>
              <FormattedMessage
                id="zyqCgd"
                description="Marker for the player whose page is being viewed."
                defaultMessage="You"
              />
            </span>
          ) : null}
        </div>
        <div className={styles.PlayerMeta}>
          {cards.map((card) => (
            <StrategyCardMini
              key={card.id}
              number={strategyCardNumber(card)}
              faded={card.used}
              height={30}
              label={card.name}
            />
          ))}
          {speaker === factionId ? (
            <span className={styles.Tag}>
              <Strings.Speaker />
            </span>
          ) : null}
          {faction.passed ? (
            <span className={styles.Tag}>
              <FormattedMessage
                id="7ECd6J"
                description="Text on a button that will pass."
                defaultMessage="Pass"
              />
            </span>
          ) : null}
          <span className={styles.Totals}>
            <span className={styles.Res}>{resources}</span>
            <span className={styles.Inf}>{influence}</span>
          </span>
        </div>
      </div>
      <span className={styles.Chevron} aria-hidden>
        &rsaquo;
      </span>
    </div>
  );
}
