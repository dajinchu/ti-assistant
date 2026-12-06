import { CSSProperties, use } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { SettingsContext } from "../../../context/contexts";
import { useOptions, useViewOnly } from "../../../context/dataHooks";
import { useAllFactionColors } from "../../../context/factionDataHooks";
import {
  useManualFactionVPs,
  useOrderedFactionIds,
  useScoredFactionVPs,
} from "../../../context/gameDataHooks";
import {
  useObjectiveRevealOrder,
  useObjectives,
} from "../../../context/objectiveDataHooks";
import { useDataUpdate } from "../../../util/api/dataUpdate";
import { Events } from "../../../util/api/events";
import { objectiveTypeString } from "../../../util/strings";
import { rem } from "../../../util/util";
import styles from "../ObjectivePanel.module.scss";
import { VPNumeral } from "../../../FactionSummary";
import VPAdjust from "../../VPAdjust/VPAdjust";
import Chip from "../../Chip/Chip";
import FactionComponents from "../../FactionComponents/FactionComponents";
import LabeledDiv from "../../LabeledDiv/LabeledDiv";
import ObjectiveSelectHoverMenu from "../../ObjectiveSelectHoverMenu/ObjectiveSelectHoverMenu";
import ObjectiveGridSection from "./ObjectiveGridSection";
import SecretSection from "./SecretsSection";
import ChipGroup from "../../Chip/ChipGroup";
import Card from "../../Card/Card";

function FactionVPNumeral({ factionId }: { factionId: FactionId }) {
  const manualVPs = useManualFactionVPs(factionId);
  const scoredVPs = useScoredFactionVPs(factionId);
  return (
    <div className={styles.factionVP}>
      <VPNumeral value={manualVPs + scoredVPs} size={30} />
      <VPAdjust factionId={factionId} />
    </div>
  );
}

export default function ObjectiveGrid({ asModal }: { asModal?: boolean }) {
  const dataUpdate = useDataUpdate();
  const intl = useIntl();
  const objectives = useObjectives();
  const options = useOptions();
  const orderedFactionIds = useOrderedFactionIds("ALLIANCE");
  const factionColors = useAllFactionColors();
  const revealOrder = useObjectiveRevealOrder();
  const viewOnly = useViewOnly();

  const { settings, updateSetting } = use(SettingsContext);

  const description = settings["display-objective-description"];

  const objectiveArray = Object.values(objectives);

  const stageOneObjectives: Objective[] = objectiveArray.filter(
    (obj) => obj.type === "STAGE ONE",
  );
  const stageTwoObjectives: Objective[] = objectiveArray.filter(
    (obj) => obj.type === "STAGE TWO",
  );
  const secretObjectives = objectiveArray.filter(
    (obj) => obj.type === "SECRET",
  );

  const secretsByFaction: Partial<Record<FactionId, Objective[]>> = {};
  for (const secret of secretObjectives) {
    for (const scorer of secret.scorers ?? []) {
      const faction = secretsByFaction[scorer] ?? [];
      faction.push(secret);
      secretsByFaction[scorer] = faction;
    }
  }

  const selectedStageOneObjectives = stageOneObjectives
    .filter((obj) => obj && obj.selected)
    .sort((a, b) => {
      const aRevealOrder = revealOrder[a.id];
      const bRevealOrder = revealOrder[b.id];
      if (!aRevealOrder && !bRevealOrder) {
        if (a.name > b.name) {
          return 1;
        }
        return -1;
      }
      if (!aRevealOrder) {
        return -1;
      }
      if (!bRevealOrder) {
        return 1;
      }
      if (aRevealOrder > bRevealOrder) {
        return 1;
      }
      return -1;
    });
  const remainingStageOneObjectives = stageOneObjectives.filter(
    (obj) => !obj.selected,
  );
  const selectedStageTwoObjectives = stageTwoObjectives
    .filter((obj) => obj && obj.selected)
    .sort((a, b) => {
      const aRevealOrder = revealOrder[a.id];
      const bRevealOrder = revealOrder[b.id];
      if (!aRevealOrder && !bRevealOrder) {
        if (a.name > b.name) {
          return 1;
        }
        return -1;
      }
      if (!aRevealOrder) {
        return -1;
      }
      if (!bRevealOrder) {
        return 1;
      }
      if (aRevealOrder > bRevealOrder) {
        return 1;
      }
      return -1;
    });
  const remainingStageTwoObjectives = stageTwoObjectives.filter(
    (obj) => !obj.selected,
  );
  const remainingSecretObjectives = secretObjectives.filter(
    (obj) => !obj.selected,
  );

  return (
    <div
      style={{
        position: "relative",
        display: "grid",
        rowGap: rem(4),
        justifyContent: "flex-start",
        alignItems: "flex-start",
        width: "100%",
        minHeight: 0,
        columnGap: rem(4),
        paddingTop: rem(28),
        gridAutoFlow: "row",
        gridTemplateColumns: `minmax(0, 1.6fr) repeat(${orderedFactionIds.length}, minmax(0, 1fr))`,
      }}
    >
      {/* TODO: Move to options menu */}
      <div
        className="flexRow"
        style={{
          fontSize: rem(12),
          position: "absolute",
          top: 0,
          right: 0,
          gap: rem(4),
        }}
      >
        <FormattedMessage
          id="Z66nNr"
          description="Label for group of things you can view."
          defaultMessage="View"
        />
        :
        <ChipGroup>
          <Chip
            toggleFn={() => {
              updateSetting("display-objective-description", false);
            }}
            selected={!description}
          >
            <FormattedMessage
              id="entq4x"
              description="Text on a button that will display titles."
              defaultMessage="Titles"
            />
          </Chip>
          <Chip
            toggleFn={() => {
              updateSetting("display-objective-description", true);
            }}
            selected={description}
          >
            <FormattedMessage
              id="e1q7sg"
              description="Text on a button that will display descriptions."
              defaultMessage="Descriptions"
            />
          </Chip>
        </ChipGroup>
      </div>
      {orderedFactionIds.map((name, index) => {
        return (
          <div
            key={name}
            className={styles.factionHeader}
            style={
              {
                "--fc": factionColors[name]?.color,
                "--fb": factionColors[name]?.border,
              } as CSSProperties
            }
          >
            {(options["game-variant"] ?? "normal").startsWith("alliance") &&
            index % 2 !== 0 ? (
              <div className={styles.allianceTag}>
                <FormattedMessage
                  id="Promissories.Alliance.Title"
                  defaultMessage="{count, plural, one {Alliance} other {Alliances}}"
                  description="Title of Promissory: Alliance"
                  values={{ count: 1 }}
                />
              </div>
            ) : null}
            <div className={styles.factionName}>
              <FactionComponents.Icon factionId={name} size={20} />
              <span>
                <FactionComponents.Name factionId={name} />
              </span>
            </div>
            <FactionVPNumeral factionId={name} />
          </div>
        );
      })}
      <div
        className="flexColumn"
        style={{
          gridColumn: "1 / 2",
          gridRow: "1 / 2",
          height: "100%",
          alignItems: "flex-start",
          justifyContent: "flex-end",
          width: "100%",
        }}
      >
        {viewOnly ? null : (
          <Card
            label={
              <FormattedMessage
                id="6L07nG"
                description="Text telling the user to reveal an objective."
                defaultMessage="Reveal Objective"
              />
            }
            style={{
              width: "min-content",
              gridRow: "1 / 2",
              fontSize: rem(14),
            }}
          >
            <div className="flexColumn" style={{ alignItems: "stretch" }}>
              <div className="flexRow">
                <ObjectiveSelectHoverMenu
                  action={(objectiveId) =>
                    dataUpdate(Events.RevealObjectiveEvent(objectiveId))
                  }
                  label={objectiveTypeString("STAGE ONE", intl)}
                  objectives={remainingStageOneObjectives}
                  fontSize={rem(14)}
                  buttonStyle={{ fontSize: rem(14) }}
                />
                <ObjectiveSelectHoverMenu
                  action={(objectiveId) =>
                    dataUpdate(Events.RevealObjectiveEvent(objectiveId))
                  }
                  label={objectiveTypeString("STAGE TWO", intl)}
                  objectives={remainingStageTwoObjectives}
                  fontSize={rem(14)}
                  buttonStyle={{ fontSize: rem(14) }}
                />
              </div>
              <ObjectiveSelectHoverMenu
                action={(objectiveId) =>
                  dataUpdate(Events.RevealObjectiveEvent(objectiveId))
                }
                label={"Secret (as Public)"}
                objectives={remainingSecretObjectives}
                fontSize={rem(14)}
                buttonStyle={{ fontSize: rem(14) }}
                perColumn={14}
              />
            </div>
          </Card>
        )}
      </div>
      <ObjectiveGridSection
        type="STAGE ONE"
        selectedObjectives={selectedStageOneObjectives}
        startColumn={2}
      />
      <ObjectiveGridSection
        type="STAGE TWO"
        selectedObjectives={selectedStageTwoObjectives}
        startColumn={2 + selectedStageOneObjectives.length}
      />
      <SecretSection
        orderedFactionIds={orderedFactionIds}
        startingColumn={
          2 +
          selectedStageOneObjectives.length +
          selectedStageTwoObjectives.length
        }
      />
    </div>
  );
}
