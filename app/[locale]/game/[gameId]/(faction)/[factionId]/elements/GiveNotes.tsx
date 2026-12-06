import { useState } from "react";
import { FormattedMessage } from "react-intl";
import Card from "../../../../../../../src/components/Card/Card";
import ObjectiveSymbol from "../../../../../../../src/components/ObjectiveSymbol/ObjectiveSymbol";
import PromissoryMenuSVG from "../../../../../../../src/icons/ui/PromissoryMenu";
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
// player. A card like the other turn sections; each note is a button that
// opens a faction picker. Giving Support scores it for them, as on the main
// screen.
//
// Off turn, `onlyTo` limits the receiver to the active player: a transaction
// with them is the one trade the rules allow during their turn.
export default function GiveNotes({
  factionId,
  onlyTo,
}: {
  factionId: FactionId;
  onlyTo?: FactionId;
}) {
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
    onlyTo !== "Mahact Gene-Sorcerers" &&
    !allianceHolder(alliances, factionId);

  if (!canGiveSupport && !canGiveAlliance) {
    return null;
  }

  const others = order.filter(
    (id) => id !== factionId && (!onlyTo || id === onlyTo),
  );
  const receivers =
    (open ?? (canGiveSupport ? "support" : "alliance")) === "alliance"
      ? others.filter((id) => id !== "Mahact Gene-Sorcerers")
      : others;

  function toggle(note: Note) {
    setPicked(undefined);
    setOpen(open === note ? undefined : note);
  }

  function close() {
    setOpen(undefined);
    setPicked(undefined);
  }

  // Both players still hold their Support for the Throne.
  const canSwapWith = (id: FactionId) =>
    open === "support" && !supportReceiver(support, id);

  // Two gives; each scores for its receiver. Undo takes them back one at a time.
  function swap() {
    if (!picked) {
      return;
    }
    setSupportGiven(dataUpdate, support, factionId, picked);
    setSupportGiven(dataUpdate, support, picked, factionId);
    close();
  }

  function give(receiver: FactionId) {
    if (open === "support") {
      setSupportGiven(dataUpdate, support, factionId, receiver);
    } else {
      setAllianceGiven(dataUpdate, alliances, factionId, receiver);
    }
    close();
  }

  // A plain give is one tap. When a swap is possible the pick waits for a choice.
  function pick(id: FactionId) {
    if (canSwapWith(id)) {
      setPicked(picked === id ? undefined : id);
    } else {
      give(id);
    }
  }

  return (
    <Card
      label={
        <FormattedMessage
          id="RjqqnF"
          description="Title of a section for handing a promissory note to another player."
          defaultMessage="Give Promissory Note"
        />
      }
      icon={
        <span className={styles.CardIcon}>
          <PromissoryMenuSVG color="currentColor" />
        </span>
      }
      style={{ width: "100%" }}
    >
      <div className={styles.GivePanel}>
        <div className={styles.NoteTabs}>
          {canGiveSupport ? (
            <button
              className={`${styles.NoteTab} ${open === "support" ? styles.open : ""}`}
              aria-expanded={open === "support"}
              disabled={viewOnly}
              onClick={() => toggle("support")}
            >
              <ObjectiveSymbol kind="SUPPORT" size={18} />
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
              aria-expanded={open === "alliance"}
              disabled={viewOnly}
              onClick={() => toggle("alliance")}
            >
              <ObjectiveSymbol kind="ALLIANCE" size={18} />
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
              onPick={pick}
            />
            {picked ? (
              <div className={styles.ConfirmRow}>
                <button
                  className={styles.Confirm}
                  disabled={viewOnly}
                  onClick={() => give(picked)}
                >
                  <FormattedMessage
                    id="SqrJ9W"
                    description="Label on a button that hands a promissory note to the selected player."
                    defaultMessage="Give"
                  />
                </button>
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
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </Card>
  );
}
