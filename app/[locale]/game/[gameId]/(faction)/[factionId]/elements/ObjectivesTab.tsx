import { CSSProperties } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import {
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useAllFactionColors } from "../../../../../../../src/context/factionDataHooks";
import {
  useCompleteOrderedFactionIds,
  useManualFactionVPs,
  useScoredFactionVPs,
} from "../../../../../../../src/context/gameDataHooks";
import { VPNumeral } from "../../../../../../../src/FactionSummary";
import VPAdjust from "../../../../../../../src/components/VPAdjust/VPAdjust";
import { useFactionDisplayNameObject } from "../../../../../../../src/context/factionDataHooks";
import {
  useObjectiveRevealOrder,
  useObjectives,
} from "../../../../../../../src/context/objectiveDataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { objectiveTypeString } from "../../../../../../../src/util/strings";
import ObjectiveSymbol from "../../../../../../../src/components/ObjectiveSymbol/ObjectiveSymbol";
import OtherVPs from "./OtherVPs";
import { SecretTab } from "./SecretTab";
import styles from "./Tabs.module.scss";

function Emblem({
  factionId,
  lit,
  size = 26,
  onClick,
  disabled,
  selected,
  label,
}: {
  factionId: FactionId;
  lit: boolean;
  size?: number;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
  label?: string;
}) {
  const colors = useAllFactionColors();
  const className = `${styles.Emblem} ${lit ? styles.lit : ""} ${
    selected ? styles.picked : ""
  }`;
  const style = { "--fc": colors[factionId]?.color } as CSSProperties;
  if (onClick) {
    return (
      <button
        className={`${className} ${styles.EmblemButton}`}
        style={style}
        onClick={onClick}
        disabled={disabled}
        aria-pressed={lit}
        aria-label={label}
        title={label}
      >
        <FactionIcon factionId={factionId} size={size} />
      </button>
    );
  }
  return (
    <span className={className} style={style}>
      <FactionIcon factionId={factionId} size={size} />
    </span>
  );
}

function canScore(objective: Objective, factionId: FactionId) {
  if (objective.max && (objective.scorers ?? []).length >= objective.max) {
    return false;
  }
  return (
    !(objective.scorers ?? []).includes(factionId) || !!objective.repeatable
  );
}

function ObjectiveCard({
  objective,
  factionId,
  order,
}: {
  objective: Objective;
  factionId: FactionId;
  order: FactionId[];
}) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const scorers = objective.scorers ?? [];
  const scored = scorers.includes(factionId);
  const edge = objective.type === "STAGE ONE" ? "orange" : "royalblue";

  return (
    <div className={styles.ObjCard} style={{ "--edge": edge } as CSSProperties}>
      <div className={styles.ObjText}>
        <div className={styles.ObjName}>{objective.name}</div>
        <div className={styles.ObjDesc}>
          <FormattedDescription description={objective.description} />
        </div>
      </div>
      <div className={styles.ObjSide}>
        <button
          className={`${styles.ScoreButton} ${scored ? styles.scored : ""}`}
          disabled={viewOnly || (!scored && !canScore(objective, factionId))}
          onClick={() =>
            dataUpdate(
              scored
                ? Events.UnscoreObjectiveEvent(factionId, objective.id)
                : Events.ScoreObjectiveEvent(factionId, objective.id),
            )
          }
        >
          {scored ? (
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
        <div className={styles.EmblemRow}>
          {order.map((id) => (
            <Emblem key={id} factionId={id} lit={scorers.includes(id)} />
          ))}
        </div>
      </div>
    </div>
  );
}

function VPRow({ factionId }: { factionId: FactionId }) {
  const colors = useAllFactionColors();
  const names = useFactionDisplayNameObject(factionId);
  const manual = useManualFactionVPs(factionId);
  const scored = useScoredFactionVPs(factionId);
  return (
    <div
      className={styles.VPRow}
      style={{ "--fc": colors[factionId]?.color } as CSSProperties}
    >
      <Emblem factionId={factionId} lit size={24} />
      <span className={styles.VPName}>
        {names.playerName ? `${names.playerName} · ` : ""}
        <span className={styles.FactionWord}>{names.name}</span>
      </span>
      <VPNumeral value={manual + scored} size={28} />
      <VPAdjust factionId={factionId} />
    </div>
  );
}

// Everyone's victory points, with the manual correction control.
function VictoryPoints({ order }: { order: FactionId[] }) {
  return (
    <div className={styles.Stack} style={{ gap: "0.25rem" }}>
      <h3 className={styles.GroupTitle}>
        <FormattedMessage
          id="R06tnh"
          description="A label for a selector specifying the number of victory points required."
          defaultMessage="Victory Points"
        />
      </h3>
      {order.map((id) => (
        <VPRow key={id} factionId={id} />
      ))}
    </div>
  );
}

// Everyone's objective status. The viewed faction scores from here.
export default function ObjectivesTab({ factionId }: { factionId: FactionId }) {
  const intl = useIntl();
  const objectives = useObjectives();
  const revealOrder = useObjectiveRevealOrder();
  const order = useCompleteOrderedFactionIds("SPEAKER");

  const all = Object.values(objectives);
  const revealed = (type: ObjectiveType) =>
    all
      .filter((obj) => obj.type === type && obj.selected)
      .sort((a, b) => {
        const ra = revealOrder[a.id];
        const rb = revealOrder[b.id];
        if (ra && rb) {
          return ra - rb;
        }
        if (ra || rb) {
          return ra ? 1 : -1;
        }
        return a.name.localeCompare(b.name);
      });
  const stageOne = revealed("STAGE ONE");
  const stageTwo = revealed("STAGE TWO");

  const viewOnly = useViewOnly();

  const secretsFor = (id: FactionId) =>
    all.filter(
      (obj) => obj.type === "SECRET" && (obj.scorers ?? []).includes(id),
    ).length;

  return (
    <div className={styles.Stack}>
      <VictoryPoints order={order} />
      {[
        { type: "STAGE ONE" as const, list: stageOne },
        { type: "STAGE TWO" as const, list: stageTwo },
      ].map(({ type, list }) =>
        list.length === 0 ? null : (
          <div key={type} className={styles.Stack} style={{ gap: "0.375rem" }}>
            <h3 className={styles.GroupTitle}>
              <span className={styles.TitleWithSymbol}>
                <ObjectiveSymbol kind={type} size={22} />
                {objectiveTypeString(type, intl)}
              </span>
            </h3>
            {list.map((objective) => (
              <ObjectiveCard
                key={objective.id}
                objective={objective}
                factionId={factionId}
                order={order}
              />
            ))}
          </div>
        ),
      )}

      <div
        className={styles.Strip}
        style={{ "--edge": "red" } as CSSProperties}
      >
        <h3 className={styles.StripTitle}>
          <span className={styles.TitleWithSymbol}>
            <ObjectiveSymbol kind="SECRET" size={22} />
            <FormattedMessage
              id="QrrIrN"
              description="The title of secret objectives."
              defaultMessage="Secrets"
            />
          </span>
        </h3>
        <div className={styles.StripValues}>
          {order.map((id) => (
            <span key={id} className={styles.CountItem}>
              <Emblem factionId={id} lit size={22} />
              {secretsFor(id)}
            </span>
          ))}
        </div>
      </div>
      <SecretTab factionId={factionId} />

      <OtherVPs factionId={factionId} />

    </div>
  );
}
