import { useState } from "react";
import { FormattedMessage } from "react-intl";
import Card from "../../../../../../../src/components/Card/Card";
import PromissoryMenuSVG from "../../../../../../../src/icons/ui/PromissoryMenu";
import {
  useOptions,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useAllFactionAlliances } from "../../../../../../../src/context/factionDataHooks";
import { useCompleteOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import { useObjective } from "../../../../../../../src/context/objectiveDataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import { PickerSheet } from "../../../../../../../src/components/PickerSheet/PickerSheet";
import { TacticalRow } from "../../../../../../../src/components/TacticalAction";
import tactical from "../../../../../../../src/components/TacticalAction.module.scss";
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
// opens the same faction sheet as Begin Combat. Giving Support scores it for them, as on the main
// screen.
export default function GiveNotes({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const options = useOptions();
  const support = useObjective(SUPPORT);
  const alliances = useAllFactionAlliances();
  const order = useCompleteOrderedFactionIds("SPEAKER");
  // A pick that could be a give or a swap waits here for the choice.
  const [pending, setPending] = useState<FactionId>();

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

  function items(note: Note) {
    const receivers =
      note === "alliance"
        ? others.filter((id) => id !== "Mahact Gene-Sorcerers")
        : others;
    return receivers.map((id) => ({
      id,
      label: <FactionLabel factionId={id} iconSize={32} layout="stacked" />,
    }));
  }

  // Two gives; each scores for its receiver. Undo takes them back one at a time.
  function swap() {
    if (!pending) {
      return;
    }
    setSupportGiven(dataUpdate, support, factionId, pending);
    setSupportGiven(dataUpdate, support, pending, factionId);
    setPending(undefined);
  }

  function giveSupport(receiver: FactionId) {
    setSupportGiven(dataUpdate, support, factionId, receiver);
    setPending(undefined);
  }

  // A plain give is one tap. When both still hold their Support for the
  // Throne, the pick waits for Give or Swap.
  function pickSupport(id: FactionId) {
    if (!supportReceiver(support, id)) {
      setPending(id);
    } else {
      giveSupport(id);
    }
  }

  const noteName = {
    support: (
      <FormattedMessage
        id="Objectives.Support for the Throne.Title"
        description="Title of Objective: Support for the Throne"
        defaultMessage="Support for the Throne"
      />
    ),
    alliance: (
      <FormattedMessage
        id="Promissories.Alliance.Title"
        defaultMessage="{count, plural, one {Alliance} other {Alliances}}"
        description="Title of Promissory: Alliance"
        values={{ count: 1 }}
      />
    ),
  };

  const giveLabel = (note: Note) => (
    <FormattedMessage
      id="/hdylX"
      description="Button that opens a list of players to give a promissory note to. {note} is the note's name."
      defaultMessage="Give {note}"
      values={{ note: noteName[note] }}
    />
  );

  // Its own panel of rows: notes can change hands at any point in the turn.
  return (
    <div className={tactical.Rows}>
      <TacticalRow icon={<PromissoryMenuSVG color="currentColor" />}>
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
                <PickerSheet
                  label={noteName.support}
                  triggerLabel={giveLabel("support")}
                  items={items("support")}
                  onSelect={pickSupport}
                  disabled={viewOnly}
                />
              ) : null}
              {canGiveAlliance ? (
                <PickerSheet
                  label={noteName.alliance}
                  triggerLabel={giveLabel("alliance")}
                  items={items("alliance")}
                  onSelect={(id) =>
                    setAllianceGiven(dataUpdate, alliances, factionId, id)
                  }
                  disabled={viewOnly}
                />
              ) : null}
            </div>
            {pending ? (
              <div className={styles.ConfirmRow}>
                <FactionLabel factionId={pending} iconSize={24} />
                <button
                  className={styles.Confirm}
                  disabled={viewOnly}
                  onClick={() => giveSupport(pending)}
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
          </div>
        </Card>
      </TacticalRow>
    </div>
  );
}
