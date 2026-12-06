import { CSSProperties, use } from "react";
import { FormattedMessage } from "react-intl";
import { ModalContext } from "../../../context/contexts";
import { useViewOnly } from "../../../context/dataHooks";
import {
  useObjectives,
  useObjectivesOfType,
} from "../../../context/objectiveDataHooks";
import ObjectiveSymbol from "../../ObjectiveSymbol/ObjectiveSymbol";
import { useAllFactionColors } from "../../../context/factionDataHooks";
import { useDataUpdate } from "../../../util/api/dataUpdate";
import { Events } from "../../../util/api/events";
import { rem } from "../../../util/util";
import FactionComponents from "../../FactionComponents/FactionComponents";
import { ModalContent } from "../../Modal/Modal";
import ObjectiveRow from "../../ObjectiveRow/ObjectiveRow";
import ObjectiveSelectHoverMenu from "../../ObjectiveSelectHoverMenu/ObjectiveSelectHoverMenu";
import styles from "../ObjectivePanel.module.scss";
import GridHeader from "./GridHeader";
import ObjectiveCard from "../../ObjectiveRow/ObjectiveCard";

export default function SecretSection({
  orderedFactionIds,
  startColumn,
}: {
  orderedFactionIds: FactionId[];
  startColumn: number;
}) {
  const secretObjectives = useObjectivesOfType("SECRET");
  const { openModal } = use(ModalContext);
  const factionColors = useAllFactionColors();

  const secretsByFaction: Partial<Record<FactionId, Objective[]>> = {};
  for (const secret of Object.values(secretObjectives)) {
    for (const scorer of secret.scorers ?? []) {
      const faction = secretsByFaction[scorer] ?? [];
      faction.push(secret);
      secretsByFaction[scorer] = faction;
    }
  }

  return (
    <>
      <div
        className={styles.gDivider}
        style={{ gridColumn: startColumn, "--edge": "red" } as CSSProperties}
      />
      <div
        className={styles.gSection}
        style={
          { gridColumn: startColumn, "--edge": "red" } as CSSProperties
        }
      >
        <ObjectiveSymbol kind="SECRET" size={22} />
        <FormattedMessage
          id="QrrIrN"
          description="The title of secret objectives."
          defaultMessage="Secrets"
        />
      </div>
      <GridHeader color="red" column={startColumn}>
        <div className={styles.gSecretsIcon}>
          <ObjectiveSymbol kind="SECRET" size={40} />
        </div>
      </GridHeader>
      {orderedFactionIds.map((factionId, index) => {
        const factionSecrets = secretsByFaction[factionId] ?? [];
        const lit = factionSecrets.length > 0;
        return (
          <div
            key={factionId}
            className={`${styles.scoreCell} ${lit ? styles.scored : ""}`}
            style={
              {
                "--fc": factionColors[factionId]?.color,
                "--fb": factionColors[factionId]?.border,
                gridColumn: startColumn,
                gridRow: 3 + index,
                cursor: "pointer",
              } as CSSProperties
            }
            onClick={() => {
              openModal(
                <ModalContent
                  title={
                    <>
                      <FactionComponents.Name factionId={factionId} />{" "}
                      <FormattedMessage
                        id="QrrIrN"
                        description="The title of secret objectives."
                        defaultMessage="Secrets"
                      />
                    </>
                  }
                >
                  <SecretModalContent factionId={factionId} />
                </ModalContent>,
              );
            }}
          >
            <FactionComponents.Icon factionId={factionId} size="72%" />
            <span className={styles.gCount}>{factionSecrets.length}</span>
          </div>
        );
      })}
    </>
  );
}

function SecretModalContent({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const objectives = useObjectives();
  const viewOnly = useViewOnly();

  const secrets = Object.values(objectives ?? {}).filter(
    (objective) => objective.type === "SECRET",
  );

  const scoredSecrets = secrets.filter((secret) =>
    (secret.scorers ?? []).includes(factionId),
  );
  const availableSecrets = secrets
    .filter((secret) => (secret.scorers ?? []).length === 0)
    .sort((a, b) => {
      if (a.name > b.name) {
        return 1;
      }
      return -1;
    });

  return (
    <div
      className="flexColumn"
      style={{
        width: "100%",
        padding: rem(8),
        alignItems: "stretch",
      }}
    >
      {scoredSecrets.map((secret) => {
        return (
          <ObjectiveCard
            key={secret.name}
            objectiveId={secret.id}
            removeObjective={
              viewOnly
                ? undefined
                : () => {
                    dataUpdate(
                      Events.UnscoreObjectiveEvent(factionId, secret.id),
                    );
                  }
            }
          />
        );
      })}
      <div
        className="flexRow"
        style={{ width: "100%", justifyContent: "flex-start" }}
      >
        {scoredSecrets.length < 6 && !viewOnly ? (
          <ObjectiveSelectHoverMenu
            action={(objectiveId) =>
              dataUpdate(Events.ScoreObjectiveEvent(factionId, objectiveId))
            }
            fontSize={rem(14)}
            label={
              <FormattedMessage
                id="zlpl9F"
                defaultMessage="Score Secret Objective"
                description="Message telling a player to score a secret objective."
              />
            }
            objectives={availableSecrets}
            perColumn={10}
          />
        ) : null}
      </div>
    </div>
  );
}
