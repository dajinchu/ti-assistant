import { CSSProperties } from "react";
import { FormattedMessage } from "react-intl";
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
import { useObjective } from "../../../../../../../src/context/objectiveDataHooks";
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
        <div className={styles.RowTitle}>{custodians.name}</div>
        {holder && !mine ? <Holder factionId={holder} /> : null}
        <button
          className={`${tabStyles.ScoreButton} ${mine ? tabStyles.scored : ""}`}
          style={{ width: "8.5rem" }}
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
  const count = (imperial.scorers ?? []).filter(
    (id) => id === factionId,
  ).length;
  return (
    <div className={styles.Row}>
      <div className={styles.RowHead}>
        <div className={styles.RowTitle}>{imperial.name}</div>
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

// A promissory note that is given to one player and may be received from
// others: pick who you gave it to, and toggle who gave theirs to you.
function Note({
  title,
  others,
  givenTo,
  receivedFrom,
  onGive,
  onReceive,
}: {
  title: React.ReactNode;
  others: FactionId[];
  givenTo: FactionId | undefined;
  receivedFrom: FactionId[];
  onGive: (receiver: FactionId | undefined) => void;
  onReceive: (giver: FactionId, received: boolean) => void;
}) {
  const viewOnly = useViewOnly();
  return (
    <div className={styles.Row}>
      <div className={styles.RowHead}>
        <div className={styles.RowTitle}>{title}</div>
      </div>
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
    </div>
  );
}

// Your own "other" victory point sources, with the controls the main screen's
// Other panel uses.
export default function OtherVPs({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const options = useOptions();
  const support = useObjective(SUPPORT);
  const alliances = useAllFactionAlliances();
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const others = order.filter((id) => id !== factionId);

  const hasSupport = !!support;
  const hasAlliance =
    options.expansions.includes("POK") && factionId !== "Mahact Gene-Sorcerers";
  const allianceOthers = others.filter((id) => id !== "Mahact Gene-Sorcerers");

  return (
    <div className={tabStyles.Stack} style={{ gap: "0.375rem" }}>
      <h3 className={tabStyles.GroupTitle}>
        <FormattedMessage
          id="PIFp4A"
          description="The title of a section for a player's own assorted victory points."
          defaultMessage="Your Other Points"
        />
      </h3>
      <Custodians factionId={factionId} />
      <ImperialPoints factionId={factionId} />
      {hasSupport ? (
        <Note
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
    </div>
  );
}
