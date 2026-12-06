import { useIntl } from "react-intl";
import { useOrderedFactionIds } from "../../../context/gameDataHooks";
import { objectiveTypeString } from "../../../util/strings";
import ObjectiveColumn from "./ObjectiveColumn";

function getObjectiveColor(type: ObjectiveType) {
  switch (type) {
    case "STAGE ONE":
      return "orange";
    case "STAGE TWO":
      return "royalblue";
  }
  return "var(--foreground-color)";
}

// Each selected objective is one row of the grid: the objective, then a cell
// per faction. The stage is shown by the objective's colour and tag.
export default function ObjectiveGridSection({
  type,
  selectedObjectives,
}: {
  type: ObjectiveType;
  selectedObjectives: Objective[];
  startColumn?: number;
}) {
  const intl = useIntl();
  const orderedFactionIds = useOrderedFactionIds("ALLIANCE");

  const color = getObjectiveColor(type);
  const typeLabel = objectiveTypeString(type, intl);

  return (
    <>
      {selectedObjectives.map((objective) => {
        return (
          <ObjectiveColumn
            key={objective.id}
            objective={objective}
            orderedFactionIds={orderedFactionIds}
            color={color}
            typeLabel={typeLabel}
          />
        );
      })}
    </>
  );
}
