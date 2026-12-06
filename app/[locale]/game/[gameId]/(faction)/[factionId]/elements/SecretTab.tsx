import { CSSProperties, ReactNode, useState } from "react";
import { FormattedMessage } from "react-intl";
import styles from "./Lists.module.scss";
import ObjectiveRow from "../../../../../../../src/components/ObjectiveRow/ObjectiveRow";
import { useObjectives } from "../../../../../../../src/context/objectiveDataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { rem } from "../../../../../../../src/util/util";

function sortObjectivesByName(objectives: Objective[]) {
  objectives.sort((a, b) => {
    if (a.name > b.name) {
      return 1;
    }
    return -1;
  });
}

function objectiveEdge(type: ObjectiveType) {
  switch (type) {
    case "STAGE ONE":
      return "orange";
    case "STAGE TWO":
      return "royalblue";
    case "SECRET":
      return "red";
  }
  return "var(--foreground-color)";
}

function ObjectiveCard({
  objective,
  children,
}: {
  objective: Objective;
  children: ReactNode;
}) {
  return (
    <div
      className={styles.Card}
      style={{ "--edge": objectiveEdge(objective.type) } as CSSProperties}
    >
      {children}
    </div>
  );
}

export function SecretTab({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const objectives = useObjectives();

  const [editMode, setEditMode] = useState(false);

  const secretObjectives = Object.values(objectives).filter((obj) => {
    return obj.type === "SECRET";
  });
  sortObjectivesByName(secretObjectives);

  function toggleEditMode() {
    setEditMode(!editMode);
  }

  function scoreObj(objectiveId: ObjectiveId, add: boolean) {
    if (add) {
      dataUpdate(Events.ScoreObjectiveEvent(factionId, objectiveId));
    } else {
      dataUpdate(Events.UnscoreObjectiveEvent(factionId, objectiveId));
    }
  }

  const factionSecrets = new Set<Objective>();
  for (const objective of secretObjectives) {
    if (!editMode) {
      if (
        (objective.factions ?? []).includes(factionId) ||
        (objective.scorers ?? []).includes(factionId)
      ) {
        factionSecrets.add(objective);
      }
    } else {
      if (
        !(objective.factions ?? []).includes(factionId) &&
        !(objective.scorers ?? []).includes(factionId)
      ) {
        factionSecrets.add(objective);
      }
    }
  }

  const maxHeight = `calc(100dvh - ${rem(450)})`;

  function editModeButton(objs: Set<Objective>) {
    if (editMode) {
      return <button onClick={toggleEditMode}>Done</button>;
    }
    // It's possible for 5 secret objectives to be scored by a player.
    // 3 normally, 1 from Obsidian, and 1 from Classified Document Leaks.
    if (objs.size <= 4) {
      return (
        <div className="flexColumn" style={{ gap: rem(4) }}>
          <button onClick={toggleEditMode}>
            <FormattedMessage
              id="zlpl9F"
              description="Message telling a player to score a secret objective."
              defaultMessage="Score Secret Objective"
            />
          </button>
        </div>
      );
    }
    return null;
  }

  return (
    <div>
      <div>
        {factionSecrets.size !== 0 ? (
          <div className={styles.Cards}>
            {Array.from(factionSecrets).map((obj) => {
              return (
                <ObjectiveCard key={obj.id} objective={obj}>
                  <ObjectiveRow
                    showDescription
                    factionId={factionId}
                    objectiveId={obj.id}
                    scoreObjective={scoreObj}
                  />
                </ObjectiveCard>
              );
            })}
          </div>
        ) : null}
        <div className="flexRow" style={{ padding: rem(4) }}>
          {editModeButton(factionSecrets)}
        </div>
      </div>
    </div>
  );
}

