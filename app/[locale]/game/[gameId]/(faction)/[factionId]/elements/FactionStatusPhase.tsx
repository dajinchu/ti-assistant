import { CSSProperties, ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import Card from "../../../../../../../src/components/Card/Card";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import { useViewOnly } from "../../../../../../../src/context/dataHooks";
import {
  useObjective,
  useObjectives,
} from "../../../../../../../src/context/objectiveDataHooks";
import UndoSVG from "../../../../../../../src/icons/ui/Undo";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { useStatusScoring } from "./scoring";
import styles from "./Scoring.module.scss";

// A compact line for something already scored, with a way to take it back.
function ScoredRow({
  factionId,
  objectiveId,
}: {
  factionId: FactionId;
  objectiveId: ObjectiveId;
}) {
  const intl = useIntl();
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const objective = useObjective(objectiveId);
  const undoLabel = intl.formatMessage({
    id: "SHCcel",
    description: "Label on a button that takes back a choice.",
    defaultMessage: "Undo",
  });
  return (
    <div className={styles.Scored}>
      <span className={styles.ScoredText}>
        <FormattedMessage
          id="zP93Lx"
          description="Shows which objective the viewing player scored."
          defaultMessage="Scored: {objective}"
          values={{
            objective: <strong>{objective?.name ?? objectiveId}</strong>,
          }}
        />
      </span>
      <button
        className={styles.Undo}
        disabled={viewOnly}
        aria-label={undoLabel}
        title={undoLabel}
        onClick={() =>
          dataUpdate(Events.UnscoreObjectiveEvent(factionId, objectiveId))
        }
      >
        <UndoSVG />
      </button>
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <div className={styles.Heading}>{children}</div>;
}

// Status phase on the phone: score a public and a secret objective. Tapping
// scores at once; once scored the choice settles into a row with an undo.
export default function FactionStatusPhase({
  factionId,
}: {
  factionId: FactionId;
}) {
  const dataUpdate = useDataUpdate();
  const objectives = useObjectives();
  const viewOnly = useViewOnly();
  const { scoredPublic, scoredSecret, blocked } = useStatusScoring(factionId);

  const publics = Object.values(objectives).filter(
    (objective) =>
      objective.selected &&
      (objective.type === "STAGE ONE" || objective.type === "STAGE TWO") &&
      !(objective.scorers ?? []).includes(factionId),
  );
  const secrets = Object.values(objectives).filter(
    (objective) =>
      objective.type === "SECRET" &&
      !(objective.scorers ?? []).includes(factionId) &&
      objective.phase === "STATUS",
  );

  function score(objectiveId: ObjectiveId) {
    dataUpdate(Events.ScoreObjectiveEvent(factionId, objectiveId));
  }

  return (
    <Card
      label={
        <FormattedMessage
          id="WHJC8f"
          description="Text telling the players to score objectives."
          defaultMessage="Score Objectives"
        />
      }
      style={{ width: "100%" }}
    >
      <div className={styles.Scoring}>
        <Heading>
          <FormattedMessage
            id="Q5RisO"
            description="Heading above the public objectives a player can score."
            defaultMessage="Public"
          />
        </Heading>
        {scoredPublic ? (
          <ScoredRow factionId={factionId} objectiveId={scoredPublic} />
        ) : blocked ? (
          <div
            className={styles.Blocked}
            title="Cannot score Public Objectives"
          >
            <FormattedMessage
              id="aFq9Zr"
              description="Short label in place of the Public button when a player cannot score a public objective."
              defaultMessage="Cannot score"
            />
          </div>
        ) : publics.length === 0 ? (
          <div
            className={styles.Blocked}
            title="No unscored Public Objectives"
          >
            <FormattedMessage
              id="u0Xw3N"
              description="Short label in place of the Public button when a player has no public objective left to score."
              defaultMessage="None left"
            />
          </div>
        ) : (
          <div className={styles.Publics}>
            {publics.map((objective) => (
              <button
                key={objective.id}
                className={styles.ObjButton}
                style={
                  {
                    "--edge":
                      objective.type === "STAGE ONE" ? "orange" : "royalblue",
                  } as CSSProperties
                }
                disabled={viewOnly}
                onClick={() => score(objective.id)}
              >
                <span className={styles.ObjName}>{objective.name}</span>
                <span className={styles.ObjDesc}>
                  <FormattedDescription description={objective.description} />
                </span>
              </button>
            ))}
          </div>
        )}
        <Heading>
          <FormattedMessage
            id="CGZwXC"
            description="Heading above the secret objectives a player can score."
            defaultMessage="Secret"
          />
        </Heading>
        {scoredSecret ? (
          <ScoredRow factionId={factionId} objectiveId={scoredSecret} />
        ) : (
          <div className={styles.Secrets}>
            {secrets.map((objective) => (
              <button
                key={objective.id}
                className={styles.SecretRow}
                disabled={viewOnly}
                onClick={() => score(objective.id)}
              >
                {objective.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
