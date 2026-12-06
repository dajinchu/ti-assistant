import { FormattedMessage, useIntl } from "react-intl";
import LabeledDiv from "../../../../../../../src/components/LabeledDiv/LabeledDiv";
import ObjectiveRow from "../../../../../../../src/components/ObjectiveRow/ObjectiveRow";
import {
  useCurrentTurn,
  usePlanets,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useFaction } from "../../../../../../../src/context/factionDataHooks";
import { useObjectives } from "../../../../../../../src/context/objectiveDataHooks";
import { useRound } from "../../../../../../../src/context/stateDataHooks";
import { ClientOnlyHoverMenu } from "../../../../../../../src/HoverMenu";
import { SelectableRow } from "../../../../../../../src/SelectableRow";
import {
  getLogEntries,
  getScoredObjectives,
} from "../../../../../../../src/util/actionLog";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { objectiveTypeString } from "../../../../../../../src/util/strings";
import { rem } from "../../../../../../../src/util/util";

export default function FactionStatusPhase({
  factionId,
}: {
  factionId: FactionId;
}) {
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const faction = useFaction(factionId);
  const intl = useIntl();
  const objectives = useObjectives();
  const planets = usePlanets();
  const round = useRound();
  const viewOnly = useViewOnly();

  const type: ObjectiveType = round < 4 ? "STAGE ONE" : "STAGE TWO";
  const availableObjectives = Object.values(objectives).filter((objective) => {
    return (
      objective.selected &&
      (objective.type === "STAGE ONE" || objective.type === "STAGE TWO") &&
      !(objective.scorers ?? []).includes(factionId)
    );
  });
  const canScoreObjectives = Object.values(planets ?? {}).reduce(
    (canScore, planet) => {
      if (factionId === "Clan of Saar") {
        return true;
      }
      let planetFaction = factionId;
      if (factionId === "Council Keleres") {
        planetFaction = faction?.startswith?.faction ?? planetFaction;
      }
      if (
        planet.home &&
        planet.faction === planetFaction &&
        planet.owner !== factionId
      ) {
        return false;
      }
      return canScore;
    },
    true,
  );
  const secrets = Object.values(objectives).filter((objective) => {
    return (
      objective.type === "SECRET" &&
      !(objective.scorers ?? []).includes(factionId) &&
      objective.phase === "STATUS"
    );
  });
  const scoredObjectives = getScoredObjectives(currentTurn, factionId);
  const scoredPublics = scoredObjectives.filter((objectiveId) => {
    const objective = objectives[objectiveId];
    if (!objective) {
      return false;
    }
    return objective.type === "STAGE ONE" || objective.type === "STAGE TWO";
  });
  const scoredSecrets = scoredObjectives.filter((objectiveId) => {
    const objective = objectives[objectiveId];
    return objective?.type === "SECRET";
  });
  return (
    <>
      <div
        className="flexColumn"
        style={{
          padding: `0 ${rem(8)}`,
          flexWrap: "wrap",
          width: "100%",
          alignItems: "flex-start",
        }}
      >
        {scoredPublics[0] ? (
          <LabeledDiv
            label="SCORED PUBLIC"
            innerStyle={{ whiteSpace: "nowrap" }}
            blur
          >
            <SelectableRow
              itemId={scoredPublics[0]}
              removeItem={(objectiveId) =>
                dataUpdate(Events.UnscoreObjectiveEvent(factionId, objectiveId))
              }
              viewOnly={viewOnly}
            >
              {scoredPublics[0]}
            </SelectableRow>
          </LabeledDiv>
        ) : !canScoreObjectives ? (
          <FormattedMessage
            id="CoNZle"
            description="Message telling a player that they cannot score public objectives."
            defaultMessage="Cannot score Public Objectives"
          />
        ) : (
          <ClientOnlyHoverMenu
            label={
              <FormattedMessage
                id="73882v"
                description="Message telling a player to score a public objective."
                defaultMessage="Score Public Objective"
              />
            }
          >
            <div
              className="flexColumn"
              style={{
                whiteSpace: "nowrap",
                padding: rem(8),
                gap: rem(4),
                alignItems: "stretch",
              }}
            >
              {availableObjectives.length === 0 ? (
                <FormattedMessage
                  id="HQ3wv9"
                  description="Message telling a player that they have scored all objectives."
                  defaultMessage="No unscored Public Objectives"
                />
              ) : null}
              {availableObjectives.map((objective) => {
                return (
                  <button
                    key={objective.id}
                    onClick={() =>
                      dataUpdate(
                        Events.ScoreObjectiveEvent(factionId, objective.id),
                      )
                    }
                    disabled={viewOnly}
                  >
                    {objective.name}
                  </button>
                );
              })}
            </div>
          </ClientOnlyHoverMenu>
        )}
        {scoredSecrets[0] ? (
          <LabeledDiv
            label="SCORED SECRET"
            innerStyle={{ whiteSpace: "nowrap" }}
            blur
          >
            <SelectableRow
              itemId={scoredSecrets[0]}
              removeItem={(objectiveId) =>
                dataUpdate(Events.UnscoreObjectiveEvent(factionId, objectiveId))
              }
              viewOnly={viewOnly}
            >
              {scoredSecrets[0]}
            </SelectableRow>
          </LabeledDiv>
        ) : (
          <ClientOnlyHoverMenu
            label={
              <FormattedMessage
                id="zlpl9F"
                description="Message telling a player to score a secret objective."
                defaultMessage="Score Secret Objective"
              />
            }
          >
            <div
              className="flexRow"
              style={{
                display: "grid",
                gridAutoFlow: "column",
                gridTemplateRows: "repeat(9, auto)",
                justifyContent: "flex-start",
                whiteSpace: "nowrap",
                padding: rem(8),
                gap: rem(4),
                alignItems: "stretch",
                maxWidth: "85vw",
                overflowX: "auto",
              }}
            >
              {secrets.map((objective) => {
                return (
                  <button
                    key={objective.id}
                    style={{ writingMode: "horizontal-tb" }}
                    onClick={() =>
                      dataUpdate(
                        Events.ScoreObjectiveEvent(factionId, objective.id),
                      )
                    }
                    disabled={viewOnly}
                  >
                    {objective.name}
                  </button>
                );
              })}
            </div>
          </ClientOnlyHoverMenu>
        )}
      </div>
    </>
  );
}
