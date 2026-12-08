import { PropsWithChildren } from "react";
import { FormattedMessage } from "react-intl";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import SpeakerToken from "../../../../../../../src/components/SpeakerToken/SpeakerToken";
import { useSpeaker } from "../../../../../../../src/context/stateDataHooks";
import { useOptions } from "../../../../../../../src/context/dataHooks";
import {
  useFaction,
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import styles from "./SetupPhase.module.scss";
import { factionHasPendingChoices } from "./setupStatus";

export default function SetupFactionCard({
  factionId,
  showReady,
  children,
}: PropsWithChildren<{ factionId: FactionId; showReady?: boolean }>) {
  const faction = useFaction(factionId);
  const options = useOptions();
  const colors = useFactionColors(factionId);
  const names = useFactionDisplayNameObject(factionId);
  const isSpeaker = useSpeaker() === factionId;

  const ready =
    showReady && !!faction && !factionHasPendingChoices(faction, options);

  return (
    <div
      className={styles.FactionCard}
      style={{ borderLeftColor: colors.color }}
    >
      <div className={styles.FactionCardHeader}>
        <FactionIcon factionId={factionId} size={32} />
        <div className={styles.FactionCardNames}>
          <div
            className={styles.FactionCardName}
            style={{ color: colors.color }}
          >
            {names.name}
          </div>
          <div className={styles.FactionCardPlayerRow}>
            <span className={styles.FactionCardPlayer}>{names.playerName}</span>
            {ready ? (
              <span className={styles.Ready}>
                <FormattedMessage
                  id="x0uDyH"
                  description="Status of a leader that is ready to be used."
                  defaultMessage="Ready"
                />
              </span>
            ) : null}
          </div>
        </div>
        {isSpeaker ? (
          <span className={styles.Speaker}>
            <SpeakerToken height={20} />
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}
