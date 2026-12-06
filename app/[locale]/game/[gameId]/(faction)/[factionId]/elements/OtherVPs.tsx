import { CSSProperties } from "react";
import { useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import ObjectiveSymbol from "../../../../../../../src/components/ObjectiveSymbol/ObjectiveSymbol";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import {
  useOptions,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useAllFactionAlliances,
  useAllFactionColors,
} from "../../../../../../../src/context/factionDataHooks";
import { useCompleteOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import {
  useObjective,
  useObjectives,
} from "../../../../../../../src/context/objectiveDataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import FactionChoices from "./FactionChoices";
import styles from "./Give.module.scss";
import tabStyles from "./Tabs.module.scss";
import {
  SUPPORT,
  allianceHolder,
  setAllianceGiven,
  setSupportGiven,
  supportReceiver,
} from "./notes";

function Holder({ factionId }: { factionId: FactionId }) {
  const colors = useAllFactionColors();
  return (
    <span
      className={styles.Holder}
      style={{ "--fc": colors[factionId]?.color } as CSSProperties}
    >
      <FactionIcon factionId={factionId} size={22} />
    </span>
  );
}

// Custodians: one holder. Same events as the token on the main screen: the old
// holder loses it as the new one scores it.
function Custodians({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const custodians = useObjective("Custodians Token");
  if (!custodians) {
    return null;
  }
  const holder = (custodians.scorers ?? [])[0];
  const mine = holder === factionId;
  return (
    <div className={styles.Row}>
      <div className={styles.RowHead}>
        <ObjectiveSymbol kind="CUSTODIANS" size={24} />
        <div className={styles.RowTitle}>{custodians.name}</div>
        {holder && !mine ? <Holder factionId={holder} /> : null}
        <button
          className={`${tabStyles.ScoreButton} ${mine ? tabStyles.scored : ""}`}
          style={{ width: "7.5rem" }}
          disabled={viewOnly}
          onClick={() => {
            if (holder) {
              dataUpdate(
                Events.UnscoreObjectiveEvent(holder, "Custodians Token"),
              );
            }
            if (!mine) {
              dataUpdate(
                Events.ScoreObjectiveEvent(factionId, "Custodians Token"),
              );
            }
          }}
        >
          {mine ? (
            <>
              <span aria-hidden>&#x2713;</span>
              <FormattedMessage
                id="g2JV2t"
                description="Label on a button that scores an objective, once the objective is scored."
                defaultMessage="Scored"
              />
            </>
          ) : (
            <FormattedMessage
              id="eyZlfZ"
              description="Label on a button that scores an objective."
              defaultMessage="Score"
            />
          )}
        </button>
      </div>
    </div>
  );
}

// Imperial points: any number, one at a time.
function ImperialPoints({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const imperial = useObjective("Imperial Point");
  if (!imperial) {
    return null;
  }
  const scorers = imperial.scorers ?? [];
  const count = scorers.filter((id) => id === factionId).length;
  // Everyone else's points, so each source is shown once.
  const theirs = (Array.from(new Set(scorers)) as FactionId[])
    .filter((id) => id !== factionId)
    .map((id) => [id, scorers.filter((s) => s === id).length] as const);
  return (
    <div className={styles.Row}>
      <div className={styles.RowHead}>
        <ObjectiveSymbol kind="IMPERIAL" size={24} />
        <div className={styles.RowTitle}>{imperial.name}</div>
        {theirs.map(([id, n]) => (
          <span key={id} className={styles.Holder}>
            <Holder factionId={id} />
            <span className={styles.HolderCount}>&times;{n}</span>
          </span>
        ))}
        <div className={styles.Counter}>
          <button
            aria-label="-"
            disabled={viewOnly || count === 0}
            onClick={() =>
              dataUpdate(
                Events.UnscoreObjectiveEvent(factionId, "Imperial Point"),
              )
            }
          >
            &minus;
          </button>
          <span className={styles.CounterValue}>{count}</span>
          <button
            aria-label="+"
            disabled={viewOnly}
            onClick={() =>
              dataUpdate(
                Events.ScoreObjectiveEvent(factionId, "Imperial Point"),
              )
            }
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  return <div className={styles.Caption}>{children}</div>;
}

// One line per promissory note: "[card] Support for the Throne -> [emblem]" and
// an edit button that opens the given-to / received-from pickers. The notes
// other players handed around are listed beneath, read only.
function Note({
  kind,
  title,
  others,
  givenTo,
  receivedFrom,
  theirs,
  open,
  onToggle,
  onGive,
  onReceive,
}: {
  kind: "SUPPORT" | "ALLIANCE";
  title: React.ReactNode;
  others: FactionId[];
  givenTo: FactionId | undefined;
  receivedFrom: FactionId[];
  theirs: [FactionId, FactionId][];
  open: boolean;
  onToggle: () => void;
  onGive: (receiver: FactionId | undefined) => void;
  onReceive: (giver: FactionId, received: boolean) => void;
}) {
  const intl = useIntl();
  const viewOnly = useViewOnly();
  return (
    <div className={styles.Row}>
      <div className={styles.RowHead}>
        <ObjectiveSymbol kind={kind} size={22} />
        <div className={styles.RowTitle}>{title}</div>
        {givenTo ? (
          <span className={styles.Holder}>
            <span aria-hidden>&rarr;</span>
            <Holder factionId={givenTo} />
          </span>
        ) : null}
        {receivedFrom.length > 0 ? (
          <span className={styles.Holder}>
            <span aria-hidden>&larr;</span>
            {receivedFrom.map((id) => (
              <Holder key={id} factionId={id} />
            ))}
          </span>
        ) : null}
        <button
          className={`${styles.EditButton} ${open ? styles.open : ""}`}
          aria-expanded={open}
          aria-label={intl.formatMessage({
            id: "5kV8GC",
            description:
              "Label on a button that opens the controls for changing where a promissory note went.",
            defaultMessage: "Edit",
          })}
          disabled={viewOnly}
          onClick={onToggle}
        >
          <span aria-hidden>{open ? "\u2715" : "\u270E"}</span>
        </button>
      </div>
      {theirs.length > 0 ? (
        <div className={styles.Theirs}>
          {theirs.map(([giver, receiver]) => (
            <span key={`${giver}-${receiver}`} className={styles.Holder}>
              <Holder factionId={giver} />
              <span aria-hidden>&rarr;</span>
              <Holder factionId={receiver} />
            </span>
          ))}
        </div>
      ) : null}
      {open ? (
        <>
          <Caption>
            <FormattedMessage
              id="J4KbYG"
              description="Caption above the player a promissory note was given to."
              defaultMessage="Given to"
            />
          </Caption>
          <FactionChoices
            factions={others}
            picked={givenTo}
            disabled={viewOnly}
            onPick={(id) => onGive(id === givenTo ? undefined : id)}
          />
          <Caption>
            <FormattedMessage
              id="WxUPw+"
              description="Caption above the players that gave a promissory note to this player."
              defaultMessage="Received from"
            />
          </Caption>
          <FactionChoices
            factions={others}
            picked={receivedFrom}
            disabled={viewOnly}
            onPick={(id) => onReceive(id, !receivedFrom.includes(id))}
          />
        </>
      ) : null}
    </div>
  );
}

const COVERED = ["Custodians Token", "Imperial Point", SUPPORT];

// Every "other" victory point source once: your own controls where you have
// them, and what everyone else holds, read only.
export default function OtherVPs({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const options = useOptions();
  const objectives = useObjectives();
  const support = useObjective(SUPPORT);
  const alliances = useAllFactionAlliances();
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const [open, setOpen] = useState<"support" | "alliance">();
  const others = order.filter((id) => id !== factionId);

  const hasSupport = !!support;
  const hasAlliance =
    options.expansions.includes("POK") && factionId !== "Mahact Gene-Sorcerers";
  const allianceOthers = others.filter((id) => id !== "Mahact Gene-Sorcerers");

  const toggle = (note: "support" | "alliance") =>
    setOpen(open === note ? undefined : note);

  // Notes between two other players: giver, receiver.
  const supportTheirs: [FactionId, FactionId][] = [];
  for (const giver of others) {
    const receiver = supportReceiver(support, giver);
    if (receiver && receiver !== factionId) {
      supportTheirs.push([giver, receiver]);
    }
  }
  const allianceTheirs: [FactionId, FactionId][] = [];
  for (const [holder, givers] of Object.entries(alliances)) {
    if (holder === factionId || holder === "Mahact Gene-Sorcerers") {
      continue;
    }
    for (const giver of givers ?? []) {
      if (giver !== factionId) {
        allianceTheirs.push([giver, holder as FactionId]);
      }
    }
  }

  // Anything else that has been scored, such as relic or agenda points.
  const extras = Object.values(objectives).filter(
    (obj) =>
      obj.type === "OTHER" &&
      !COVERED.includes(obj.id) &&
      (obj.scorers ?? []).length > 0,
  );

  return (
    <div className={tabStyles.Stack} style={{ gap: "0.25rem" }}>
      <h3 className={tabStyles.GroupTitle}>
        <FormattedMessage
          id="nxPdWZ"
          description="The title of a section for assorted victory points."
          defaultMessage="Other Victory Points"
        />
      </h3>
      <Custodians factionId={factionId} />
      <ImperialPoints factionId={factionId} />
      {hasSupport ? (
        <Note
          kind="SUPPORT"
          title={
            <FormattedMessage
              id="Objectives.Support for the Throne.Title"
              description="Title of Objective: Support for the Throne"
              defaultMessage="Support for the Throne"
            />
          }
          others={others}
          givenTo={supportReceiver(support, factionId)}
          receivedFrom={others.filter(
            (id) => supportReceiver(support, id) === factionId,
          )}
          theirs={supportTheirs}
          open={open === "support"}
          onToggle={() => toggle("support")}
          onGive={(receiver) =>
            setSupportGiven(dataUpdate, support, factionId, receiver)
          }
          onReceive={(giver, received) =>
            setSupportGiven(
              dataUpdate,
              support,
              giver,
              received ? factionId : undefined,
            )
          }
        />
      ) : null}
      {hasAlliance ? (
        <Note
          kind="ALLIANCE"
          title={
            <FormattedMessage
              id="Promissories.Alliance.Title"
              defaultMessage="{count, plural, one {Alliance} other {Alliances}}"
              description="Title of Promissory: Alliance"
              values={{ count: 1 }}
            />
          }
          others={allianceOthers}
          givenTo={allianceHolder(alliances, factionId)}
          receivedFrom={allianceOthers.filter((id) =>
            (alliances[factionId] ?? []).includes(id),
          )}
          theirs={allianceTheirs}
          open={open === "alliance"}
          onToggle={() => toggle("alliance")}
          onGive={(receiver) =>
            setAllianceGiven(dataUpdate, alliances, factionId, receiver)
          }
          onReceive={(giver, received) =>
            setAllianceGiven(
              dataUpdate,
              alliances,
              giver,
              received ? factionId : undefined,
            )
          }
        />
      ) : null}
      {extras.map((obj) => (
        <div key={obj.id} className={styles.Row}>
          <div className={styles.RowHead}>
            <div className={styles.RowTitle}>{obj.name}</div>
            {(obj.scorers ?? []).map((scorer, index) => (
              <Holder key={`${scorer}-${index}`} factionId={scorer} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
