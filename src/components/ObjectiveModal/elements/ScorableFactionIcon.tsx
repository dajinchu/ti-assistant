import { CSSProperties } from "react";
import { useViewOnly } from "../../../context/dataHooks";
import { useFactionColors } from "../../../context/factionDataHooks";
import { useDataUpdate } from "../../../util/api/dataUpdate";
import { Events } from "../../../util/api/events";
import FactionComponents from "../../FactionComponents/FactionComponents";
import styles from "../ObjectivePanel.module.scss";

interface ExtendedCSS extends CSSProperties {
  "--color": string;
}

export default function ScorableFactionIcon({
  factionId,
  inGrid,
  objective,
}: {
  factionId: FactionId;
  inGrid?: boolean;
  objective: Objective;
}) {
  const dataUpdate = useDataUpdate();
  const colors = useFactionColors(factionId);
  const viewOnly = useViewOnly();

  if (!objective) {
    return null;
  }

  const scoredObjective = objective.scorers?.includes(factionId);
  if (inGrid) {
    return (
      <div
        className={`${styles.scoreCell} ${scoredObjective ? styles.scored : ""} ${
          viewOnly ? styles.viewOnly : ""
        }`}
        style={{ "--fc": colors.color } as CSSProperties}
        title={objective.name}
        onClick={() => {
          if (viewOnly) {
            return;
          }
          if (scoredObjective) {
            dataUpdate(Events.UnscoreObjectiveEvent(factionId, objective.id));
          } else {
            dataUpdate(Events.ScoreObjectiveEvent(factionId, objective.id));
          }
        }}
      >
        {scoredObjective ? "\u2713" : null}
      </div>
    );
  }
  return (
    <div
      className={`flexRow ${styles.selected} ${
        inGrid ? styles.factionGridIconWrapper : styles.factionIconWrapper
      } ${viewOnly ? styles.viewOnly : ""}`}
      onClick={() => {
        if (viewOnly) {
          return;
        }
        if (scoredObjective) {
          dataUpdate(Events.UnscoreObjectiveEvent(factionId, objective.id));
        } else {
          dataUpdate(Events.ScoreObjectiveEvent(factionId, objective.id));
        }
      }}
    >
      <div
        className={`${styles.factionIcon} ${
          scoredObjective ? styles.selected : ""
        } ${viewOnly ? styles.viewOnly : ""}`}
        style={
          {
            "--color": colors.border,
          } as ExtendedCSS
        }
      >
        <FactionComponents.Icon factionId={factionId} size="100%" />
      </div>
    </div>
  );
}
