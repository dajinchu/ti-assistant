import { CSSProperties } from "react";
import { FormattedMessage } from "react-intl";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import ObjectiveSelectHoverMenu from "../../../../../../../src/components/ObjectiveSelectHoverMenu/ObjectiveSelectHoverMenu";
import {
  useActionLog,
  usePlanets,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useAllFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import {
  useObjectiveRevealOrder,
  useObjectives,
} from "../../../../../../../src/context/objectiveDataHooks";
import { getLogEntries } from "../../../../../../../src/util/actionLog";
import { getCurrentTurnLogEntries } from "../../../../../../../src/util/api/actionLog";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { rem } from "../../../../../../../src/util/util";
import styles from "./ScoreGrid.module.scss";

// The status phase scoring board: public objectives down the side, the
// factions that hold a strategy card across the top, and each faction's
// secret objective in the last row. Every cell calls the same score/unscore
// events as the per-faction menus; a faction still scores at most one public
// and one secret objective in this phase.
export default function ScoreGrid({ factionIds }: { factionIds: FactionId[] }) {
  const actionLog = useActionLog();
  const objectives = useObjectives();
  const planets = usePlanets();
  const revealOrder = useObjectiveRevealOrder();

  const currentTurn = getCurrentTurnLogEntries(actionLog);
  const scoredThisPhase = getLogEntries<ScoreObjectiveData>(
    currentTurn,
    "SCORE_OBJECTIVE",
  );

  const publics = Object.values(objectives ?? {})
    .filter(
      (objective) =>
        objective.selected &&
        (!objective.phase || objective.phase === "STATUS") &&
        (objective.type === "STAGE ONE" || objective.type === "STAGE TWO"),
    )
    .sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === "STAGE ONE" ? -1 : 1;
      }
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

  function scoredBy(factionId: FactionId) {
    return scoredThisPhase
      .filter((entry) => entry.data.event.faction === factionId)
      .map((entry) => entry.data.event.objective);
  }

  function canScorePublics(factionId: FactionId) {
    if (factionId === "Clan of Saar") {
      return true;
    }
    return !Object.values(planets ?? {}).some(
      (planet) =>
        planet.home &&
        planet.faction === factionId &&
        planet.owner !== factionId &&
        !planet.attributes.includes("space-station"),
    );
  }

  const num = factionIds.length;
  const gridStyle = {
    "--cols": num,
  } as CSSProperties;

  return (
    <div
      className={`${styles.Grid} ${num > 5 ? styles.dense : ""}`}
      style={gridStyle}
    >
      <div className={styles.Corner} />
      {factionIds.map((factionId) => (
        <FactionHead key={factionId} factionId={factionId} />
      ))}
      {publics.length === 0 ? (
        <div className={styles.Empty}>
          <FormattedMessage
            id="HQ3wv9"
            description="Message telling a player that they have scored all objectives."
            defaultMessage="No unscored Public Objectives"
          />
        </div>
      ) : (
        publics.map((objective) => (
          <PublicRow
            key={objective.id}
            objective={objective}
            factionIds={factionIds}
            scoredBy={scoredBy}
            canScore={canScorePublics}
          />
        ))
      )}
      <div className={`${styles.RowLabel} ${styles.secretLabel}`}>
        <span className={styles.RowName}>
          <FormattedMessage
            id="QrrIrN"
            description="The title of secret objectives."
            defaultMessage="Secrets"
          />
        </span>
      </div>
      {factionIds.map((factionId) => (
        <SecretCell
          key={factionId}
          factionId={factionId}
          scored={scoredBy(factionId)}
        />
      ))}
      {factionIds
        .filter((factionId) => !canScorePublics(factionId))
        .map((factionId) => (
          <CannotScore key={factionId} factionId={factionId} />
        ))}
    </div>
  );
}

// Public objectives are closed to a faction whose home system is held by
// someone else.
function CannotScore({ factionId }: { factionId: FactionId }) {
  const colors = useAllFactionColors();
  const names = useFactionDisplayNameObject(factionId);
  return (
    <div
      className={styles.Cannot}
      style={{ "--fc": colors[factionId]?.color } as CSSProperties}
    >
      <span className={styles.CannotName}>{names.name}</span>
      <FormattedMessage
        id="CoNZle"
        description="Message telling a player that they cannot score public objectives."
        defaultMessage="Cannot score Public Objectives"
      />
    </div>
  );
}

function FactionHead({ factionId }: { factionId: FactionId }) {
  const colors = useAllFactionColors();
  const names = useFactionDisplayNameObject(factionId);
  return (
    <div
      className={styles.Head}
      style={{ "--fc": colors[factionId]?.color } as CSSProperties}
      title={names.name}
    >
      <span className={styles.HeadIcon}>
        <FactionIcon factionId={factionId} size="100%" />
      </span>
      <span className={styles.HeadName}>{names.name}</span>
    </div>
  );
}

function PublicRow({
  objective,
  factionIds,
  scoredBy,
  canScore,
}: {
  objective: Objective;
  factionIds: FactionId[];
  scoredBy: (factionId: FactionId) => ObjectiveId[];
  canScore: (factionId: FactionId) => boolean;
}) {
  const dataUpdate = useDataUpdate();
  const colors = useAllFactionColors();
  const objectives = useObjectives();
  const viewOnly = useViewOnly();

  const edge = objective.type === "STAGE ONE" ? "orange" : "royalblue";

  return (
    <>
      <div
        className={styles.RowLabel}
        style={{ "--edge": edge } as CSSProperties}
      >
        <span className={styles.RowName}>{objective.name}</span>
        <span className={styles.RowDesc}>
          <FormattedDescription description={objective.description} />
        </span>
      </div>
      {factionIds.map((factionId) => {
        const mine = scoredBy(factionId);
        const scoredHere = mine.includes(objective.id);
        const scoredAPublic = mine.some((id) => {
          const type = objectives?.[id]?.type;
          return type === "STAGE ONE" || type === "STAGE TWO";
        });
        const scoredBefore =
          !scoredHere && (objective.scorers ?? []).includes(factionId);

        let content = null;
        if (scoredHere) {
          content = (
            <button
              className={styles.Scored}
              style={{ "--fc": colors[factionId]?.color } as CSSProperties}
              disabled={viewOnly}
              onClick={() =>
                dataUpdate(
                  Events.UnscoreObjectiveEvent(factionId, objective.id),
                )
              }
            >
              <span aria-hidden>&#x2713;</span>
            </button>
          );
        } else if (scoredBefore) {
          content = (
            <span className={styles.Before} aria-hidden>
              &#x2713;
            </span>
          );
        } else if (!canScore(factionId) || scoredAPublic) {
          content = null;
        } else {
          content = (
            <button
              className={styles.ScoreButton}
              disabled={viewOnly}
              onClick={() =>
                dataUpdate(Events.ScoreObjectiveEvent(factionId, objective.id))
              }
            >
              <FormattedMessage
                id="eyZlfZ"
                description="Label on a button that scores an objective."
                defaultMessage="Score"
              />
            </button>
          );
        }
        return (
          <div
            key={factionId}
            className={`${styles.Cell} ${content ? "" : styles.blocked}`}
          >
            {content}
          </div>
        );
      })}
    </>
  );
}

function SecretCell({
  factionId,
  scored,
}: {
  factionId: FactionId;
  scored: ObjectiveId[];
}) {
  const dataUpdate = useDataUpdate();
  const colors = useAllFactionColors();
  const objectives = useObjectives();
  const viewOnly = useViewOnly();

  const scoredSecret = scored.find((id) => objectives?.[id]?.type === "SECRET");
  const secrets = Object.values(objectives ?? {}).filter(
    (objective) =>
      objective.type === "SECRET" &&
      ((objective.scorers ?? []).length === 0 ||
        (scoredSecret && objective.id === scoredSecret)) &&
      objective.phase === "STATUS",
  );

  return (
    <div className={`${styles.Cell} ${styles.secretCell}`}>
      {scoredSecret ? (
        <button
          className={styles.SecretScored}
          style={{ "--fc": colors[factionId]?.color } as CSSProperties}
          title={objectives?.[scoredSecret]?.name}
          disabled={viewOnly}
          onClick={() =>
            dataUpdate(Events.UnscoreObjectiveEvent(factionId, scoredSecret))
          }
        >
          <span aria-hidden>&#x2713;</span>
          <span className={styles.SecretName}>
            {objectives?.[scoredSecret]?.name}
          </span>
        </button>
      ) : (
        <ObjectiveSelectHoverMenu
          action={(objectiveId) =>
            dataUpdate(Events.ScoreObjectiveEvent(factionId, objectiveId))
          }
          label={
            <FormattedMessage
              id="ggO0Am"
              description="Label for selecting a secret objective."
              defaultMessage="Secret"
            />
          }
          objectives={secrets}
          fontSize={rem(14)}
          perColumn={13}
        />
      )}
    </div>
  );
}
