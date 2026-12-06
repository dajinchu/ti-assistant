import { CSSProperties, ReactNode, use, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import Card from "../../../../../../../src/components/Card/Card";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import { ModalContent } from "../../../../../../../src/components/Modal/Modal";
import {
  canUseBloodPact,
  hasCouncilPreserve,
} from "../../../../../../../src/components/VoteBlock/VoteBlock";
import { ModalContext } from "../../../../../../../src/context/contexts";
import {
  useCurrentTurn,
  useLeaders,
  usePlanets,
  useTechs,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useFactionColors,
  useFactions,
} from "../../../../../../../src/context/factionDataHooks";
import TradeGoodSVG from "../../../../../../../src/icons/ui/TradeGood";
import UndoSVG from "../../../../../../../src/icons/ui/Undo";
import {
  getActionCardTargets,
  getPromissoryTargets,
} from "../../../../../../../src/util/actionLog";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { hasTech } from "../../../../../../../src/util/api/techs";
import { outcomeString } from "../../../../../../../src/util/strings";
import { Optional } from "../../../../../../../src/util/types/types";
import { InfluenceNeeded, InfluenceReadout } from "./InfluenceCard";
import styles from "./Vote.module.scss";

export interface Target {
  id: string;
  name: string;
}

export function useUndoLabel() {
  return useIntl().formatMessage({
    id: "SHCcel",
    description: "Label on a button that takes back a choice.",
    defaultMessage: "Undo",
  });
}

// The agenda being voted on: name and a few lines of text. Tap for all of it.
export function AgendaCard({
  agenda,
  label,
  onRemove,
}: {
  agenda: Agenda;
  label: ReactNode;
  onRemove?: () => void;
}) {
  const intl = useIntl();
  const viewOnly = useViewOnly();
  const { openModal } = use(ModalContext);
  const undoLabel = useUndoLabel();
  return (
    <Card label={label} style={{ width: "100%" }}>
      <div className={styles.AgendaBox}>
        <button
          className={styles.Agenda}
          onClick={() =>
            openModal(
              <ModalContent title={agenda.name}>
                <div className={styles.Full}>
                  {agenda.elect !== "For/Against" ? (
                    <div className={styles.Elect}>
                      <FormattedMessage
                        id="EAsvAe"
                        defaultMessage="Elect {outcomeType}"
                        description="Text explaining what players should be voting for."
                        values={{
                          outcomeType: outcomeString(agenda.elect, intl),
                        }}
                      />
                    </div>
                  ) : null}
                  <FormattedDescription description={agenda.description} />
                </div>
              </ModalContent>,
            )
          }
        >
          <span className={styles.AgendaName}>{agenda.name}</span>
          <span className={styles.AgendaText}>
            <FormattedDescription description={agenda.description} />
          </span>
        </button>
        {onRemove ? (
          <button
            className={styles.Undo}
            disabled={viewOnly}
            aria-label={undoLabel}
            title={undoLabel}
            onClick={onRemove}
          >
            <UndoSVG />
          </button>
        ) : null}
      </div>
    </Card>
  );
}

function Option({
  selected,
  tally,
  disabled,
  onPick,
  children,
  className = "",
  color,
}: {
  selected: boolean;
  tally: number;
  disabled?: boolean;
  onPick: () => void;
  children: ReactNode;
  className?: string;
  color?: string;
}) {
  return (
    <button
      className={`${styles.Option} ${selected ? styles.picked : ""} ${className}`}
      style={color ? ({ "--fc": color } as CSSProperties) : undefined}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onPick}
    >
      <span className={styles.OptionBody}>{children}</span>
      {tally > 0 ? <span className={styles.Tally}>{tally}</span> : null}
      {selected ? <span aria-hidden>&#x2713;</span> : null}
    </button>
  );
}

export function PlayerOption({
  factionId,
  ...rest
}: {
  factionId: FactionId;
  selected: boolean;
  tally: number;
  disabled?: boolean;
  onPick: () => void;
}) {
  const colors = useFactionColors(factionId);
  return (
    <Option {...rest} className={styles.Player} color={colors.color}>
      <FactionLabel
        factionId={factionId}
        layout="stacked"
        iconSize={28}
        colored={false}
      />
    </Option>
  );
}

// The big tappable outcomes: For/Against tiles, a faction grid when electing a
// player, rows otherwise.
export function OutcomeOptions({
  agenda,
  options,
  selected,
  tally,
  disabled,
  onPick,
}: {
  agenda: Agenda;
  options: Target[];
  selected: Optional<string>;
  tally: Record<string, number>;
  disabled?: boolean;
  onPick: (id: string) => void;
}) {
  const layout =
    agenda.elect === "For/Against"
      ? styles.Two
      : agenda.elect === "Player"
        ? styles.Grid
        : styles.List;
  return (
    <div className={`${styles.Options} ${layout}`}>
      {options.map((t) =>
        agenda.elect === "Player" ? (
          <PlayerOption
            key={t.id}
            factionId={t.id as FactionId}
            selected={selected === t.id}
            tally={tally[t.id] ?? 0}
            disabled={disabled}
            onPick={() => onPick(t.id)}
          />
        ) : (
          <Option
            key={t.id}
            selected={selected === t.id}
            tally={tally[t.id] ?? 0}
            disabled={disabled}
            onPick={() => onPick(t.id)}
            className={agenda.elect === "For/Against" ? styles.Big : ""}
          >
            {t.name}
          </Option>
        ),
      )}
    </div>
  );
}

function ExtraVotes({
  factionId,
  votes,
  target,
  extra,
}: {
  factionId: FactionId;
  votes: number;
  target: string;
  extra: number;
}) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const currentTurn = useCurrentTurn();
  const factions = useFactions();
  const techs = useTechs();
  const planets = usePlanets();
  const faction = factions[factionId];
  const predictive = getActionCardTargets(
    currentTurn,
    "Predictive Intelligence",
  ) as FactionId[];
  const councilor = getActionCardTargets(
    currentTurn,
    "Distinguished Councilor",
  )[0] as Optional<FactionId>;
  const preserve = getActionCardTargets(
    currentTurn,
    "Council Preserve",
  )[0] as Optional<FactionId>;
  const bloodPact = getPromissoryTargets(
    currentTurn,
    "Blood Pact",
  )[0] as Optional<FactionId>;

  function play(card: string, on: boolean, promissory = false) {
    if (promissory) {
      dataUpdate(
        on
          ? Events.PlayPromissoryNoteEvent(card, factionId)
          : Events.UnplayPromissoryNoteEvent(card, factionId),
      );
    } else {
      dataUpdate(
        on
          ? Events.PlayActionCardEvent(card, factionId)
          : Events.UnplayActionCardEvent(card, factionId),
      );
    }
  }
  function toggle(label: ReactNode, on: boolean, fn: () => void, off = false) {
    return (
      <button
        className={`${styles.Chip} ${on ? styles.picked : ""}`}
        aria-pressed={on}
        disabled={viewOnly || off}
        onClick={fn}
      >
        {label}
      </button>
    );
  }

  return (
    <div className={styles.Extras}>
      {factionId === "Argent Flight" ? (
        <span className={styles.Note}>
          <FormattedMessage
            id="dCu+X7"
            description="Shows how many votes Argent Flight gets from its Zeal ability."
            defaultMessage="+{count} from Zeal"
            values={{ count: Object.keys(factions).length }}
          />
        </span>
      ) : null}
      {canUseBloodPact(currentTurn, factionId)
        ? toggle(
            <FormattedMessage
              id="Empyrean.Promissories.Blood Pact.Title"
              description="Title of Faction Promissory: Blood Pact"
              defaultMessage="Blood Pact"
            />,
            bloodPact === factionId,
            () => play("Blood Pact", bloodPact !== factionId, true),
          )
        : null}
      {faction && hasTech(faction, techs["Predictive Intelligence"])
        ? toggle(
            <FormattedMessage
              id="Techs.Predictive Intelligence.Title"
              description="Title of Tech: Predictive Intelligence"
              defaultMessage="Predictive Intelligence"
            />,
            predictive.includes(factionId),
            () =>
              play("Predictive Intelligence", !predictive.includes(factionId)),
          )
        : null}
      {hasCouncilPreserve(factionId, planets)
        ? toggle(
            <FormattedMessage
              id="Attachments.Council Preserve.Title"
              description="Title for Attachment: Council Preserve"
              defaultMessage="Council Preserve"
            />,
            preserve === factionId,
            () => play("Council Preserve", preserve !== factionId),
          )
        : null}
      {toggle(
        <FormattedMessage
          id="Action Cards.Distinguished Councilor.Name"
          description="Name of action card: Distinguished Councilor"
          defaultMessage="Distinguished Councilor"
        />,
        councilor === factionId,
        () => play("Distinguished Councilor", councilor !== factionId),
        !!councilor && councilor !== factionId,
      )}
      <span className={styles.Other}>
        <FormattedMessage
          id="sgqLYB"
          defaultMessage="Other"
          description="Text on a button used to select a non-listed value"
        />
        <button
          disabled={viewOnly || extra <= 0}
          onClick={() =>
            dataUpdate(
              Events.CastVotesEvent(factionId, votes, extra - 1, target),
            )
          }
        >
          &minus;
        </button>
        <span className={styles.OtherValue}>{extra}</span>
        <button
          disabled={viewOnly || extra >= 99}
          onClick={() =>
            dataUpdate(
              Events.CastVotesEvent(factionId, votes, extra + 1, target),
            )
          }
        >
          +
        </button>
      </span>
    </div>
  );
}

// Choose an outcome, then how many votes to put behind it. Casting settles the
// card into one line with an undo.
export function VoteCard({
  factionId,
  agenda,
  targets,
  tally,
  influence,
  extraVotes,
  factionVotes,
}: {
  factionId: FactionId;
  agenda: Agenda;
  targets: Target[];
  tally: Record<string, number>;
  influence: number;
  extraVotes: number;
  factionVotes: Optional<CastVotesEvent>;
}) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const leaders = useLeaders();
  const undoLabel = useUndoLabel();
  const [draft, setDraft] = useState<number>();
  const [showExtras, setShowExtras] = useState(false);

  const target = factionVotes?.target;
  const cast = factionVotes?.votes ?? 0;
  const abstained = target === "Abstain";
  const votable = !!target && !abstained;
  const settled = abstained || (votable && cast > 0);
  const votes = draft ?? cast;
  const extra = factionVotes?.extraVotes ?? 0;
  const hacanCommander =
    factionId === "Emirates of Hacan" &&
    leaders["Gila the Silvertongue"]?.state === "readied";
  const targetName = targets.find((t) => t.id === target)?.name ?? target;

  function send(newTarget: Optional<string>, n: number, e: number) {
    dataUpdate(Events.CastVotesEvent(factionId, n, e, newTarget));
  }
  function pick(id: string) {
    setDraft(undefined);
    send(target === id ? undefined : id, 0, 0);
  }

  const label = (
    <FormattedMessage
      id="nQZLn+"
      description="Title of the card where the viewing player chooses an agenda outcome and votes."
      defaultMessage="Your vote"
    />
  );

  if (settled) {
    return (
      <Card label={label} style={{ width: "100%" }}>
        <InfluenceNeeded factionId={factionId} />
        <div className={styles.Cast}>
          <span className={styles.CastText}>
            {abstained ? (
              <FormattedMessage
                id="uCcpFD"
                description="Shows the viewing player abstained from the agenda vote."
                defaultMessage="You abstained"
              />
            ) : (
              <FormattedMessage
                id="xpaaYT"
                description="Shows how many votes the viewing player cast, and for which outcome."
                defaultMessage="You voted {votes} for {outcome}"
                values={{
                  votes: <strong className={styles.Num}>{cast}</strong>,
                  outcome: <strong>{targetName}</strong>,
                }}
              />
            )}
          </span>
          <button
            className={styles.Undo}
            disabled={viewOnly}
            aria-label={undoLabel}
            title={undoLabel}
            onClick={() => {
              setDraft(undefined);
              if (abstained) {
                send(undefined, 0, 0);
              } else {
                send(target, 0, extra);
              }
            }}
          >
            <UndoSVG />
          </button>
        </div>
      </Card>
    );
  }

  const abstain = targets.find((t) => t.id === "Abstain");
  const options = targets.filter((t) => t.id !== "Abstain");
  return (
    <Card label={label} style={{ width: "100%" }}>
      <div className={styles.Vote}>
        <InfluenceNeeded factionId={factionId} />
        <OutcomeOptions
          agenda={agenda}
          options={options}
          selected={target}
          tally={tally}
          disabled={viewOnly}
          onPick={pick}
        />
        {abstain ? (
          <button
            className={styles.Abstain}
            disabled={viewOnly}
            onClick={() => pick("Abstain")}
          >
            {abstain.name}
          </button>
        ) : null}
        {votable ? (
          <>
            <div className={styles.Stepper}>
              <button
                aria-label="-1"
                disabled={viewOnly || votes <= 0}
                onClick={() => setDraft(votes - 1)}
              >
                &minus;
              </button>
              <span
                className={`${styles.Count} ${votes > influence ? styles.over : ""}`}
              >
                {votes}
              </span>
              <button
                aria-label="+1"
                disabled={viewOnly || votes >= 99}
                onClick={() => setDraft(votes + 1)}
              >
                +
              </button>
              <button
                className={styles.Max}
                disabled={viewOnly}
                onClick={() => setDraft(influence)}
              >
                <FormattedMessage
                  id="U0PpbH"
                  description="Button that fills in the largest number allowed."
                  defaultMessage="Max"
                />
              </button>
            </div>
            <InfluenceReadout
              factionId={factionId}
              extra={
                <>
                  {extraVotes ? <span>+ {extraVotes}</span> : null}
                  {hacanCommander ? (
                    <span className={styles.Tg}>
                      2x
                      <span className={styles.TgIcon}>
                        <TradeGoodSVG />
                      </span>
                    </span>
                  ) : null}
                </>
              }
              trailing={
                <button
                  className={styles.ExtraToggle}
                  aria-expanded={showExtras}
                  onClick={() => setShowExtras(!showExtras)}
                >
                  <FormattedMessage
                    id="EYPr+f"
                    description="Button that opens extra vote sources such as action cards."
                    defaultMessage="Extra votes"
                  />
                </button>
              }
            />
            {showExtras ? (
              <ExtraVotes
                factionId={factionId}
                votes={cast}
                target={target as string}
                extra={extra}
              />
            ) : null}
            <button
              className={styles.CastButton}
              disabled={viewOnly || votes <= 0}
              onClick={() => {
                send(target, votes, extra);
                setDraft(undefined);
              }}
            >
              <FormattedMessage
                id="uSODsX"
                description="Button that casts the chosen number of votes."
                defaultMessage="{count, plural, one {Cast # vote} other {Cast # votes}}"
                values={{ count: votes }}
              />
            </button>
          </>
        ) : null}
      </div>
    </Card>
  );
}
