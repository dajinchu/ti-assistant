import React, {
  CSSProperties,
  use,
  useEffect,
  useRef,
  useState,
} from "react";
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

// The VP total doubles as the way into manual correction: click it to show the
// small − / + controls, click anywhere else to put them away. Keeps the column
// narrow so the grid can fit ten public objectives.
function FactionVPCell({
  factionId,
  row,
}: {
  factionId: FactionId;
  row: number;
}) {
  const manualVPs = useManualFactionVPs(factionId);
  const scoredVPs = useScoredFactionVPs(factionId);
  const viewOnly = useViewOnly();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    function close(event: PointerEvent | KeyboardEvent) {
      if (event instanceof KeyboardEvent) {
        if (event.key === "Escape") setOpen(false);
        return;
      }
      if (!ref.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const numeral = <VPNumeral value={manualVPs + scoredVPs} size={28} />;

  return (
    <div
      ref={ref}
      className={styles.gVP}
      style={{ gridColumn: 2, gridRow: row }}
    >
      {viewOnly ? (
        numeral
      ) : (
        <button
          className={styles.gVPButton}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {numeral}
        </button>
      )}
      {open ? (
        <div className={styles.gVPPopover}>
          <VPAdjust factionId={factionId} />
        </div>
      ) : null}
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

  const numStageOne = selectedStageOneObjectives.length;
  const numStageTwo = selectedStageTwoObjectives.length;
  const numFactions = orderedFactionIds.length;
  const stageOneCol = 3;
  const stageTwoCol = stageOneCol + numStageOne;
  const secretCol = stageTwoCol + numStageTwo;
  const firstFactionRow = 3;

  // Left to right: the faction and its points, then every revealed objective
  // (Stage I, then Stage II, each behind a divider), then secrets.
  return (
    <div
      className={styles.gGrid}
      style={{
        gridTemplateColumns: `minmax(10rem, 1.8fr) auto repeat(${
          numStageOne + numStageTwo + 1
        }, minmax(3.75rem, 1fr))`,
        gridTemplateRows: `auto auto repeat(${numFactions}, minmax(2.5rem, auto))`,
      }}
    >
      <div className={styles.gCorner}>
        {viewOnly ? null : (
          <Card
            label={
              <FormattedMessage
                id="6L07nG"
                description="Text telling the user to reveal an objective."
                defaultMessage="Reveal Objective"
              />
            }
            style={{ width: "100%", fontSize: rem(14) }}
          >
            <div className={styles.gReveal}>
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
        <div className={styles.gView}>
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
      </div>
      {orderedFactionIds.map((name, index) => {
        const row = firstFactionRow + index;
        return (
          <React.Fragment key={name}>
            <div
              className={styles.gFaction}
              style={
                {
                  gridColumn: 1,
                  gridRow: row,
                  "--fc": factionColors[name]?.color,
                  "--fb": factionColors[name]?.border,
                } as CSSProperties
              }
            >
              <FactionComponents.Icon factionId={name} size={22} />
              <span className={styles.gFactionName}>
                <FactionComponents.Name factionId={name} />
                {(options["game-variant"] ?? "normal").startsWith("alliance") &&
                index % 2 !== 0 ? (
                  <span className={styles.allianceTag}>
                    <FormattedMessage
                      id="Promissories.Alliance.Title"
                      defaultMessage="{count, plural, one {Alliance} other {Alliances}}"
                      description="Title of Promissory: Alliance"
                      values={{ count: 1 }}
                    />
                  </span>
                ) : null}
              </span>
            </div>
            <FactionVPCell factionId={name} row={row} />
          </React.Fragment>
        );
      })}
      <ObjectiveGridSection
        type="STAGE ONE"
        selectedObjectives={selectedStageOneObjectives}
        startColumn={stageOneCol}
      />
      <ObjectiveGridSection
        type="STAGE TWO"
        selectedObjectives={selectedStageTwoObjectives}
        startColumn={stageTwoCol}
      />
      <SecretSection
        orderedFactionIds={orderedFactionIds}
        startColumn={secretCol}
      />
    </div>
  );
}
