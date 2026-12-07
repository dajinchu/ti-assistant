import { CSSProperties } from "react";
import { FormattedMessage } from "react-intl";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import { useViewOnly } from "../../../../../../../src/context/dataHooks";
import { useGameData } from "../../../../../../../src/context/gameDataHooks";
import { useAllFactionColors } from "../../../../../../../src/context/factionDataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { computeVPs } from "../../../../../../../src/util/factions";
import styles from "./End.module.scss";

// Game over: whoever has the most points (ties shown together), then everyone's
// final score. Back to Game sends the same event as the main screen header.
export default function FactionEndPhase({
  factionId,
}: {
  factionId: FactionId;
}) {
  const data = useGameData();
  const colors = useAllFactionColors();
  const viewOnly = useViewOnly();
  const dataUpdate = useDataUpdate();

  const objectives = data.objectives ?? {};
  const scores = Object.values(data.factions)
    .map((faction) => ({
      id: faction.id,
      order: faction.order,
      vps: computeVPs(data.factions, faction.id, objectives),
    }))
    .sort((a, b) => b.vps - a.vps || a.order - b.order);
  const max = scores.length > 0 ? scores[0]!.vps : 0;
  const winners = scores.filter((score) => score.vps === max);

  return (
    <div className={styles.End}>
      <div className={styles.Winners}>
        <div className={styles.Title}>
          <FormattedMessage
            id="c4GmZu"
            description="Heading on the phone when the game is over, above the winners."
            defaultMessage="{count, plural, one {Winner} other {Winners}}"
            values={{ count: winners.length }}
          />
        </div>
        {winners.map((winner) => (
          <div
            key={winner.id}
            className={styles.Winner}
            style={{ "--fc": colors[winner.id]?.color } as CSSProperties}
          >
            <FactionLabel
              factionId={winner.id}
              iconSize={36}
              layout="stacked"
            />
            <span className={styles.BigNum}>{winner.vps}</span>
          </div>
        ))}
      </div>
      <div className={styles.Scores}>
        {scores.map((score) => (
          <div
            key={score.id}
            className={`${styles.Row} ${score.id === factionId ? styles.mine : ""}`}
            style={{ "--fc": colors[score.id]?.color } as CSSProperties}
          >
            <FactionLabel factionId={score.id} iconSize={26} />
            <span className={styles.Num}>{score.vps}</span>
          </div>
        ))}
      </div>
      {viewOnly ? null : (
        <button
          className="primary"
          style={{ fontSize: "1.25rem", padding: "0.6em 0.9em 0.6em 1.2em" }}
          onClick={() => dataUpdate(Events.ContinueGameEvent())}
        >
          <FormattedMessage
            id="7SZHCO"
            description="Text shown on a button that will return to the game."
            defaultMessage="Back to Game"
          />
        </button>
      )}
    </div>
  );
}
