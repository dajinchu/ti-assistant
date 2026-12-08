import { useMemo } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import ObjectiveCard from "../../../../../../../src/components/ObjectiveRow/ObjectiveCard";
import ObjectiveSelectHoverMenu from "../../../../../../../src/components/ObjectiveSelectHoverMenu/ObjectiveSelectHoverMenu";
import { useLogEntries } from "../../../../../../../src/context/dataHooks";
import { useObjectives } from "../../../../../../../src/context/objectiveDataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { objectiveTypeString } from "../../../../../../../src/util/strings";
import styles from "./SetupPhase.module.scss";

const NUM_SLOTS = 2;

export default function StageOneObjectives() {
  const dataUpdate = useDataUpdate();
  const intl = useIntl();
  const objectives = useObjectives();
  const revealedObjectives = useLogEntries<RevealObjectiveData>(
    "REVEAL_OBJECTIVE",
  ).map((entry) => entry.data.event.objective);

  const availableObjectives = useMemo(() => {
    return Object.values(objectives).filter((objective) => {
      return (
        objective.type === "STAGE ONE" &&
        !revealedObjectives.includes(objective.id)
      );
    });
  }, [revealedObjectives, objectives]);

  const numSlots = Math.max(NUM_SLOTS, revealedObjectives.length);

  return (
    <Conditional appSection="OBJECTIVES">
      <div className={styles.Section}>
        <h3 className={styles.SectionTitle}>
          {objectiveTypeString("STAGE ONE", intl)}{" "}
          <FormattedMessage
            id="5Bl4Ek"
            description="Cards that define how to score victory points."
            defaultMessage="Objectives"
          />
        </h3>
        <div className={styles.ObjectiveSlots}>
          {Array.from({ length: numSlots }).map((_, index) => {
            const objectiveId = revealedObjectives[index];
            return objectiveId ? (
              <div key={objectiveId} className={styles.ObjectiveSlotFilled}>
                <ObjectiveCard
                  objectiveId={objectiveId}
                  descriptionLines={1}
                  removeObjective={() => {
                    dataUpdate(Events.HideObjectiveEvent(objectiveId));
                  }}
                />
              </div>
            ) : (
              <div
                key={`empty-${index}`}
                className={styles.ObjectiveSlotEmpty}
              />
            );
          })}
          {revealedObjectives.length < NUM_SLOTS ? (
            <div className={styles.NeedsButton}>
              <ObjectiveSelectHoverMenu
                action={(objectiveId) =>
                  dataUpdate(Events.RevealObjectiveEvent(objectiveId))
                }
                label={
                  <FormattedMessage
                    id="6L07nG"
                    description="Text telling the user to reveal an objective."
                    defaultMessage="Reveal Objective"
                  />
                }
                objectives={availableObjectives}
              />
            </div>
          ) : null}
        </div>
      </div>
    </Conditional>
  );
}
