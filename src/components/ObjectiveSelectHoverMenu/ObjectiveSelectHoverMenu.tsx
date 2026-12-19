import { CSSProperties, ReactNode } from "react";
import { useViewOnly } from "../../context/dataHooks";
import { PickerSheet } from "../PickerSheet/PickerSheet";

interface ObjectiveSelectHoverMenuProps {
  action: (objectiveId: ObjectiveId) => void;
  fontSize?: string;
  label: ReactNode;
  objectives: Objective[];
  perColumn?: number;
  buttonStyle?: CSSProperties;
}

// The order objective pickers list their choices in.
export function sortObjectivesByName(objectives: Objective[]) {
  return [...objectives].sort((a, b) => {
    if (a.name > b.name) {
      return 1;
    }
    return -1;
  });
}

// Objectives have descriptions, so the choice opens the picker sheet on every
// screen.
export default function ObjectiveSelectHoverMenu({
  action,
  label,
  objectives,
}: ObjectiveSelectHoverMenuProps) {
  const viewOnly = useViewOnly();

  return (
    <PickerSheet
      label={label}
      items={sortObjectivesByName(objectives).map((objective) => ({
        id: objective.id,
        label: objective.name,
        secondary: objective.description,
      }))}
      onSelect={action}
      disabled={viewOnly}
    />
  );
}
