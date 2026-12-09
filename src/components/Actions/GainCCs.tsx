import { FormattedMessage } from "react-intl";
import {
  useCurrentTurn,
  useOptions,
  useViewOnly,
} from "../../context/dataHooks";
import { useFaction } from "../../context/factionDataHooks";
import { getGainedCCs } from "../../util/actionLog";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import NumberInput from "../NumberInput/NumberInput";
import styles from "./GainCCs.module.scss";

export default function GainCommandTokens({
  factionId,
  stepper = false,
  compact = false,
  caption = true,
}: {
  factionId: FactionId;
  // A minus / plus stepper with a big number, for the phone.
  stepper?: boolean;
  // Smaller stepper, for rows of players on the TV.
  compact?: boolean;
  caption?: boolean;
}) {
  const currentTurn = useCurrentTurn();
  const faction = useFaction(factionId);
  const dataUpdate = useDataUpdate();
  const options = useOptions();
  const viewOnly = useViewOnly();

  if (
    options.hide?.includes("COMMAND_COUNTERS") ||
    faction?.commandCounters == undefined
  ) {
    return null;
  }

  const gainedCCs = getGainedCCs(currentTurn, factionId);

  if (stepper) {
    const maxValue = 16 - faction.commandCounters + gainedCCs;
    const change = (value: number) =>
      dataUpdate(Events.ManualCCUpdateEvent(factionId, value - gainedCCs));
    return (
      <div className={`${styles.Stepper} ${compact ? styles.compact : ""}`}>
        <button
          aria-label="-1"
          disabled={viewOnly || gainedCCs <= 0}
          onClick={() => change(gainedCCs - 1)}
        >
          &minus;
        </button>
        <span className={styles.Count}>{gainedCCs}</span>
        <button
          aria-label="+1"
          disabled={viewOnly || gainedCCs >= maxValue}
          onClick={() => change(gainedCCs + 1)}
        >
          +
        </button>
        {caption ? (
          <span className={styles.Caption}>
            <FormattedMessage
              id="x+prCn"
              description="Tokens used to perform tactical and strategic actions."
              defaultMessage="Command Tokens"
            />
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flexRow" style={{ gap: "0.25rem" }}>
      <FormattedMessage
        id="t5fXQR"
        description="Text telling a player how many command tokens to gain."
        defaultMessage="Gain {count} command {count, plural, one {token} other {tokens}}"
        values={{
          count: (
            <NumberInput
              key={factionId}
              value={gainedCCs}
              onChange={(value) => {
                dataUpdate(
                  Events.ManualCCUpdateEvent(factionId, value - gainedCCs),
                );
              }}
              maxValue={16 - faction.commandCounters + gainedCCs}
              minValue={0}
              viewOnly={viewOnly}
            />
          ),
        }}
      />
    </div>
  );
}
