import { use } from "react";
import { SettingsContext } from "../../../context/contexts";
import { useViewOnly } from "../../../context/dataHooks";
import InfoModal from "../../../InfoModal";
import { useDataUpdate } from "../../../util/api/dataUpdate";
import { Events } from "../../../util/api/events";
import { Optional } from "../../../util/types/types";
import { rem } from "../../../util/util";
import FormattedDescription from "../../FormattedDescription/FormattedDescription";
import styles from "../ObjectivePanel.module.scss";
import GridHeader from "./GridHeader";
import ScorableFactionIcon from "./ScorableFactionIcon";

function InfoContent({ objective }: { objective: Objective }) {
  return (
    <div
      style={{
        boxSizing: "border-box",
        maxWidth: rem(800),
        width: "100%",
        minWidth: rem(320),
        padding: rem(4),
        whiteSpace: "pre-line",
        textAlign: "center",
        fontSize: rem(32),
      }}
    >
      <FormattedDescription description={objective.description} />
    </div>
  );
}

export default function ObjectiveColumn({
  objective,
  orderedFactionIds,
  color,
  typeLabel,
}: {
  objective: Optional<Objective>;
  orderedFactionIds: FactionId[];
  color?: string;
  typeLabel?: string;
}) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();

  const { settings } = use(SettingsContext);

  if (!objective) {
    return (
      <>
        <GridHeader>???</GridHeader>
        {orderedFactionIds.map((name) => {
          return <div key={name}></div>;
        })}
      </>
    );
  }

  const description = settings["display-objective-description"];

  const numScorers = (objective.scorers ?? []).length;

  return (
    <>
      <GridHeader color={color}>
        <div className={styles.objectiveText}>
          {typeLabel ? (
            <div className={styles.objectiveType} style={{ color }}>
              {typeLabel}
            </div>
          ) : null}
          <div className={styles.objectiveName}>{objective.name}</div>
          {description ? (
            <div className={styles.objectiveDescription}>
              <FormattedDescription description={objective.description} />
            </div>
          ) : null}
        </div>
        <div className={styles.objectiveControls}>
          {numScorers === 0 && !viewOnly ? (
            <div
              className="icon clickable negative"
              onClick={() => {
                dataUpdate(Events.HideObjectiveEvent(objective.id));
              }}
            >
              &#x2715;
            </div>
          ) : null}
          {description ? null : (
            <InfoModal title={objective.name}>
              <InfoContent objective={objective} />
            </InfoModal>
          )}
        </div>
        <div className={styles.objectivePoints}>{objective.points}</div>
      </GridHeader>
      {orderedFactionIds.map((factionId) => {
        return (
          <ScorableFactionIcon
            key={factionId}
            factionId={factionId}
            inGrid
            objective={objective}
          />
        );
      })}
    </>
  );
}
