import { use } from "react";
import { FormattedMessage } from "react-intl";
import { ModalContext } from "../../../context/contexts";
import { useViewOnly } from "../../../context/dataHooks";
import {
  useObjectives,
  useObjectivesOfType,
} from "../../../context/objectiveDataHooks";
import ObjectivesMenuSVG from "../../../icons/ui/ObjectivesMenu";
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
}: {
  orderedFactionIds: FactionId[];
  startingColumn?: number;
}) {
  const secretObjectives = useObjectivesOfType("SECRET");
  const { openModal } = use(ModalContext);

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
      <GridHeader color="red">
        <div className={styles.secretsLabel}>
          <div className={styles.secretsIcon}>
            <ObjectivesMenuSVG borderColor="red" />
          </div>
          <FormattedMessage
            id="QrrIrN"
            description="The title of secret objectives."
            defaultMessage="Secrets"
          />
        </div>
      </GridHeader>
      {orderedFactionIds.map((factionId) => {
        const factionSecrets = secretsByFaction[factionId] ?? [];
        let opacity = 1;
        switch (factionSecrets.length) {
          case 0:
            opacity = 0.2;
            break;
          case 1:
            opacity = 0.7;
            break;
          case 2:
            opacity = 0.85;
            break;
          case 3:
            opacity = 1;
            break;
        }
        return (
          <div
            key={factionId}
            className={styles.countCell}
            style={{ opacity: opacity }}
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
            {factionSecrets.length}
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
