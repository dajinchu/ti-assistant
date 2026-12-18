import dynamic from "next/dynamic";
import {
  CSSProperties,
  ReactNode,
  useState,
  useSyncExternalStore,
} from "react";
import { FormattedMessage, useIntl } from "react-intl";
import AgendaTimer from "../../../../../../../../src/components/AgendaTimer/AgendaTimer";
import Conditional from "../../../../../../../../src/components/Conditional/Conditional";
import FactionComponents from "../../../../../../../../src/components/FactionComponents/FactionComponents";
import FactionIcon from "../../../../../../../../src/components/FactionIcon/FactionIcon";
import FormattedDescription from "../../../../../../../../src/components/FormattedDescription/FormattedDescription";
import MawOfWorlds from "../../../../../../../../src/components/MawOfWorlds/MawOfWorlds";
import NumberInput from "../../../../../../../../src/components/NumberInput/NumberInput";
import { Selector } from "../../../../../../../../src/components/Selector/Selector";
import SpeakerToken from "../../../../../../../../src/components/SpeakerToken/SpeakerToken";
import Toggle from "../../../../../../../../src/components/Toggle/Toggle";
import VoteBlock, {
  canFactionVote,
  canUseBloodPact,
  computeRemainingVotes,
  getTargets,
  hasCouncilPreserve,
  translateOutcome,
} from "../../../../../../../../src/components/VoteBlock/VoteBlock";
import {
  useActionLog,
  useAgendas,
  useAttachments,
  useCurrentTurn,
  useLeaders,
  useOptions,
  usePlanets,
  useRelics,
  useStrategyCards,
  useTechs,
  useViewOnly,
} from "../../../../../../../../src/context/dataHooks";
import {
  useFactionDisplayNameObject,
  useFactions,
} from "../../../../../../../../src/context/factionDataHooks";
import { useObjectives } from "../../../../../../../../src/context/objectiveDataHooks";
import { useGameState } from "../../../../../../../../src/context/stateDataHooks";
import { ClientOnlyHoverMenu } from "../../../../../../../../src/HoverMenu";
import InfluenceSVG from "../../../../../../../../src/icons/planets/Influence";
import { LockedButtons } from "../../../../../../../../src/LockedButton";
import {
  getActionCardTargets,
  getActiveAgenda,
  getFactionVotes,
  getPlayedRelic,
  getPlayedRiders,
  getPromissoryTargets,
  getSelectedEligibleOutcomes,
} from "../../../../../../../../src/util/actionLog";
import {
  getCurrentPhaseLogEntries,
  getCurrentPhasePreviousLogEntries,
} from "../../../../../../../../src/util/api/actionLog";
import { useDataUpdate } from "../../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../../src/util/api/events";
import { hasTech } from "../../../../../../../../src/util/api/techs";
import { convertToFactionColor } from "../../../../../../../../src/util/factions";
import {
  outcomeString,
  phaseString,
  riderString,
} from "../../../../../../../../src/util/strings";
import { Optional } from "../../../../../../../../src/util/types/types";
import { objectKeys } from "../../../../../../../../src/util/util";
import {
  computeVoteBreakdown,
  DictatePolicy,
  PhaseCompleteSteps,
} from "../AgendaPhase";
import AfterAnAgendaIsRevealed from "./AfterAnAgendaIsRevealed";
import styles from "./AgendaTv.module.scss";
import { PhonePickerProvider } from "../../../../../../../../src/components/PickerSheet/PickerSheet";
import AgendaSelect from "./AgendaSelect";
import { CastVotesSection } from "./CastVotesSection";
import CovertLegislation from "./CovertLegislation";
import VoteTally from "./VoteTally";
import { getVotingOrder, SpeakerTieBreak } from "./VotingColumn";
import WhenAnAgendaIsRevealed from "./WhenAnAgendaIsRevealed";

const FactionPanel = dynamic(
  () => import("../../../../../../../../src/components/FactionPanel"),
  {
    loading: () => <div className="popupIcon">&#x24D8;</div>,
    ssr: false,
  },
);

// The TV layout only applies on wide screens; narrower screens keep the
// original two-column agenda screen.
const TV_QUERY = "only screen and (min-width: 68.76rem)";
function subscribeTv(callback: () => void) {
  const query = window.matchMedia(TV_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
export function useIsTv() {
  return useSyncExternalStore(
    subscribeTv,
    () => window.matchMedia(TV_QUERY).matches,
    () => false,
  );
}

// Influence still available to a faction this phase, plus its automatic
// extra votes; Maw of Worlds empties the influence.
function useAvailableVotes(factionId: Optional<FactionId>) {
  const actionLog = useActionLog();
  const agendas = useAgendas();
  const attachments = useAttachments();
  const factions = useFactions();
  const leaders = useLeaders();
  const options = useOptions();
  const planets = usePlanets();
  const relics = useRelics();
  const state = useGameState();
  const techs = useTechs();
  if (!factionId) {
    return { influence: 0, extraVotes: 0 };
  }
  const remaining = computeRemainingVotes(
    factionId,
    factions,
    planets,
    attachments,
    agendas,
    options,
    state,
    getCurrentPhasePreviousLogEntries(actionLog),
    leaders,
    techs,
  );
  const maw = relics["Maw of Worlds"];
  if (
    maw &&
    maw.owner === factionId &&
    getPlayedRelic(getCurrentPhaseLogEntries(actionLog), "Maw of Worlds")
  ) {
    remaining.influence = 0;
  }
  return remaining;
}

// Covert Legislation narrows the outcomes; everything below votes on this.
function useLocalAgenda() {
  const agendas = useAgendas();
  const currentTurn = useCurrentTurn();
  const activeAgenda = getActiveAgenda(currentTurn);
  const agenda = activeAgenda ? agendas[activeAgenda] : undefined;
  if (!agenda) {
    return undefined;
  }
  const local = structuredClone(agenda);
  const eligible = getSelectedEligibleOutcomes(currentTurn);
  if (eligible && eligible !== "None") {
    local.elect = eligible;
  }
  return local;
}

function Window({
  kind,
  label,
  className,
  children,
}: {
  kind: "directive" | "vote" | "order";
  label: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section className={`${styles.Window} ${styles[kind]} ${className ?? ""}`}>
      <span className="nf" aria-hidden>
        <i />
      </span>
      <div className={`nfTab ${styles.Tab}`}>{label}</div>
      {children}
    </section>
  );
}

function Name({
  factionId,
  size = "md",
}: {
  factionId: FactionId;
  size?: "md" | "lg";
}) {
  const names = useFactionDisplayNameObject(factionId);
  const factions = useFactions();
  const color = convertToFactionColor(factions[factionId]?.color);
  return (
    <span
      className={`${styles.Name} ${styles[size]}`}
      style={{ "--fc": color } as CSSProperties}
      title={names.name}
    >
      <span className={styles.Player}>
        {names.playerName ?? names.shortName}
      </span>
      {names.playerName ? (
        <span className={styles.FactionShort}>{names.shortName}</span>
      ) : null}
    </span>
  );
}

export default function AgendaTv() {
  const agendas = useAgendas();
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const factions = useFactions();
  const intl = useIntl();
  const leaders = useLeaders();
  const state = useGameState();

  // The faction shown in the vote window when it isn't the voter's turn
  // (tapped in the voting order), and the amount set per faction.
  const [pin, setPin] = useState<{ factionId: FactionId; step: string }>();
  const [amounts, setAmounts] = useState<Partial<Record<FactionId, number>>>(
    {},
  );
  const [allowed, setAllowed] = useState<FactionId[]>([]);

  const agendaNum = state.agendaNum ?? 1;
  const localAgenda = useLocalAgenda();
  const order = getVotingOrder(factions, state.speaker);

  const voting = !!state.votingStarted && !!localAgenda;
  const currentVoter = voting
    ? order.find(
        (faction) =>
          !getFactionVotes(currentTurn, faction.id) &&
          canFactionVote(faction, agendas, state, currentTurn, leaders),
      )?.id
    : undefined;

  // A pin only lasts for the step it was made in (reveal, riders, voting).
  const step = `${agendaNum}:${getActiveAgenda(currentTurn) ?? ""}:${!!state.votingStarted}`;
  const pinned = pin?.step === step ? pin.factionId : undefined;
  const setPinned = (factionId: Optional<FactionId>) =>
    setPin(factionId ? { factionId, step } : undefined);

  let editing: Optional<FactionId> = pinned;
  if (!editing) {
    if (voting) {
      editing = currentVoter;
    } else if (localAgenda) {
      editing = order[0]?.id;
    }
  }

  const editingAvailable = useAvailableVotes(editing);
  const editingVotes = editing
    ? getFactionVotes(currentTurn, editing)
    : undefined;
  const editingAmount =
    editing !== undefined
      ? (amounts[editing] ??
        (editingVotes && editingVotes.target !== "Abstain"
          ? editingVotes.votes
          : editingAvailable.influence))
      : 0;

  const phaseComplete = agendaNum > 2;

  const directiveLabel = (
    <FormattedMessage
      id="neonDirectiveNum"
      defaultMessage="Directive {num}/2"
      description="Window label: which of the two agendas this round is up."
      values={{ num: Math.min(agendaNum, 2) }}
    />
  );

  let voteLabel: ReactNode;
  let voteContent: ReactNode;
  if (phaseComplete) {
    voteLabel = (
      <FormattedMessage
        id="neonNextRound"
        defaultMessage="Next round"
        description="Window label: the steps to start the next round."
      />
    );
    voteContent = (
      <div className={styles.Complete}>
        <PhaseCompleteSteps />
      </div>
    );
  } else if (!localAgenda) {
    voteLabel = (
      <FormattedMessage
        id="neonSpeakerReveals"
        defaultMessage="Speaker · {name}"
        description="Window label: the speaker, who reveals the agenda."
        values={{
          name:
            factions[state.speaker]?.playerName ??
            factions[state.speaker]?.name ??
            "",
        }}
      />
    );
    voteContent = <RevealPanel />;
  } else if (!state.votingStarted) {
    voteLabel = (
      <FormattedMessage
        id="neonBeforeVoting"
        defaultMessage="Before voting · {name}"
        description="Window label: riders and other plays before voting starts, for one player."
        values={{
          name: editing
            ? (factions[editing]?.playerName ?? factions[editing]?.name ?? "")
            : "",
        }}
      />
    );
    voteContent = editing ? (
      <BeforeVotingPanel factionId={editing} agenda={localAgenda} />
    ) : null;
  } else if (editing) {
    voteLabel = (
      <FormattedMessage
        id="neonYourVote"
        defaultMessage="Your vote · {name}"
        description="Window label: the vote of the player whose turn it is to vote."
        values={{
          name: factions[editing]?.playerName ?? factions[editing]?.name ?? "",
        }}
      />
    );
    voteContent = (
      <VotePanel
        key={editing}
        factionId={editing}
        agenda={localAgenda}
        amount={editingAmount}
        setAmount={(amount) =>
          setAmounts((prev) => ({ ...prev, [editing as FactionId]: amount }))
        }
        allowed={allowed.includes(editing)}
        allow={() => setAllowed((prev) => [...prev, editing as FactionId])}
        onCast={() => setPinned(undefined)}
      />
    );
  } else {
    voteLabel = (
      <FormattedMessage
        id="neonResolve"
        defaultMessage="Resolve"
        description="Window label: resolving the agenda once every vote is in."
      />
    );
    voteContent = (
      <div className={`${styles.Resolve} ${styles.ResolveBig}`}>
        <div className={styles.Hint}>
          <FormattedMessage
            id="neonAllVotesCast"
            defaultMessage="All votes cast"
            description="Shown once every player has voted."
          />
        </div>
        <SpeakerTieBreak speaker={state.speaker} />
        <CastVotesSection bare showRemainingVotes />
      </div>
    );
  }
  const allCast = voting && !editing;

  const ghost =
    voting && editing && editing === currentVoter && !editingVotes
      ? editingAmount
      : 0;

  return (
    <div className={`${styles.Tv} ${phaseComplete ? styles.done : ""}`}>
      {phaseComplete ? null : (
        <VoteTally
          className={styles.TallyArea}
          showBeforeVoting
          ghostVotes={ghost}
          label={
            localAgenda ? (
              <FormattedMessage
                id="neonTallyOf"
                defaultMessage="Tally · {agenda}"
                description="Window label: the vote tally for an agenda."
                values={{ agenda: localAgenda.name }}
              />
            ) : (
              <FormattedMessage
                id="neonTally"
                defaultMessage="Tally"
                description="Window label: the vote tally."
              />
            )
          }
        />
      )}
      <Window kind="directive" label={directiveLabel}>
        <Directive allCast={allCast} />
      </Window>
      <Window kind="vote" label={voteLabel}>
        {voteContent}
      </Window>
      <Window
        kind="order"
        label={
          <FormattedMessage
            id="neonVotingOrder"
            defaultMessage="Voting order"
            description="Window label: the players in the order they vote."
          />
        }
      >
        <VotingOrder
          order={order.map((f) => f.id)}
          currentVoter={currentVoter}
          editing={editing}
          allowed={allowed}
          select={(factionId) =>
            setPinned(factionId === pinned ? undefined : factionId)
          }
        />
        <div className={styles.OrderFooter}>
          <div className={styles.Timers}>
            <AgendaTimer agendaNum={1} />
            <AgendaTimer agendaNum={2} />
          </div>
          {phaseComplete ? null : (
            <>
              <DictatePolicy />
              <LockedButtons
                unlocked={false}
                style={{ justifyContent: "center" }}
                buttons={[
                  {
                    text: intl.formatMessage({
                      id: "5WXn8l",
                      defaultMessage: "Start Next Round",
                      description:
                        "Text on a button that will start the next round.",
                    }),
                    onClick: () => dataUpdate(Events.AdvancePhaseEvent()),
                    primary: true,
                  },
                ]}
                viewOnly={viewOnly}
              />
            </>
          )}
        </div>
      </Window>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Directive: the agenda itself, and the steps that belong to it.

function Directive({ allCast }: { allCast: boolean }) {
  const agendas = useAgendas();
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const intl = useIntl();
  const objectives = useObjectives();
  const planets = usePlanets();
  const state = useGameState();
  const strategyCards = useStrategyCards();
  const viewOnly = useViewOnly();
  const localAgenda = useLocalAgenda();

  const agendaNum = state.agendaNum ?? 1;

  if (agendaNum > 2) {
    return (
      <>
        <div className={styles.AgendaName}>
          <FormattedMessage
            id="Gns4AS"
            description="Text showing that the current phase is complete"
            defaultMessage="{phase} Phase Complete"
            values={{ phase: phaseString("AGENDA", intl) }}
          />
        </div>
      </>
    );
  }

  if (!localAgenda) {
    let ancientBurialSites = getActionCardTargets(
      currentTurn,
      "Ancient Burial Sites",
    )[0];
    if (ancientBurialSites === "None") {
      ancientBurialSites = undefined;
    }
    return (
      <>
        <div className={`${styles.AgendaName} ${styles.waiting}`}>
          <FormattedMessage
            id="neonAwaitingAgenda"
            defaultMessage="Awaiting agenda"
            description="Shown in place of the agenda name before the speaker reveals one."
          />
        </div>
        {agendaNum === 1 || ancientBurialSites ? (
          <Conditional appSection="PLANETS">
            <ClientOnlyHoverMenu
              label={
                <FormattedMessage
                  id="4PYolM"
                  description="Text showing that something will occur at the start of a specific phase."
                  defaultMessage="Start of {phase} Phase"
                  values={{ phase: phaseString("AGENDA", intl) }}
                />
              }
            >
              <div className={styles.Menu}>
                <Selector
                  hoverMenuLabel={
                    <FormattedMessage
                      id="Action Cards.Ancient Burial Sites.Name"
                      description="Name of action card: Ancient Burial Sites"
                      defaultMessage="Ancient Burial Sites"
                    />
                  }
                  selectedLabel={
                    <FormattedMessage
                      id="AO8lj8"
                      description="Label for section explaining which player has had their cultural planets exhausted."
                      defaultMessage="Cultural Planets Exhausted"
                    />
                  }
                  options={Object.values(factions)}
                  toggleItem={(factionId, add) => {
                    dataUpdate(
                      add
                        ? Events.PlayActionCardEvent(
                            "Ancient Burial Sites",
                            factionId,
                          )
                        : Events.UnplayActionCardEvent(
                            "Ancient Burial Sites",
                            factionId,
                          ),
                    );
                  }}
                  selectedItem={ancientBurialSites}
                  viewOnly={viewOnly}
                />
                <MawOfWorlds />
              </div>
            </ClientOnlyHoverMenu>
          </Conditional>
        ) : null}
      </>
    );
  }

  // Description lines: "For: …" / "Against: …" get their outcome colour.
  const lines = (localAgenda.description ?? "").split("\n").filter(Boolean);
  const hues = ["var(--neon-cyan)", "var(--neon-pink)"];

  // Who is ahead, and what the runner-up needs.
  const breakdown = computeVoteBreakdown(
    currentTurn,
    objectKeys(factions).length,
    !!agendas["Representative Government"]?.passed,
  );
  const totals: Record<string, number> =
    localAgenda.elect === "For/Against" ? { For: 0, Against: 0 } : {};
  for (const { target, votes } of breakdown) {
    totals[target] = (totals[target] ?? 0) + votes;
  }
  const ranked = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const outcomeName = (target: string) =>
    translateOutcome(
      target,
      localAgenda.elect,
      planets,
      factions,
      objectives,
      agendas,
      strategyCards,
      intl,
    ) ?? target;
  let hint: ReactNode = null;
  const [first, second] = ranked;
  if (state.votingStarted && first && first[1] > 0) {
    if (second && second[1] === first[1]) {
      hint = (
        <FormattedMessage
          id="neonTiedAt"
          defaultMessage="Tied at {votes}"
          description="Hint under the agenda: the leading outcomes are tied."
          values={{ votes: first[1] }}
        />
      );
    } else if (second) {
      hint = (
        <FormattedMessage
          id="neonNeedsToLead"
          defaultMessage="{outcome} needs {votes} to lead"
          description="Hint under the agenda: how many votes the runner-up needs to take the lead."
          values={{
            outcome: outcomeName(second[0]),
            votes: first[1] - second[1] + 1,
          }}
        />
      );
    } else {
      hint = (
        <FormattedMessage
          id="neonLeadsWith"
          defaultMessage="{outcome} leads with {votes}"
          description="Hint under the agenda: the only outcome with votes."
          values={{ outcome: outcomeName(first[0]), votes: first[1] }}
        />
      );
    }
  }

  return (
    <>
      <div className={styles.AgendaHead}>
        <div className={styles.AgendaName}>{localAgenda.name}</div>
        {viewOnly ? null : (
          <button
            className={styles.Remove}
            title={intl.formatMessage({
              id: "neonHideAgenda",
              defaultMessage: "Put the agenda back",
              description: "Tooltip on the button that un-reveals the agenda.",
            })}
            onClick={() =>
              dataUpdate(
                Events.HideAgendaEvent(
                  (getActiveAgenda(currentTurn) ?? localAgenda.id) as AgendaId,
                ),
              )
            }
          >
            &#x2715;
          </button>
        )}
      </div>
      {localAgenda.elect !== "For/Against" ? (
        <div className={styles.Elect}>
          <FormattedMessage
            id="EAsvAe"
            defaultMessage="Elect {outcomeType}"
            description="Text explaining what players should be voting for."
            values={{ outcomeType: outcomeString(localAgenda.elect, intl) }}
          />
        </div>
      ) : null}
      <div className={styles.Description}>
        {lines.map((line, index) => {
          const match = line.match(/^([^:]{1,24}):\s*(.*)$/);
          if (!match) {
            return (
              <div key={index}>
                <FormattedDescription description={line} />
              </div>
            );
          }
          return (
            <div key={index}>
              <b
                className={styles.OutcomeWord}
                style={{ color: hues[index] ?? "var(--neon-violet)" }}
              >
                {match[1]}
              </b>{" "}
              <FormattedDescription description={match[2]} />
            </div>
          );
        })}
      </div>
      <CovertLegislation.RevealOutcomes />
      {hint ? <div className={styles.Hint}>{hint}</div> : null}
      {state.votingStarted ? (
        allCast ? null : (
          <div className={`${styles.Resolve} ${styles.Pinned}`}>
            <SpeakerTieBreak speaker={state.speaker} />
            <CastVotesSection bare showRemainingVotes />
          </div>
        )
      ) : (
        <div className={styles.Menus}>
          <WhenAnAgendaIsRevealed speaker={state.speaker} />
          <AfterAnAgendaIsRevealed />
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Vote window states.

function RevealPanel() {
  const state = useGameState();
  return (
    <div className={styles.Reveal}>
      <div className={styles.VoterHead}>
        <FactionIcon factionId={state.speaker} size={30} />
        <Name factionId={state.speaker} size="lg" />
        <span className={styles.Push}>
          <SpeakerToken height={26} />
        </span>
      </div>
      <div className={styles.RevealButton}>
        <PhonePickerProvider>
          <AgendaSelect
            fontSize="1.6rem"
            triggerClassName={styles.RevealTrigger}
          />
        </PhonePickerProvider>
      </div>
    </div>
  );
}

function BeforeVotingPanel({
  factionId,
  agenda,
}: {
  factionId: FactionId;
  agenda: Agenda;
}) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  return (
    <div className={styles.Before}>
      <div className={styles.RiderGrid}>
        <VoteBlock factionId={factionId} agenda={agenda} />
      </div>
      <button
        className={styles.StartVoting}
        onClick={() => dataUpdate(Events.StartVotingEvent())}
        disabled={viewOnly}
      >
        <FormattedMessage
          id="gQ0twG"
          description="Text on a button that will start the voting part of Agenda Phase."
          defaultMessage="Start Voting"
        />
      </button>
    </div>
  );
}

function VotePanel({
  factionId,
  agenda,
  amount,
  setAmount,
  allowed,
  allow,
  onCast,
}: {
  factionId: FactionId;
  agenda: Agenda;
  amount: number;
  setAmount: (amount: number) => void;
  allowed: boolean;
  allow: () => void;
  onCast: () => void;
}) {
  const agendas = useAgendas();
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const intl = useIntl();
  const leaders = useLeaders();
  const objectives = useObjectives();
  const options = useOptions();
  const planets = usePlanets();
  const state = useGameState();
  const strategyCards = useStrategyCards();
  const viewOnly = useViewOnly();
  const { influence, extraVotes } = useAvailableVotes(factionId);

  const faction = factions[factionId];
  if (!faction) {
    return null;
  }

  const factionVotes = getFactionVotes(currentTurn, factionId);
  const hasVotableTarget =
    !!factionVotes?.target && factionVotes.target !== "Abstain";

  function cast(target: Optional<string>, votes: number, extra: number) {
    if (target === "Abstain") {
      dataUpdate(Events.CastVotesEvent(factionId, 0, 0, "Abstain"));
    } else {
      dataUpdate(Events.CastVotesEvent(factionId, votes, extra, target));
    }
  }

  function changeAmount(next: number) {
    const value = Math.max(0, Math.min(99, next));
    setAmount(value);
    // Already cast: the amount follows straight away.
    if (hasVotableTarget && factionVotes) {
      cast(factionVotes.target, value, factionVotes.extraVotes ?? 0);
    }
  }

  const header = (
    <div className={styles.VoterHead}>
      <FactionIcon factionId={factionId} size={30} />
      <Name factionId={factionId} size="lg" />
      <span className={styles.Push}>
        <Conditional
          appSection="PLANETS"
          fallback={
            <NumberInput
              value={influence}
              maxValue={99}
              softMax={99}
              minValue={0}
              onChange={(votes) =>
                dataUpdate(
                  Events.ManualVoteUpdateEvent(factionId, votes - influence),
                )
              }
              viewOnly={viewOnly}
            />
          }
        >
          <span className={styles.Available}>
            <span className={styles.Hex}>
              <InfluenceSVG influence={influence} />
            </span>
            {extraVotes ? <span>+{extraVotes}</span> : null}
          </span>
        </Conditional>
      </span>
    </div>
  );

  if (
    !canFactionVote(faction, agendas, state, currentTurn, leaders) &&
    !allowed
  ) {
    return (
      <div className={styles.VotePanel}>
        {header}
        <div className={styles.CannotVote}>
          <FormattedMessage
            id="c4LYqr"
            description="Text informing a player that they cannot vote."
            defaultMessage="Cannot Vote"
          />
          <button onClick={allow} disabled={viewOnly}>
            <FormattedMessage
              id="33YjUQ"
              description="Text on a button that will allow a faction to vote."
              defaultMessage="Allow Voting"
            />
          </button>
        </div>
      </div>
    );
  }

  const targets = getTargets(
    agenda,
    factions,
    strategyCards,
    planets,
    agendas,
    objectives,
    options,
    intl,
  );
  const hues = ["var(--neon-cyan)", "var(--neon-pink)"];
  const forAgainst = agenda.elect === "For/Against";
  const manyTargets = targets.length > 9;

  return (
    <div className={styles.VotePanel}>
      {header}
      <div className={styles.Stepper}>
        <button
          className={styles.Step}
          onClick={() => changeAmount(amount - 1)}
          disabled={viewOnly || amount <= 0}
          aria-label="-"
        >
          &minus;
        </button>
        <span className={styles.Amount}>{amount}</span>
        <button
          className={styles.Step}
          onClick={() => changeAmount(amount + 1)}
          disabled={viewOnly || amount >= 99}
          aria-label="+"
        >
          +
        </button>
      </div>
      {manyTargets ? (
        <div className={styles.Outcomes}>
          <Selector
            hoverMenuLabel={
              <FormattedMessage
                id="cHsAYk"
                description="Text on hover menu for selecting voting outcome."
                defaultMessage="Select Outcome"
              />
            }
            options={targets}
            selectedItem={factionVotes?.target}
            toggleItem={(itemId, add) => {
              cast(add ? itemId : undefined, add ? amount : 0, 0);
              if (add) {
                onCast();
              }
            }}
            viewOnly={viewOnly}
          />
        </div>
      ) : (
        <div className={`${styles.Outcomes} ${forAgainst ? styles.big : ""}`}>
          {targets.map((target, index) => {
            const abstain = target.id === "Abstain";
            const selected = factionVotes?.target === target.id;
            const color = abstain
              ? "var(--muted-text)"
              : forAgainst
                ? hues[index]
                : agenda.elect === "Player"
                  ? convertToFactionColor(
                      factions[target.id as FactionId]?.color,
                    )
                  : "var(--neon-violet)";
            return (
              <button
                key={target.id}
                className={`${styles.Outcome} ${abstain ? styles.abstain : ""} ${
                  selected ? styles.selected : ""
                }`}
                style={{ "--oc": color } as CSSProperties}
                disabled={viewOnly}
                onClick={() => {
                  if (selected) {
                    cast(undefined, 0, 0);
                    return;
                  }
                  cast(target.id, amount, factionVotes?.extraVotes ?? 0);
                  onCast();
                }}
              >
                <span className={styles.OutcomeName}>{target.name}</span>
                {abstain ? null : (
                  <span className={styles.OutcomeVotes}>{amount}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
      <ExtraVotes
        factionId={factionId}
        factionVotes={factionVotes}
        cast={cast}
      />
    </div>
  );
}

// Vote modifiers: Zeal, Blood Pact, Predictive Intelligence, Council
// Preserve, Distinguished Councilor and any other extra votes.
function ExtraVotes({
  factionId,
  factionVotes,
  cast,
}: {
  factionId: FactionId;
  factionVotes: Optional<{
    votes: number;
    extraVotes?: number;
    target?: string;
  }>;
  cast: (target: Optional<string>, votes: number, extra: number) => void;
}) {
  const agendas = useAgendas();
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const planets = usePlanets();
  const techs = useTechs();
  const viewOnly = useViewOnly();

  const faction = factions[factionId];
  if (!faction) {
    return null;
  }
  const representativeGovernmentPassed =
    !!agendas["Representative Government"]?.passed;
  const hasVotableTarget =
    !!factionVotes?.target && factionVotes.target !== "Abstain";

  let castExtraVotes = factionVotes?.extraVotes ?? 0;
  const usingPredictive = getActionCardTargets(
    currentTurn,
    "Predictive Intelligence",
  ) as FactionId[];
  const currentCouncilor = getActionCardTargets(
    currentTurn,
    "Distinguished Councilor",
  )[0] as Optional<FactionId>;
  const councilPreservePlayer = getActionCardTargets(
    currentTurn,
    "Council Preserve",
  )[0] as Optional<FactionId>;
  const bloodPactUser = getPromissoryTargets(
    currentTurn,
    "Blood Pact",
  )[0] as Optional<FactionId>;
  if (factionId === bloodPactUser) {
    castExtraVotes += 4;
  }
  if (factionId === currentCouncilor) {
    castExtraVotes += 5;
  }
  if (factionId === councilPreservePlayer) {
    castExtraVotes += 5;
  }
  if (usingPredictive.includes(factionId)) {
    castExtraVotes += 3;
  }
  if (
    factionId === "Argent Flight" &&
    factionVotes &&
    factionVotes.votes > 0 &&
    !representativeGovernmentPassed
  ) {
    castExtraVotes += Object.keys(factions).length;
  }

  return (
    <div className={styles.Extras}>
      <ClientOnlyHoverMenu
        buttonStyle={{ fontSize: "0.7rem" }}
        label={
          <FormattedMessage
            id="neonExtraVotes"
            defaultMessage="Extra votes {count}"
            description="Hover menu for vote modifiers; shows the extra votes in play."
            values={{ count: castExtraVotes ? `+${castExtraVotes}` : "–" }}
          />
        }
      >
        <div className={styles.Menu}>
          {factionId === "Argent Flight" && !representativeGovernmentPassed
            ? `+${
                factionVotes && factionVotes.votes > 0
                  ? Object.keys(factions).length
                  : 0
              } votes from Zeal`
            : null}
          {canUseBloodPact(currentTurn, factionId) ? (
            <Toggle
              selected={bloodPactUser === factionId}
              toggleFn={() =>
                dataUpdate(
                  bloodPactUser === factionId
                    ? Events.UnplayPromissoryNoteEvent("Blood Pact", factionId)
                    : Events.PlayPromissoryNoteEvent("Blood Pact", factionId),
                )
              }
              disabled={viewOnly}
            >
              <FormattedMessage
                id="Empyrean.Promissories.Blood Pact.Title"
                description="Title of Faction Promissory: Blood Pact"
                defaultMessage="Blood Pact"
              />
            </Toggle>
          ) : null}
          {hasTech(faction, techs["Predictive Intelligence"]) ? (
            <button
              className={usingPredictive.includes(factionId) ? "selected" : ""}
              onClick={() =>
                dataUpdate(
                  usingPredictive.includes(factionId)
                    ? Events.UnplayActionCardEvent(
                        "Predictive Intelligence",
                        factionId,
                      )
                    : Events.PlayActionCardEvent(
                        "Predictive Intelligence",
                        factionId,
                      ),
                )
              }
              disabled={viewOnly}
            >
              <FormattedMessage
                id="Techs.Predictive Intelligence.Title"
                description="Title of Tech: Predictive Intelligence"
                defaultMessage="Predictive Intelligence"
              />
            </button>
          ) : null}
          {hasCouncilPreserve(factionId, planets) ? (
            <Toggle
              selected={councilPreservePlayer === factionId}
              toggleFn={() =>
                dataUpdate(
                  councilPreservePlayer === factionId
                    ? Events.UnplayActionCardEvent(
                        "Council Preserve",
                        factionId,
                      )
                    : Events.PlayActionCardEvent("Council Preserve", factionId),
                )
              }
              disabled={viewOnly}
            >
              <FormattedMessage
                id="Attachments.Council Preserve.Title"
                description="Title for Attachment: Council Preserve"
                defaultMessage="Council Preserve"
              />
            </Toggle>
          ) : null}
          <Toggle
            disabled={
              viewOnly || (!!currentCouncilor && currentCouncilor !== factionId)
            }
            selected={currentCouncilor === factionId}
            toggleFn={() =>
              dataUpdate(
                currentCouncilor === factionId
                  ? Events.UnplayActionCardEvent(
                      "Distinguished Councilor",
                      factionId,
                    )
                  : Events.PlayActionCardEvent(
                      "Distinguished Councilor",
                      factionId,
                    ),
              )
            }
          >
            <FormattedMessage
              id="Action Cards.Distinguished Councilor.Name"
              description="Name of action card: Distinguished Councilor"
              defaultMessage="Distinguished Councilor"
            />
          </Toggle>
          {hasVotableTarget && factionVotes ? (
            <div className="flexRow">
              <FormattedMessage
                id="sgqLYB"
                defaultMessage="Other"
                description="Text on a button used to select a non-listed value"
              />
              <NumberInput
                value={factionVotes.extraVotes ?? 0}
                maxValue={99}
                minValue={0}
                onChange={(votes) =>
                  cast(factionVotes.target, factionVotes.votes, votes)
                }
                viewOnly={viewOnly}
              />
            </div>
          ) : null}
        </div>
      </ClientOnlyHoverMenu>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Voting order: who votes when, how much they hold and what they did. Tap a
// row to show that player in the vote window.

function VotingOrder({
  order,
  currentVoter,
  editing,
  allowed,
  select,
}: {
  order: FactionId[];
  currentVoter: Optional<FactionId>;
  editing: Optional<FactionId>;
  allowed: FactionId[];
  select: (factionId: FactionId) => void;
}) {
  const options = useOptions();
  return (
    <div className={styles.Order}>
      {order.map((factionId, index) => (
        <OrderRow
          key={factionId}
          index={index}
          factionId={factionId}
          current={factionId === currentVoter}
          editing={factionId === editing}
          allowed={allowed.includes(factionId)}
          select={select}
          options={options}
        />
      ))}
    </div>
  );
}

function OrderRow({
  index,
  factionId,
  current,
  editing,
  allowed,
  select,
  options,
}: {
  index: number;
  factionId: FactionId;
  current: boolean;
  editing: boolean;
  allowed: boolean;
  select: (factionId: FactionId) => void;
  options: Options;
}) {
  const agendas = useAgendas();
  const currentTurn = useCurrentTurn();
  const factions = useFactions();
  const intl = useIntl();
  const leaders = useLeaders();
  const objectives = useObjectives();
  const planets = usePlanets();
  const state = useGameState();
  const strategyCards = useStrategyCards();
  const localAgenda = useLocalAgenda();
  const { influence, extraVotes } = useAvailableVotes(factionId);

  const faction = factions[factionId];
  if (!faction) {
    return null;
  }

  let status: ReactNode = "—";
  let statusColor = "var(--dimmed-text, var(--muted-text))";
  if (localAgenda && !state.votingStarted) {
    const rider = getPlayedRiders(currentTurn).find(
      (r) => r.faction === factionId,
    );
    if (rider) {
      status = riderString(rider.rider, intl);
      statusColor = "var(--neon-violet)";
    }
  } else if (localAgenda && state.votingStarted) {
    const votes = getFactionVotes(currentTurn, factionId);
    if (votes?.target === "Abstain") {
      status = (
        <FormattedMessage
          id="neonAbstained"
          defaultMessage="Abstain"
          description="Voting order status: the player abstained."
        />
      );
    } else if (votes?.target) {
      const total = computeVoteBreakdown(
        currentTurn,
        objectKeys(factions).length,
        !!agendas["Representative Government"]?.passed,
      )
        .filter((b) => b.faction === factionId)
        .reduce((sum, b) => sum + b.votes, 0);
      status = `${
        translateOutcome(
          votes.target,
          localAgenda.elect,
          planets,
          factions,
          objectives,
          agendas,
          strategyCards,
          intl,
        ) ?? votes.target
      } ${total}`;
      statusColor =
        localAgenda.elect === "For/Against" && votes.target === "Against"
          ? "var(--neon-pink)"
          : "var(--neon-cyan)";
    } else if (
      !allowed &&
      !canFactionVote(faction, agendas, state, currentTurn, leaders)
    ) {
      status = (
        <FormattedMessage
          id="c4LYqr"
          description="Text informing a player that they cannot vote."
          defaultMessage="Cannot Vote"
        />
      );
    } else if (current) {
      status = (
        <FormattedMessage
          id="neonVoting"
          defaultMessage="Voting"
          description="Voting order status: this player is voting now."
        />
      );
      statusColor = "var(--neon-pink)";
    } else {
      status = (
        <FormattedMessage
          id="neonWaiting"
          defaultMessage="Waiting"
          description="Voting order status: this player has not voted yet."
        />
      );
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={`${styles.Row} ${current ? styles.current : ""} ${
        editing ? styles.editing : ""
      }`}
      onClick={() => select(factionId)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          select(factionId);
        }
      }}
    >
      <span className={styles.Index}>{String(index + 1).padStart(2, "0")}</span>
      {/* The emblem opens the faction panel (no "i" key on player lists). */}
      <span className={styles.Emblem} onClick={(e) => e.stopPropagation()}>
        <FactionIcon factionId={factionId} size={21} />
        <span className={styles.Info}>
          <FactionPanel factionId={factionId} options={options} />
        </span>
      </span>
      <Name factionId={factionId} />
      {factionId === state.speaker ? <SpeakerToken height={18} /> : null}
      <span className={styles.Vp}>
        <FactionComponents.VPs factionId={factionId} />
        <small>VP</small>
      </span>
      <span className={styles.Votes}>
        {influence}
        {extraVotes ? <small>+{extraVotes}</small> : null}
      </span>
      <span className={styles.Status} style={{ color: statusColor }}>
        {status}
      </span>
    </div>
  );
}
