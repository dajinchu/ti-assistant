import { useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { computeRemainingVotes } from "../../../../../../../src/components/VoteBlock/VoteBlock";
import {
  useActionLog,
  useAgendas,
  useAttachments,
  useCurrentPhase,
  useLeaders,
  useOptions,
  usePlanets,
  useTechs,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useFactions } from "../../../../../../../src/context/factionDataHooks";
import {
  useGameState,
  usePhase,
} from "../../../../../../../src/context/stateDataHooks";
import CheckSVG from "../../../../../../../src/icons/ui/Check";
import PencilSVG from "../../../../../../../src/icons/ui/Pencil";
import InfluenceSVG from "../../../../../../../src/icons/planets/Influence";
import { getLogEntries } from "../../../../../../../src/util/actionLog";
import { getCurrentPhasePreviousLogEntries } from "../../../../../../../src/util/api/actionLog";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import styles from "./Influence.module.scss";

// Has this player sent a manual influence update since the agenda phase began?
// A 0 delta (the Confirm button) counts.
export function useInfluenceUpdated(factionId: FactionId) {
  const phaseLog = useCurrentPhase();
  return getLogEntries<ManualVoteUpdateData>(
    phaseLog,
    "MANUAL_VOTE_UPDATE",
  ).some((entry) => entry.data.event.faction === factionId);
}

// The influence the app will count for this player. Same function as the main
// screen, so both agree.
export function useInfluence(factionId: FactionId) {
  const actionLog = useActionLog();
  const agendas = useAgendas();
  const attachments = useAttachments();
  const factions = useFactions();
  const leaders = useLeaders();
  const options = useOptions();
  const planets = usePlanets();
  const state = useGameState();
  const techs = useTechs();
  const { influence } = computeRemainingVotes(
    factionId,
    factions,
    planets,
    attachments,
    agendas,
    options,
    state,
    getCurrentPhasePreviousLogEntries(actionLog),
    leaders,
    techs,
  );
  return {
    influence,
    adjustment: factions[factionId]?.availableVotes ?? 0,
    tracked: !options.hide?.includes("PLANETS"),
    representativeGovernment: !!agendas["Representative Government"]?.passed,
  };
}

// Whether the strip and card should ask this player for their influence.
export function useNeedsInfluence(factionId: FactionId) {
  const phase = usePhase();
  const { tracked, representativeGovernment } = useInfluence(factionId);
  const updated = useInfluenceUpdated(factionId);
  return (
    phase === "AGENDA" && !tracked && !representativeGovernment && !updated
  );
}

export default function InfluenceCard({ factionId }: { factionId: FactionId }) {
  const intl = useIntl();
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const [adjusting, setAdjusting] = useState(false);
  const { influence, adjustment, tracked, representativeGovernment } =
    useInfluence(factionId);
  const needed = useNeedsInfluence(factionId);

  if (representativeGovernment) {
    return null;
  }

  function change(delta: number) {
    dataUpdate(Events.ManualVoteUpdateEvent(factionId, delta));
  }
  const showControls = !tracked || adjusting;
  const lessLabel = intl.formatMessage({
    id: "MS3JUZ",
    description: "Label for a button that lowers a number by one.",
    defaultMessage: "Decrease",
  });
  const moreLabel = intl.formatMessage({
    id: "8v2LV4",
    description: "Label for a button that raises a number by one.",
    defaultMessage: "Increase",
  });

  const adjustLabel = intl.formatMessage({
    id: "4/2ahw",
    description: "Button that opens controls for correcting a number.",
    defaultMessage: "Adjust",
  });
  const doneLabel = intl.formatMessage({
    id: "O2CIDX",
    description: "Button that closes a set of controls.",
    defaultMessage: "Done",
  });

  return (
    <div
      className={`${styles.Card} ${needed ? styles.needed : ""}`}
      data-influence={needed ? "needed" : "set"}
    >
      <div className={styles.Head}>
        <span className={styles.Title}>
          <FormattedMessage
            id="2obI9U"
            description="Label for a card showing how much influence the viewing player has to vote with."
            defaultMessage="Your influence"
          />
        </span>
        {tracked ? (
          <span className={styles.Tools}>
            {adjustment !== 0 ? (
              <button
                className={styles.Small}
                disabled={viewOnly}
                onClick={() => change(0 - adjustment)}
              >
                <FormattedMessage
                  id="tcVfBA"
                  description="Button that clears a manual correction and goes back to the calculated value."
                  defaultMessage="Reset"
                />
              </button>
            ) : null}
            <button
              className={styles.Icon}
              aria-pressed={adjusting}
              aria-label={adjusting ? doneLabel : adjustLabel}
              title={adjusting ? doneLabel : adjustLabel}
              onClick={() => setAdjusting(!adjusting)}
            >
              {adjusting ? <CheckSVG /> : <PencilSVG />}
            </button>
          </span>
        ) : null}
      </div>
      <div className={styles.Body}>
        <div className={styles.Symbol}>
          <InfluenceSVG influence={influence} />
        </div>
        <span className={styles.Value}>
          {tracked && adjustment !== 0 ? (
            <span className={styles.Adjustment}>
              {adjustment > 0 ? "+" : "−"}
              {Math.abs(adjustment)}
            </span>
          ) : null}
        </span>
        {showControls ? (
          <span className={styles.Counter}>
            <button
              aria-label={lessLabel}
              disabled={viewOnly || influence <= 0}
              onClick={() => change(-1)}
            >
              &minus;
            </button>
            <button
              aria-label={moreLabel}
              disabled={viewOnly || influence >= 99}
              onClick={() => change(1)}
            >
              +
            </button>
          </span>
        ) : null}
      </div>
      {needed ? (
        <button
          className={styles.Confirm}
          disabled={viewOnly}
          onClick={() => change(0)}
        >
          <FormattedMessage
            id="qvYmsr"
            description="Button confirming the shown influence is correct. Includes the number."
            defaultMessage="Confirm {influence}"
            values={{ influence }}
          />
        </button>
      ) : null}
    </div>
  );
}
