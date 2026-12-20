import HeroMark from "../../../../../../../src/components/HeroMark/HeroMark";
import dynamic from "next/dynamic";
import React, { CSSProperties, ReactNode, useSyncExternalStore } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import Card from "../../../../../../../src/components/Card/Card";
import ExpeditionSelector from "../../../../../../../src/components/Expedition/ExpeditionSelector";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import VPTrack from "../../../../../../../src/components/VPTrack/VPTrack";
import PromissoryMenu from "../../../../../../../src/components/PromissoryMenu/PromissoryMenu";
import {
  StrategyCardNumber,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import TimerDisplay from "../../../../../../../src/components/TimerDisplay/TimerDisplay";
import { useDisplayedTurnTime } from "../../../../../../../src/components/TurnTimer/TurnTimer";
import {
  useNewSpeaker,
  useSelectedAction,
} from "../../../../../../../src/context/actionLogDataHooks";
import {
  useActiveCombat,
  useOptions,
  usePrimaryCompleted,
  useStrategyCards,
  useTimers,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useAllSecondariesCompleted,
  useFactionColors,
  useFactionDisplayNameObject,
  useIsFactionPassed,
  useNumFactions,
} from "../../../../../../../src/context/factionDataHooks";
import { useSpeaker } from "../../../../../../../src/context/stateDataHooks";
import { LockedButtons } from "../../../../../../../src/LockedButton";
import { FactionTimer } from "../../../../../../../src/Timer";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { sortStrategyCards } from "../../../../../../../src/util/strategyCards";
import { phaseString } from "../../../../../../../src/util/strings";
import { Optional } from "../../../../../../../src/util/types/types";
import {
  AdditionalActions,
  FactionActionButtons,
  PuppetsOnAString,
} from "./ActionPhase";
import styles from "./TvActionPhase.module.scss";
import { PhonePickerProvider } from "../../../../../../../src/components/PickerSheet/PickerSheet";
import turn from "../../../(faction)/[factionId]/elements/Turn.module.scss";
import GiveNotes from "../../../(faction)/[factionId]/elements/GiveNotes";

const FactionPanel = dynamic(
  () => import("../../../../../../../src/components/FactionPanel"),
  {
    loading: () => <div className="popupIcon">&#x24D8;</div>,
    ssr: false,
  },
);

// Same breakpoint as the TV page shell (fixed header, no summary column).
const TV_QUERY = "(min-width: 68.76rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(TV_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function useIsTV() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(TV_QUERY).matches,
    () => false,
  );
}

type CardWithFaction = StrategyCard & { faction: FactionId };

function useInitiativeGroups() {
  const strategyCards = useStrategyCards();
  const groups: Partial<Record<FactionId, CardWithFaction[]>> = {};
  sortStrategyCards(Object.values(strategyCards)).forEach((card) => {
    if (!card.faction) {
      return;
    }
    const list = groups[card.faction] ?? [];
    list.push({ ...card, faction: card.faction });
    groups[card.faction] = list;
  });
  return Object.values(groups).filter((cards) => cards.length > 0);
}

// TV action phase: initiative list | actions + confirm | turn timer + times.
export default function TvActionPhase({
  activeFactionId,
  onDeckFactionId,
  complete,
}: {
  activeFactionId: Optional<FactionId>;
  onDeckFactionId: Optional<FactionId>;
  // What the centre shows once everyone has passed.
  complete: ReactNode;
}) {
  const groups = useInitiativeGroups();
  const factionIds = groups.map((cards) => cards[0]!.faction);

  return (
    <div className={styles.Tv}>
      {activeFactionId ? <AmbientEdge factionId={activeFactionId} /> : null}
      <Initiative
        groups={groups}
        activeFactionId={activeFactionId}
        onDeckFactionId={onDeckFactionId}
      />
      <div className={styles.Centre}>
        {activeFactionId ? (
          <ActionsColumn activeFactionId={activeFactionId} />
        ) : (
          <div className={`${styles.Window} ${styles.Complete}`}>
            <span className="nf" aria-hidden>
              <i />
            </span>
            {complete}
          </div>
        )}
      </div>
      <div className={styles.Right}>
        {activeFactionId ? (
          <TurnWindow activeFactionId={activeFactionId} />
        ) : null}
        <TimeWindow factionIds={factionIds} />
      </div>
    </div>
  );
}

// ===== Left: initiative =====
function Initiative({
  groups,
  activeFactionId,
  onDeckFactionId,
}: {
  groups: CardWithFaction[][];
  activeFactionId: Optional<FactionId>;
  onDeckFactionId: Optional<FactionId>;
}) {
  const numFactions = useNumFactions();
  return (
    <div
      className={`${styles.Window} ${styles.Initiative} ${
        numFactions > 6 ? styles.compact : ""
      }`}
    >
      <span className="nf" aria-hidden>
        <i />
      </span>
      <div className={`nfTab ${styles.Tab}`}>
        <FormattedMessage
          id="neonInitiative"
          description="Tab title of the window listing players in initiative order."
          defaultMessage="Initiative"
        />
      </div>
      {groups.map((cards) => (
        <InitiativeRow
          key={cards[0]!.id}
          cards={cards}
          isActive={cards[0]!.faction === activeFactionId}
          isNext={cards[0]!.faction === onDeckFactionId}
        />
      ))}
    </div>
  );
}

function InitiativeRow({
  cards,
  isActive,
  isNext,
}: {
  cards: CardWithFaction[];
  isActive: boolean;
  isNext: boolean;
}) {
  const factionId = cards[0]!.faction;
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const isPassed = useIsFactionPassed(factionId);
  const speaker = useSpeaker();
  const options = useOptions();

  return (
    <div
      className={`${styles.Row} ${isActive ? styles.active : ""} ${
        isPassed ? styles.passed : ""
      }`}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <span className={styles.Emblem}>
        <FactionIcon factionId={factionId} size="100%" />
      </span>
      <div className={styles.Who}>
        <div className={styles.Names}>
          <span className={styles.Player}>
            {names.playerName ?? names.name}
          </span>
          {names.playerName ? (
            <span className={styles.FactionShort}>{names.shortName}</span>
          ) : null}
          <HeroMark factionId={factionId} />
          <span className={styles.Info}>
            <FactionPanel factionId={factionId} options={options} />
          </span>
        </div>
        <div className={styles.CardLine}>
          <span className={styles.Cards}>
            {cards.map((card) => (
              <span
                key={card.id}
                className={`${styles.CardTag} ${card.used ? styles.used : ""}`}
              >
                <StrategyCardNumber number={strategyCardNumber(card)} />
                <span className={styles.Slash}>/</span>
                <span className={styles.CardName}>{card.name}</span>
              </span>
            ))}
          </span>
          <VPTrack
            factionId={factionId}
            trackClassName={styles.VPTrack}
            numClassName={styles.VPNum}
          />
        </div>
      </div>
      <div className={styles.Status}>
        {speaker === factionId ? (
          <span className={styles.Speaker}>
            ◆{" "}
            <FormattedMessage
              id="knjCH0"
              description="The title of the player that has the Speaker token."
              defaultMessage="Speaker"
            />
          </span>
        ) : null}
        {isActive ? (
          <span className={styles.Now}>
            <FormattedMessage
              id="neonNow"
              description="Status beside the player whose turn it is."
              defaultMessage="> Now"
            />
          </span>
        ) : isPassed ? (
          <span className={styles.PassedTag}>
            <FormattedMessage
              id="neonPassed"
              description="Status beside a player who has passed."
              defaultMessage="Passed"
            />
          </span>
        ) : isNext ? (
          <span className={styles.Next}>
            <FormattedMessage
              id="neonTvOnDeck"
              description="Status beside the player whose turn is next."
              defaultMessage="On deck"
            />
          </span>
        ) : null}
      </div>
    </div>
  );
}

// ===== Centre: actions, confirm, other buttons =====
function ActionsColumn({ activeFactionId }: { activeFactionId: FactionId }) {
  const selectedAction = useSelectedAction();
  const newSpeaker = useNewSpeaker();
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const intl = useIntl();
  const tactical = selectedAction === "Tactical";

  // Same rules as NextPlayerButtons: no action yet means Skip Turn; Politics
  // needs a new speaker first; Pass has no "another action".
  const waitingForSpeaker = selectedAction === "Politics" && !newSpeaker;
  const canAnother =
    !!selectedAction && selectedAction !== "Pass" && !waitingForSpeaker;

  return (
    <>
      <div className={`${styles.Window} ${styles.Actions}`}>
        <span className="nf" aria-hidden>
          <i />
        </span>
        <div className={`nfTab ${styles.Tab}`}>
          <FormattedMessage
            id="neonActions"
            description="Tab title of the window holding the active player's action."
            defaultMessage="Actions"
          />
        </div>
        <div className={styles.Modes}>
          <FactionActionButtons factionId={activeFactionId} />
        </div>
        <div
          className={`${styles.Content} ${
            tactical ? `${styles.Tiles} ${turn.Tiles}` : ""
          }`}
          // "card": a strategy card's body; its pickers and secondary cells
          // tighten so the card fits the window.
          data-ctx={tactical ? "tiles" : "card"}
        >
          {tactical ? (
            // Tactical steps open the tap-to-pick sheet, as on the phone,
            // instead of hover menus spilling out of the tiles.
            <PhonePickerProvider>
              <AdditionalActions factionId={activeFactionId} />
            </PhonePickerProvider>
          ) : (
            <AdditionalActions factionId={activeFactionId} />
          )}
        </div>
        <Card label="End of Turn" style={{ width: "100%" }}>
          <ExpeditionSelector factionId={activeFactionId} />
        </Card>
      </div>

      <div className={styles.ConfirmRow}>
        <TvGive factionId={activeFactionId} />
        <button
          className={styles.Another}
          onClick={() => dataUpdate(Events.EndTurnEvent({ samePlayer: true }))}
          disabled={viewOnly || !canAnother}
        >
          <span className="nf" aria-hidden>
            <i />
          </span>
          <span className={styles.Label}>
            <FormattedMessage
              id="neonAnotherShort"
              description="Short text on a narrow button that lets the player take another action."
              defaultMessage="Another Action"
            />
          </span>
        </button>
        <div
          className={`${styles.Window} ${styles.Confirm} ${
            selectedAction ? "" : styles.Idle
          }`}
        >
          <span className="nf" aria-hidden>
            <i />
          </span>
          <div className={`nfTab ${styles.Tab}`}>
            <FormattedMessage
              id="neonConfirm"
              description="Tab title of the window holding the End Turn button."
              defaultMessage="Confirm"
            />
          </div>
          <button
            className={styles.EndTurn}
            onClick={() => dataUpdate(Events.EndTurnEvent({}))}
            disabled={viewOnly || !selectedAction || waitingForSpeaker}
          >
            <FormattedMessage
              id="NxpzKH"
              description="Text on a button that will end the player's turn."
              defaultMessage="End Turn"
            />
          </button>
        </div>
      </div>

      <div className={styles.OverrideRow}>
        <button
          className={styles.SkipKey}
          onClick={() => dataUpdate(Events.EndTurnEvent({ skipTurn: true }))}
          disabled={viewOnly}
        >
          <FormattedMessage
            id="EfG8OO"
            description="Text on a button that will skip a player's turn."
            defaultMessage="Skip Turn"
          />
        </button>
        <div className={styles.Advance}>
          <span className="nf" aria-hidden>
            <i />
          </span>
          <LockedButtons
            unlocked={false}
            buttons={[
              {
                text: intl.formatMessage(
                  {
                    id: "8/h2ME",
                    defaultMessage: "Advance to {phase} Phase",
                    description:
                      "Text on a button that will advance the game to a specific phase.",
                  },
                  { phase: phaseString("STATUS", intl) },
                ),
                onClick: () => {
                  dataUpdate(Events.AdvancePhaseEvent());
                },
                primary: false,
              },
            ]}
            viewOnly={viewOnly}
          />
        </div>
      </div>
      {selectedAction && !waitingForSpeaker ? (
        <PuppetsOnAString activeFactionId={activeFactionId} />
      ) : null}
    </>
  );
}

// The screen edge breathes in the active player's colour, a little quicker
// as the turn runs long. Kept slow: it sits in everyone's peripheral vision
// for the whole game.
const PULSE = {
  NORMAL: "6s",
  CHIME_PASSED: "4.5s",
  COUNTDOWN: "3.5s",
  TIME_UP: "2.5s",
} as const;

function AmbientEdge({ factionId }: { factionId: FactionId }) {
  const colors = useFactionColors(factionId);
  const turnTime = useDisplayedTurnTime();
  const state = turnTime?.state ?? "NORMAL";
  return (
    <div
      aria-hidden
      className={`${styles.Ambient} ${state === "TIME_UP" ? styles.Urgent : ""}`}
      style={
        {
          "--ac": colors.color,
          "--pulse": PULSE[state],
        } as CSSProperties
      }
    />
  );
}

// ===== Right: turn timer and player times =====
function TurnWindow({ activeFactionId }: { activeFactionId: FactionId }) {
  const activeCombat = useActiveCombat();
  const allSecondariesCompleted = useAllSecondariesCompleted();
  const primaryCompleted = usePrimaryCompleted();
  const turnTime = useDisplayedTurnTime();
  const names = useFactionDisplayNameObject(activeFactionId);
  const colors = useFactionColors(activeFactionId);

  // The faction's running total; it also drives that faction's timer.
  const factionTimer = (
    <FactionTimer
      active={(!primaryCompleted || allSecondariesCompleted) && !activeCombat}
      factionId={activeFactionId}
      hideHours={!turnTime}
    />
  );

  return (
    <div
      className={`${styles.Window} ${styles.Turn}`}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <span className="nf" aria-hidden>
        <i />
      </span>
      <div className={`nfTab ${styles.Tab}`}>
        <FormattedMessage
          id="neonTurnOf"
          description="Tab title of the turn timer window, with the active player's name."
          defaultMessage="Turn · {name}"
          values={{ name: names.playerName ?? names.shortName }}
        />
      </div>
      <span className={styles.TurnEmblem}>
        <FactionIcon factionId={activeFactionId} size="100%" />
      </span>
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
          <div className={styles.Total}>
            <FormattedMessage
              id="neonTotal"
              description="Label before the active player's total time this game."
              defaultMessage="Total"
            />
            <span>:</span>
            <span className={styles.TotalTime}>{factionTimer}</span>
          </div>
        </>
      ) : (
        <span className={styles.BigTotal}>{factionTimer}</span>
      )}
    </div>
  );
}

function TimeWindow({ factionIds }: { factionIds: FactionId[] }) {
  const timers = useTimers();
  const max = Math.max(1, ...factionIds.map((id) => timers[id] ?? 0));
  return (
    <div className={`${styles.Window} ${styles.Times}`}>
      <span className="nf" aria-hidden>
        <i />
      </span>
      <div className={`nfTab ${styles.Tab}`}>
        <FormattedMessage
          id="neonPlayerTime"
          description="Tab title of the chart of each player's total time this game."
          defaultMessage="Player time"
        />
      </div>
      <div className={styles.Bars}>
        {factionIds.map((factionId) => (
          <TimeBar
            key={factionId}
            factionId={factionId}
            fraction={(timers[factionId] ?? 0) / max}
            time={timers[factionId] ?? 0}
          />
        ))}
      </div>
    </div>
  );
}

function TimeBar({
  factionId,
  fraction,
  time,
}: {
  factionId: FactionId;
  fraction: number;
  time: number;
}) {
  const colors = useFactionColors(factionId);
  const minutes = Math.round(time / 60);
  return (
    <div
      className={styles.BarCol}
      style={{ "--fc": colors.color, "--h": fraction } as CSSProperties}
    >
      <div className={styles.BarTrack}>
        <span className={styles.Bar} />
      </div>
      <span className={styles.BarEmblem}>
        <FactionIcon factionId={factionId} size="100%" />
      </span>
      <span className={styles.BarTime}>
        {Math.floor(minutes / 60)}:{String(minutes % 60).padStart(2, "0")}
      </span>
    </div>
  );
}

// Give: the phone's note buttons (each opens the faction picker sheet).
// Mahact's Alliance works differently; keep the full promissory menu there.
function TvGive({ factionId }: { factionId: FactionId }) {
  if (factionId === "Mahact Gene-Sorcerers") {
    return (
      <div className={`${styles.GiveTile}`}>
        <span className={styles.GiveFace} aria-hidden>
          <span className={styles.GiveIcon} />
          <FormattedMessage
            id="neonGive"
            description="Tile that opens the menu for giving promissory notes (Support for the Throne, Alliance)."
            defaultMessage="Give"
          />
        </span>
        <PromissoryMenu factionId={factionId} />
      </div>
    );
  }
  return (
    <div className={styles.GiveSlot}>
      <GiveNotes factionId={factionId} />
    </div>
  );
}
