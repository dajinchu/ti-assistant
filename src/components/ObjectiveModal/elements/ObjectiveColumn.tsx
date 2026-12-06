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
  column,
}: {
  objective: Optional<Objective>;
  orderedFactionIds: FactionId[];
  color?: string;
  column: number;
}) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();

  const { settings } = use(SettingsContext);

  if (!objective) {
    return null;
  }

  const description = settings["display-objective-description"];

  const numScorers = (objective.scorers ?? []).length;

  return (
    <>
      <GridHeader color={color} column={column}>
        <div className={styles.gHeaderTop}>
          <span className={styles.gPoints} style={{ color }}>
            {objective.points}
          </span>
          <span className={styles.gHeaderControls}>
            {description ? null : (
              <InfoModal title={objective.name}>
                <InfoContent objective={objective} />
              </InfoModal>
            )}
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
          </span>
        </div>
        <div className={styles.gName}>{objective.name}</div>
        {description ? (
          <div className={styles.gDescription}>
            <FormattedDescription description={objective.description} />
          </div>
        ) : null}
      </GridHeader>
      {orderedFactionIds.map((factionId, index) => {
        return (
          <ScorableFactionIcon
            key={factionId}
            factionId={factionId}
            inGrid
            objective={objective}
            column={column}
            row={3 + index}
          />
        );
      })}
    </>
  );
}
