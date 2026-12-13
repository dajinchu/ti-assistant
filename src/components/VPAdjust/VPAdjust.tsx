import { useIntl } from "react-intl";
import {
  useManualFactionVPs,
  useScoredFactionVPs,
} from "../../context/gameDataHooks";
import { useViewOnly } from "../../context/dataHooks";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import styles from "./VPAdjust.module.scss";

// Manual victory point correction for one faction. VPs are derived from what
// was scored; this is the quiet override, offered only on the main screen's
// Objectives page (never on a player's phone).
export default function VPAdjust({
  factionId,
  showLabel = false,
}: {
  factionId: FactionId;
  showLabel?: boolean;
}) {
  const intl = useIntl();
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const manualVPs = useManualFactionVPs(factionId);
  const scoredVPs = useScoredFactionVPs(factionId);

  if (viewOnly) {
    return null;
  }

  return (
    <span className={styles.VPAdjust}>
      {showLabel ? (
        <span className={styles.Label}>
          {intl.formatMessage({
            id: "n1UYRK",
            description:
              "Label for the small controls that manually correct a faction's victory points.",
            defaultMessage: "Adjust",
          })}
        </span>
      ) : null}
      <button
        className={styles.Step}
        disabled={manualVPs + scoredVPs <= 0}
        aria-label={intl.formatMessage({
          id: "6yQxgE",
          description: "Button that manually removes one victory point.",
          defaultMessage: "Remove one victory point",
        })}
        onClick={() => dataUpdate(Events.ManualVPUpdateEvent(factionId, -1))}
      >
        &minus;
      </button>
      <button
        className={styles.Step}
        aria-label={intl.formatMessage({
          id: "s4tpz+",
          description: "Button that manually adds one victory point.",
          defaultMessage: "Add one victory point",
        })}
        onClick={() => dataUpdate(Events.ManualVPUpdateEvent(factionId, 1))}
      >
        +
      </button>
    </span>
  );
}
