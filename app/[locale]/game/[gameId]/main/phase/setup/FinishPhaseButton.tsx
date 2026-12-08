import { Fragment } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import {
  useLogEntries,
  useOptions,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import {
  useFactions,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import { LockedButtons } from "../../../../../../../src/LockedButton";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { objectiveTypeString } from "../../../../../../../src/util/strings";
import { rem } from "../../../../../../../src/util/util";
import styles from "./SetupPhase.module.scss";
import { factionHasPendingChoices, setupPhaseComplete } from "./setupStatus";

function FactionNeeded({ factionId }: { factionId: FactionId }) {
  return <>{useFactionDisplayNameObject(factionId).shortName}</>;
}

export default function FinishPhaseButton({
  embedded,
}: {
  embedded?: boolean;
}) {
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const intl = useIntl();
  const options = useOptions();
  const viewOnly = useViewOnly();
  const revealedObjectives = useLogEntries<RevealObjectiveData>(
    "REVEAL_OBJECTIVE",
  ).map((entry) => entry.data.event.objective);

  const complete = setupPhaseComplete(factions, revealedObjectives, options);

  const pendingFactions = Object.values(factions)
    .filter((faction) => factionHasPendingChoices(faction, options))
    .map((faction) => faction.id);
  const numObjectivesLeft = options.hide?.includes("OBJECTIVES")
    ? 0
    : Math.max(0, 2 - revealedObjectives.length);

  const needed = [
    ...pendingFactions.map((factionId) => (
      <span key={factionId} className={styles.NeededFaction}>
        <FactionNeeded factionId={factionId} />
      </span>
    )),
    ...(numObjectivesLeft > 0
      ? [
          <span key="objectives">
            <FormattedMessage
              id="lDBTCO"
              description="Instruction telling the speaker to reveal objectives."
              defaultMessage="Reveal {count, number} {type} {count, plural, one {objective} other {objectives}}"
              values={{
                count: numObjectivesLeft,
                type: objectiveTypeString("STAGE ONE", intl),
              }}
            />
          </span>,
        ]
      : []),
  ];

  return (
    <div
      className={`flexColumn ${styles.Finish} ${embedded ? styles.Embedded : ""}`}
    >
      {!complete ? (
        <div className={styles.StillNeeded}>
          <FormattedMessage
            id="9bNtVq"
            description="Label before a list of what still has to be done before the game can start."
            defaultMessage="Still needed:"
          />{" "}
          {needed.map((item, index) => (
            <span key={index}>
              {item}
              {index < needed.length - 1 ? " \u00b7" : null}{" "}
            </span>
          ))}
        </div>
      ) : null}
      <LockedButtons
        unlocked={complete}
        buttons={[
          {
            className: "primary",
            text: intl.formatMessage({
              id: "lYD2yu",
              description: "Text on a button that will start a game.",
              defaultMessage: "Start Game",
            }),
            onClick: () => {
              dataUpdate(Events.AdvancePhaseEvent());
            },
            // Shrinks on phones so it stays on one line.
            style: {
              fontSize: `clamp(${rem(24)}, 7vw, ${rem(36)})`,
              whiteSpace: "nowrap",
            },
            primary: true,
          },
        ]}
        viewOnly={viewOnly}
      />
    </div>
  );
}
