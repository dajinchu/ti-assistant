// TV layout for the strategy phase (wide screens only; see the module's
// media queries). Cards window on the left; picking window, pick order and the
// advance button on the right. Same events as StrategyCardSelectList.
import dynamic from "next/dynamic";
import { CSSProperties, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import SpeakerToken from "../../../../../../../src/components/SpeakerToken/SpeakerToken";
import {
  StrategyCardMini,
  StrategyCardNumber,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import TimerDisplay from "../../../../../../../src/components/TimerDisplay/TimerDisplay";
import { useDisplayedTurnTime } from "../../../../../../../src/components/TurnTimer/TurnTimer";
import {
  useAgenda,
  useOptions,
  useStrategyCards,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import {
  useActiveFactionId,
  useManualFactionVPs,
  useOnDeckFactionId,
  useOrderedFactionIds,
  useScoredFactionVPs,
} from "../../../../../../../src/context/gameDataHooks";
import { useSpeaker } from "../../../../../../../src/context/stateDataHooks";
import { FactionTimer } from "../../../../../../../src/Timer";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";
import { phaseString } from "../../../../../../../src/util/strings";
import styles from "./StrategyPhase.module.scss";
import { LockGlyph } from "../../../../../../../src/LockedButton";

const FactionPanel = dynamic(
  () => import("../../../../../../../src/components/FactionPanel"),
  {
    loading: () => <div className="popupIcon">&#x24D8;</div>,
    ssr: false,
  },
);

function wc(color: string) {
  return { "--wc": color } as CSSProperties;
}

// Emblem, player name in the faction colour, short faction name after it.
function NameTag({
  factionId,
  iconSize,
  size = "md",
}: {
  factionId: FactionId;
  iconSize: number;
  size?: "md" | "lg";
}) {
  const names = useFactionDisplayNameObject(factionId);
  const colors = useFactionColors(factionId);
  return (
    <span
      className={`${styles.NameTag} ${size === "lg" ? styles.lg : ""}`}
      style={{ "--fc": colors.color } as CSSProperties}
      title={
        names.playerName ? `${names.playerName} · ${names.name}` : names.name
      }
    >
      {iconSize ? <FactionIcon factionId={factionId} size={iconSize} /> : null}
      <span className={styles.NameTagPlayer}>
        {names.playerName ?? names.shortName}
      </span>
      {names.playerName ? (
        <span className={styles.NameTagFaction}>{names.shortName}</span>
      ) : null}
    </span>
  );
}

function FactionInfo({ factionId }: { factionId: FactionId }) {
  const options = useOptions();
  return (
    <span className={styles.Info}>
      <FactionPanel factionId={factionId} options={options} />
    </span>
  );
}

function useNumPicks() {
  const strategyCards = useStrategyCards();
  const factionIds = useOrderedFactionIds("MAP");
  const numFactions = factionIds.length;
  const picked = Object.values(strategyCards).filter(
    (card) => !!card.faction,
  ).length;
  const total =
    numFactions === 3 || numFactions === 4 ? numFactions * 2 : numFactions;
  return { picked, total };
}

export function TvCardsWindow({
  checksAndBalancesMenu,
}: {
  // Rendered instead of PICK when Checks and Balances is in play.
  checksAndBalancesMenu: (cardId: StrategyCardId) => ReactNode;
}) {
  const dataUpdate = useDataUpdate();
  const checksAndBalancesAgenda = useAgenda("Checks and Balances");
  const activeFactionId = useActiveFactionId();
  const strategyCards = useStrategyCards();
  const viewOnly = useViewOnly();

  const orderedStrategyCards = sortStrategyCards(
    Object.values(strategyCards),
    /* ignoreZero */ true,
  );
  const checksAndBalances =
    !!checksAndBalancesAgenda && !!checksAndBalancesAgenda.passed;

  return (
    <div className={styles.TvCards} style={wc("var(--hue-frame)")}>
      <span className="nf" aria-hidden>
        <i />
      </span>
      <span className="nfTab">
        <FormattedMessage
          id="neonStrategyCards"
          description="Title of the window listing the strategy cards."
          defaultMessage="Strategy Cards"
        />
      </span>
      <div className={styles.TvCardRows}>
        {orderedStrategyCards.map((card) => {
          const canPick =
            !card.faction && !!activeFactionId && !card.invalid && !viewOnly;
          const pick =
            canPick && !checksAndBalances && activeFactionId
              ? () =>
                  dataUpdate(
                    Events.AssignStrategyCardEvent(
                      activeFactionId,
                      card.id,
                      activeFactionId,
                    ),
                  )
              : undefined;
          const dim = !!card.faction || !!card.invalid;
          return (
            <div
              key={card.id}
              className={`${styles.TvCardRow} ${dim ? styles.dim : ""} ${
                pick ? styles.pickable : ""
              }`}
              onClick={pick}
            >
              <span className={styles.TvCardNumber}>
                <StrategyCardMini
                  number={strategyCardNumber(card)}
                  height={46}
                  faded={dim}
                />
              </span>
              <span className={styles.TvCardName}>{card.name}</span>
              {card.tradeGoods && !card.faction ? (
                <span className={styles.TvCardTg}>
                  <span aria-hidden>
                    {"◇".repeat(Math.min(card.tradeGoods, 6))}
                  </span>
                  <FormattedMessage
                    id="neonTradeGoodBonus"
                    description="Trade goods sitting on an unpicked strategy card."
                    defaultMessage="+{count} TG"
                    values={{ count: card.tradeGoods }}
                  />
                </span>
              ) : null}
              <span className={styles.TvCardRight}>
                {card.faction ? (
                  <NameTag factionId={card.faction} iconSize={36} />
                ) : !activeFactionId ? null : checksAndBalances ? (
                  checksAndBalancesMenu(card.id)
                ) : (
                  <button
                    className={styles.PickButton}
                    disabled={!pick}
                    onClick={(e) => {
                      e.stopPropagation();
                      pick?.();
                    }}
                  >
                    <FormattedMessage
                      id="neonPick"
                      description="Button that assigns a strategy card to the player who is picking."
                      defaultMessage="Pick"
                    />
                  </button>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TvPickingWindow() {
  const intl = useIntl();
  const activeFactionId = useActiveFactionId();
  const onDeckFactionId = useOnDeckFactionId();
  const names = useFactionDisplayNameObject(
    activeFactionId ?? "Vuil'raith Cabal",
  );
  const turnTime = useDisplayedTurnTime();
  const { picked, total } = useNumPicks();

  const who = activeFactionId ? (names.playerName ?? names.shortName) : "";
  const colors = useFactionColors(activeFactionId ?? "Vuil'raith Cabal");
  const hue = activeFactionId ? colors.color : "var(--hue-act)";

  return (
    <div
      className={styles.TvPicking}
      style={{ ...wc(hue), "--fc": hue } as CSSProperties}
    >
      <span className="nf" aria-hidden>
        <i />
      </span>
      <span className="nfTab">
        {activeFactionId ? (
          <FormattedMessage
            id="neonPickingWho"
            description="Window title naming the player who is picking a strategy card."
            defaultMessage="Picking · {who}"
            values={{ who }}
          />
        ) : (
          <FormattedMessage
            id="neonPicking"
            description="Window title for the strategy card picker once everyone has picked."
            defaultMessage="Picking"
          />
        )}
      </span>
      {activeFactionId ? (
        <div className={styles.TvPickingBody}>
          <div className={styles.TvPickingHead}>
            <FactionIcon factionId={activeFactionId} size={84} />
            <div className={styles.TvPickingWho}>
              <span className={styles.TvPickingName}>
                <NameTag factionId={activeFactionId} iconSize={0} size="lg" />
                <FactionInfo factionId={activeFactionId} />
              </span>
              <span className={styles.TvPickCount}>
                <FormattedMessage
                  id="neonPickNOfM"
                  description="Which strategy card pick this is out of all picks this round."
                  defaultMessage="Pick {n} of {m}"
                  values={{ n: Math.min(picked + 1, total), m: total }}
                />
              </span>
            </div>
            <div className={styles.TvTimer}>
              {turnTime ? (
                <>
                  <TimerDisplay
                    time={turnTime.time}
                    hideHours
                    style={{
                      color: turnTime.color,
                      transition: "color 300ms",
                    }}
                  />
                  <span className={styles.TvSubTimer}>
                    <FactionTimer active factionId={activeFactionId} />
                  </span>
                </>
              ) : (
                <FactionTimer active factionId={activeFactionId} hideHours />
              )}
            </div>
          </div>
          <div className={styles.TvPickingFoot}>
            <span />
            {onDeckFactionId ? (
              <span className={styles.TvOnDeck}>
                <FormattedMessage
                  id="S0vXJt"
                  description="Label showing that the specific player is up next."
                  defaultMessage="On Deck"
                />
                <NameTag factionId={onDeckFactionId} iconSize={24} />
              </span>
            ) : null}
          </div>
        </div>
      ) : (
        <div className={styles.TvComplete}>
          <FormattedMessage
            id="Gns4AS"
            description="Text showing that the current phase is complete"
            defaultMessage="{phase} Phase Complete"
            values={{ phase: phaseString("STRATEGY", intl) }}
          />
        </div>
      )}
    </div>
  );
}

function PickOrderRow({
  factionId,
  index,
}: {
  factionId: FactionId;
  index: number;
}) {
  const activeFactionId = useActiveFactionId();
  const speaker = useSpeaker();
  const strategyCards = useStrategyCards();
  const manualVPs = useManualFactionVPs(factionId);
  const scoredVPs = useScoredFactionVPs(factionId);

  const cards = sortStrategyCards(
    Object.values(strategyCards).filter((card) => card.faction === factionId),
  );
  const isActive = activeFactionId === factionId;

  return (
    <div className={`${styles.PickRow} ${isActive ? styles.active : ""}`}>
      <span className={styles.PickIndex}>
        {(index + 1).toString().padStart(2, "0")}
      </span>
      <NameTag factionId={factionId} iconSize={30} />
      <FactionInfo factionId={factionId} />
      {speaker === factionId ? <SpeakerToken height={20} /> : null}
      <span className={styles.PickRight}>
        {cards.map((card) => (
          <span key={card.id} className={styles.PickCard}>
            <StrategyCardNumber number={strategyCardNumber(card)} />
            <span className={styles.PickSlash}>/</span>
            <span className={styles.PickCardName}>{card.name}</span>
          </span>
        ))}
        {isActive ? (
          <span className={styles.PickingTag}>
            <FormattedMessage
              id="neonPickingNow"
              description="Shown next to the player currently picking a strategy card."
              defaultMessage="Picking"
            />
          </span>
        ) : cards.length === 0 ? (
          <span className={styles.PickNone}>—</span>
        ) : null}
      </span>
      <span className={styles.PickVp} title="VP">
        {manualVPs + scoredVPs}
        <small>
          <FormattedMessage
            id="neonVpShort"
            description="Short label for victory points."
            defaultMessage="VP"
          />
        </small>
      </span>
    </div>
  );
}

export function TvPickOrderWindow() {
  const factionIds = useOrderedFactionIds("SPEAKER");
  return (
    <div className={styles.TvPickOrder} style={wc("var(--hue-frame)")}>
      <span className="nf" aria-hidden>
        <i />
      </span>
      <span className="nfTab">
        <FormattedMessage
          id="neonPickOrder"
          description="Title of the window listing players in strategy card pick order."
          defaultMessage="Pick Order"
        />
      </span>
      <div className={styles.PickRows}>
        {factionIds.map((factionId, index) => (
          <PickOrderRow key={factionId} factionId={factionId} index={index} />
        ))}
      </div>
    </div>
  );
}

// Disabled with a lock while anyone still has to pick; same event as before.
export function TvAdvanceButton() {
  const intl = useIntl();
  const dataUpdate = useDataUpdate();
  const activeFactionId = useActiveFactionId();
  const viewOnly = useViewOnly();
  const locked = !!activeFactionId;
  return (
    <div className={styles.TvAdvance} style={wc("var(--hue-frame)")}>
      <span className="nf" aria-hidden>
        <i />
      </span>
      <button
        className={styles.TvAdvanceButton}
        disabled={locked || viewOnly}
        onClick={() => dataUpdate(Events.AdvancePhaseEvent())}
      >
        {locked ? (
          <span className={styles.Lock} aria-hidden>
            <LockGlyph />
          </span>
        ) : null}
        <FormattedMessage
          id="8/h2ME"
          description="Text on a button that will advance the game to a specific phase."
          defaultMessage="Advance to {phase} Phase"
          values={{ phase: phaseString("ACTION", intl) }}
        />
      </button>
    </div>
  );
}
