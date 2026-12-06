import { ReactNode, useEffect, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import Card from "../../../../../../../src/components/Card/Card";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import {
  canFactionPredict,
  RIDERS,
} from "../../../../../../../src/components/VoteBlock/VoteBlock";
import {
  useCurrentTurn,
  useOptions,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useFactions } from "../../../../../../../src/context/factionDataHooks";
import {
  useGameState,
  usePhase,
} from "../../../../../../../src/context/stateDataHooks";
import UndoSVG from "../../../../../../../src/icons/ui/Undo";
import {
  getActionCardTargets,
  getPlayedRiders,
  getPromissoryTargets,
} from "../../../../../../../src/util/actionLog";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { riderString } from "../../../../../../../src/util/strings";
import { OutcomeOptions, PlayerOption, Target, useUndoLabel } from "./VoteCard";
import CheckSVG from "../../../../../../../src/icons/ui/Check";
import styles from "./Vote.module.scss";

function PlayedRow({
  children,
  onUndo,
  disabled,
}: {
  children: ReactNode;
  onUndo: () => void;
  disabled: boolean;
}) {
  const undoLabel = useUndoLabel();
  return (
    <div className={styles.Cast}>
      <span className={styles.CastText}>{children}</span>
      <button
        className={styles.Undo}
        disabled={disabled}
        aria-label={undoLabel}
        title={undoLabel}
        onClick={onUndo}
      >
        <UndoSVG />
      </button>
    </div>
  );
}

// This player's own riders and agenda-phase action cards: Whens before the
// vote, Afters before or around it. Same events as the main screen.
export default function WhensAfters({
  factionId,
  agenda,
  targets,
}: {
  factionId: FactionId;
  agenda: Agenda;
  targets: Target[];
}) {
  const intl = useIntl();
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const currentTurn = useCurrentTurn();
  const factions = useFactions();
  const options = useOptions();
  const phase = usePhase();
  const state = useGameState();
  const [assassinating, setAssassinating] = useState(false);
  const [choosingRider, setChoosingRider] = useState(false);
  // Veto hides the agenda, so it takes a second tap.
  const [vetoArmed, setVetoArmed] = useState(false);
  useEffect(() => {
    if (!vetoArmed) {
      return;
    }
    const timer = setTimeout(() => setVetoArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [vetoArmed]);

  const started = !!state.votingStarted;
  const disabled = viewOnly || started;

  const playedRiders = getPlayedRiders(currentTurn);
  const myRiders = playedRiders.filter((r) => r.faction === factionId);
  const pending = myRiders.find((r) => !r.outcome);
  const doneRiders = myRiders.filter((r) => !!r.outcome);

  const secrets = getPromissoryTargets(currentTurn, "Political Secret");
  const secretPlayed = secrets.includes(factionId);
  const xxcha = factions["Xxcha Kingdom"];
  const canSecret = !!xxcha && factionId !== "Xxcha Kingdom";
  const hackPlayed =
    getActionCardTargets(currentTurn, "Hack Election").length > 0;
  const assassinated = getActionCardTargets(
    currentTurn,
    "Assassinate Representative",
  )[0];
  const assassinatedTarget =
    assassinated && assassinated !== "None"
      ? (assassinated as FactionId)
      : undefined;

  const availableRiders = RIDERS.filter((rider) => {
    if (rider === "Keleres Rider") {
      if (factionId === "Council Keleres" || !factions["Council Keleres"]) {
        return false;
      }
    }
    if (rider === "Galactic Threat") {
      if (phase !== "AGENDA") {
        return false;
      }
      if (factionId !== "Nekro Virus" || secrets.includes("Nekro Virus")) {
        return false;
      }
    }
    if (rider === "Sanction" && !options.expansions.includes("CODEX ONE")) {
      return false;
    }
    return !playedRiders.some((played) => played.rider === rider);
  });
  const mayPredict = canFactionPredict(factionId, currentTurn);

  const outcomeTargets = targets.filter((t) => t.id !== "Abstain");

  function outcomeLabel(outcome: string) {
    if (agenda.elect === "Player" && factions[outcome as FactionId]) {
      return (
        <FactionLabel
          factionId={outcome as FactionId}
          iconSize={20}
          colored={false}
        />
      );
    }
    return (
      <strong>
        {outcomeTargets.find((t) => t.id === outcome)?.name ?? outcome}
      </strong>
    );
  }

  const showPlays = !started;
  const canRider = showPlays && mayPredict && !pending;
  const hasRows =
    doneRiders.length > 0 ||
    !!pending ||
    secretPlayed ||
    hackPlayed ||
    !!assassinatedTarget;
  if (!hasRows && !showPlays) {
    return null;
  }

  const chip = (
    label: ReactNode,
    onClick: () => void,
    on = false,
    after: ReactNode = null,
  ) => (
    <button
      className={`${styles.Chip} ${on ? styles.picked : ""}`}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
    >
      {label}
      {after}
    </button>
  );

  const riderName = (rider: string) => (
    <FormattedMessage
      id="yOqXY2"
      description="Shows which rider the viewing player played, before the outcome it was played on."
      defaultMessage="Rider: {rider}"
      values={{ rider: <strong>{riderString(rider, intl)}</strong> }}
    />
  );

  return (
    <Card
      label={
        <FormattedMessage
          id="R3+xwd"
          description="Title of the card for playing riders and action cards around an agenda vote."
          defaultMessage="Riders and cards"
        />
      }
      style={{ width: "100%" }}
    >
      <div className={styles.Vote} data-plays="card">
        {doneRiders.map((r) => (
          <PlayedRow
            key={r.rider}
            disabled={disabled}
            onUndo={() => dataUpdate(Events.UnplayRiderEvent(r.rider))}
          >
            {riderName(r.rider)}{" "}
            <span className={styles.NoWrap}>
              &rarr; {outcomeLabel(r.outcome as string)}
            </span>
          </PlayedRow>
        ))}
        {pending ? (
          <>
            <PlayedRow
              disabled={disabled}
              onUndo={() => dataUpdate(Events.UnplayRiderEvent(pending.rider))}
            >
              {riderName(pending.rider)}
            </PlayedRow>
            {!started && outcomeTargets.length > 0 ? (
              <OutcomeOptions
                agenda={agenda}
                options={outcomeTargets}
                selected={undefined}
                tally={{}}
                disabled={disabled}
                onPick={(id) =>
                  dataUpdate(
                    Events.PlayRiderEvent(pending.rider, factionId, id),
                  )
                }
              />
            ) : null}
          </>
        ) : null}
        {secretPlayed ? (
          <PlayedRow
            disabled={disabled}
            onUndo={() =>
              dataUpdate(
                Events.UnplayPromissoryNoteEvent("Political Secret", factionId),
              )
            }
          >
            <strong>
              <FormattedMessage
                id="Promissories.Political Secret.Title"
                description="Title of Promissory: Political Secret"
                defaultMessage="Political Secret"
              />
            </strong>
          </PlayedRow>
        ) : null}
        {hackPlayed ? (
          <PlayedRow
            disabled={disabled}
            onUndo={() =>
              dataUpdate(Events.UnplayActionCardEvent("Hack Election", "None"))
            }
          >
            <strong>
              <FormattedMessage
                id="Action Cards.Hack Election.Name"
                description="Name of action card: Hack Election"
                defaultMessage="Hack Election"
              />
            </strong>
          </PlayedRow>
        ) : null}
        {assassinatedTarget ? (
          <PlayedRow
            disabled={disabled}
            onUndo={() =>
              dataUpdate(
                Events.UnplayActionCardEvent(
                  "Assassinate Representative",
                  assassinatedTarget,
                ),
              )
            }
          >
            <FormattedMessage
              id="Action Cards.Assassinate Representative.Name"
              description="Name of action card: Assassinate Representative"
              defaultMessage="Assassinate Representative"
            />{" "}
            <span className={styles.NoWrap}>
              &rarr;{" "}
              <FactionLabel
                factionId={assassinatedTarget}
                iconSize={20}
                colored={false}
              />
            </span>
          </PlayedRow>
        ) : null}
        {showPlays ? (
          <>
            <div className={styles.Timing}>
              <span className={styles.TimingLabel}>
                <FormattedMessage
                  id="px7N99"
                  description="Label for the agenda-phase cards played when an agenda is revealed."
                  defaultMessage="When"
                />
              </span>
              <div className={styles.Extras}>
                {chip(
                  xxcha ? (
                    <FormattedMessage
                      id="KzTGw5"
                      description="Text on a button for replacing the current agenda."
                      defaultMessage="Veto or Quash or Political Favor"
                    />
                  ) : (
                    <FormattedMessage
                      id="Action Cards.Veto.Name"
                      description="Name of action card: Veto"
                      defaultMessage="Veto"
                    />
                  ),
                  () => {
                    if (!vetoArmed) {
                      setVetoArmed(true);
                      return;
                    }
                    setVetoArmed(false);
                    dataUpdate(Events.HideAgendaEvent(agenda.id, true));
                  },
                  vetoArmed,
                  vetoArmed ? (
                    <span className={styles.ChipCheck}>
                      <CheckSVG />
                    </span>
                  ) : null,
                )}
                {canSecret && mayPredict && !secretPlayed
                  ? chip(
                      <FormattedMessage
                        id="Promissories.Political Secret.Title"
                        description="Title of Promissory: Political Secret"
                        defaultMessage="Political Secret"
                      />,
                      () =>
                        dataUpdate(
                          Events.PlayPromissoryNoteEvent(
                            "Political Secret",
                            factionId,
                          ),
                        ),
                    )
                  : null}
              </div>
            </div>
            <div className={styles.Timing}>
              <span className={styles.TimingLabel}>
                <FormattedMessage
                  id="9u538d"
                  description="Label for the agenda-phase cards played after an agenda is revealed."
                  defaultMessage="After"
                />
              </span>
              <div className={styles.Extras}>
                {canRider
                  ? chip(
                      <FormattedMessage
                        id="jGX605"
                        description="Text on hover menu for selecting a rider to play."
                        defaultMessage="Play Rider"
                      />,
                      () => {
                        setChoosingRider(!choosingRider);
                        setAssassinating(false);
                      },
                      choosingRider,
                    )
                  : null}
                {!hackPlayed
                  ? chip(
                      <FormattedMessage
                        id="Action Cards.Hack Election.Name"
                        description="Name of action card: Hack Election"
                        defaultMessage="Hack Election"
                      />,
                      () =>
                        dataUpdate(
                          Events.PlayActionCardEvent("Hack Election", "None"),
                        ),
                    )
                  : null}
                {!assassinatedTarget
                  ? chip(
                      <FormattedMessage
                        id="Action Cards.Assassinate Representative.Name"
                        description="Name of action card: Assassinate Representative"
                        defaultMessage="Assassinate Representative"
                      />,
                      () => {
                        setAssassinating(!assassinating);
                        setChoosingRider(false);
                      },
                      assassinating,
                    )
                  : null}
              </div>
            </div>
          </>
        ) : null}
        {showPlays && canRider && choosingRider ? (
          <div className={styles.Extras}>
            {availableRiders.map((rider) => (
              <button
                key={rider}
                className={styles.Chip}
                disabled={disabled}
                onClick={() => {
                  setChoosingRider(false);
                  dataUpdate(
                    Events.PlayRiderEvent(rider, factionId, undefined),
                  );
                }}
              >
                {riderString(rider, intl)}
              </button>
            ))}
          </div>
        ) : null}
        {showPlays && assassinating && !assassinatedTarget ? (
          <div className={`${styles.Options} ${styles.Grid}`}>
            {Object.keys(factions).map((id) => (
              <PlayerOption
                key={id}
                factionId={id as FactionId}
                selected={false}
                tally={0}
                disabled={disabled}
                onPick={() => {
                  setAssassinating(false);
                  dataUpdate(
                    Events.PlayActionCardEvent(
                      "Assassinate Representative",
                      id as FactionId,
                    ),
                  );
                }}
              />
            ))}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
