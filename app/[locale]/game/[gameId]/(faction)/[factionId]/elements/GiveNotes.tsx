import { useState } from "react";
import { FormattedMessage } from "react-intl";
import {
  useOptions,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useAllFactionAlliances } from "../../../../../../../src/context/factionDataHooks";
import { useCompleteOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import { useObjective } from "../../../../../../../src/context/objectiveDataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import FactionChoices from "./FactionChoices";
import styles from "./Give.module.scss";
import {
  SUPPORT,
  allianceHolder,
  setAllianceGiven,
  setSupportGiven,
  supportReceiver,
} from "./notes";

type Note = "support" | "alliance";

// On your turn: hand your Support for the Throne and Alliance to another
// player. Giving Support scores it for them, same as on the main screen.
export default function GiveNotes({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const options = useOptions();
  const support = useObjective(SUPPORT);
  const alliances = useAllFactionAlliances();
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const [open, setOpen] = useState<Note>();
  const [picked, setPicked] = useState<FactionId>();

  const canGiveSupport = !!support && !supportReceiver(support, factionId);
  // Mahact's Alliance works differently and is handled on the main screen.
  const canGiveAlliance =
    options.expansions.includes("POK") &&
    factionId !== "Mahact Gene-Sorcerers" &&
    !allianceHolder(alliances, factionId);

  if (!canGiveSupport && !canGiveAlliance) {
    return null;
  }

  const others = order.filter((id) => id !== factionId);
  const receivers =
    open === "alliance"
      ? others.filter((id) => id !== "Mahact Gene-Sorcerers")
      : others;

  function toggle(note: Note) {
    setPicked(undefined);
    setOpen(open === note ? undefined : note);
  }

  // Both players still hold their Support for the Throne.
  const canSwap =
    open === "support" && !!picked && !supportReceiver(support, picked);

  // Two gives; each scores for its receiver. Undo takes them back one at a time.
  function swap() {
    if (!picked) {
      return;
    }
    setSupportGiven(dataUpdate, support, factionId, picked);
    setSupportGiven(dataUpdate, support, picked, factionId);
    setOpen(undefined);
    setPicked(undefined);
  }

  function give() {
    if (!picked || !open) {
      return;
    }
    if (open === "support") {
      setSupportGiven(dataUpdate, support, factionId, picked);
    } else {
      setAllianceGiven(dataUpdate, alliances, factionId, picked);
    }
    setOpen(undefined);
    setPicked(undefined);
  }

  return (
    <div className={styles.GiveCard}>
      <div className={styles.GiveHead}>
        <h3 className={styles.GiveTitle}>
          <FormattedMessage
            id="aNTmiy"
            description="Title of a section for handing a promissory note to another player."
            defaultMessage="Give"
          />
        </h3>
      </div>
      <div className={styles.NoteTabs}>
        {canGiveSupport ? (
          <button
            className={`${styles.NoteTab} ${open === "support" ? styles.open : ""}`}
            aria-pressed={open === "support"}
            disabled={viewOnly}
            onClick={() => toggle("support")}
          >
            <FormattedMessage
              id="Objectives.Support for the Throne.Title"
              description="Title of Objective: Support for the Throne"
              defaultMessage="Support for the Throne"
            />
          </button>
        ) : null}
        {canGiveAlliance ? (
          <button
            className={`${styles.NoteTab} ${open === "alliance" ? styles.open : ""}`}
            aria-pressed={open === "alliance"}
            disabled={viewOnly}
            onClick={() => toggle("alliance")}
          >
            <FormattedMessage
              id="Promissories.Alliance.Title"
              defaultMessage="{count, plural, one {Alliance} other {Alliances}}"
              description="Title of Promissory: Alliance"
              values={{ count: 1 }}
            />
          </button>
        ) : null}
      </div>
      {open ? (
        <>
          <FactionChoices
            factions={receivers}
            picked={picked}
            onPick={setPicked}
          />
          <div className={styles.ConfirmRow}>
            <button
              className={styles.Confirm}
              disabled={!picked || viewOnly}
              onClick={give}
            >
              <FormattedMessage
                id="SqrJ9W"
                description="Label on a button that hands a promissory note to the selected player."
                defaultMessage="Give"
              />
            </button>
            {canSwap ? (
              <button
                className={styles.Confirm}
                disabled={viewOnly}
                onClick={swap}
              >
                <FormattedMessage
                  id="wvc728"
                  defaultMessage="Swap"
                  description="Label on a button that trades promissory notes with the selected player."
                />
              </button>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
