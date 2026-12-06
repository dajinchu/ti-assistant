import { CSSProperties } from "react";
import { useIntl } from "react-intl";
import { useOrderedFactionIds } from "../../../context/gameDataHooks";
import { objectiveTypeString } from "../../../util/strings";
import ObjectiveSymbol, {
  STAGE_COLORS,
} from "../../ObjectiveSymbol/ObjectiveSymbol";
import styles from "../ObjectivePanel.module.scss";
import ObjectiveColumn from "./ObjectiveColumn";

// One stage of the grid: a labelled stretch of columns behind a divider line,
// one column per revealed objective.
export default function ObjectiveGridSection({
  type,
  selectedObjectives,
  startColumn,
}: {
  type: "STAGE ONE" | "STAGE TWO";
  selectedObjectives: Objective[];
  startColumn: number;
}) {
  const intl = useIntl();
  const orderedFactionIds = useOrderedFactionIds("ALLIANCE");

  const color = STAGE_COLORS[type];
  const numColumns = selectedObjectives.length;

  if (numColumns === 0) {
    return null;
  }

  return (
    <>
      <div
        className={styles.gDivider}
        style={
          { gridColumn: startColumn, "--edge": color } as CSSProperties
        }
      />
      <div
        className={styles.gSection}
        style={
          {
            gridColumn: `${startColumn} / span ${numColumns}`,
            "--edge": color,
          } as CSSProperties
        }
      >
        <ObjectiveSymbol kind={type} size={22} />
        {objectiveTypeString(type, intl)}
      </div>
      {selectedObjectives.map((objective, index) => {
        return (
          <ObjectiveColumn
            key={objective.id}
            objective={objective}
            orderedFactionIds={orderedFactionIds}
            column={startColumn + index}
            color={color}
          />
        );
      })}
    </>
  );
}
