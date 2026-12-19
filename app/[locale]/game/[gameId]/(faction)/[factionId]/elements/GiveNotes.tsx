import { useState } from "react";
import { FormattedMessage } from "react-intl";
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
import {
  SheetFrame,
  SheetList,
} from "../../../../../../../src/components/PickerSheet/PickerSheet";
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
// player. Notes can change hands at any point and giving one is optional, so
// it's a key in the bottom dock, not a step in the turn. Giving Support
// scores it for them, as on the main screen.
// What this faction can still give; the dock shows GIVE only when there is
// something.
export function useCanGive(factionId: FactionId) {
  const options = useOptions();
  const support = useObjective(SUPPORT);
  const alliances = useAllFactionAlliances();
  const canGiveSupport = !!support && !supportReceiver(support, factionId);
  // Mahact's Alliance works differently and is handled on the main screen.
  const canGiveAlliance =
    options.expansions.includes("POK") &&
    factionId !== "Mahact Gene-Sorcerers" &&
    !allianceHolder(alliances, factionId);
  return { canGiveSupport, canGiveAlliance };
}

export default function GiveButton({ factionId }: { factionId: FactionId }) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const support = useObjective(SUPPORT);
  const alliances = useAllFactionAlliances();
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const { canGiveSupport, canGiveAlliance } = useCanGive(factionId);
  const [open, setOpen] = useState(false);
  // A pick that could be a give or a swap waits here for the choice.
  const [pending, setPending] = useState<FactionId>();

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
      label: <FactionLabel factionId={id} iconSize={28} />,
    }));
  }

  function close() {
    setOpen(false);
    setPending(undefined);
  }

  // Two gives; each scores for its receiver. Undo takes them back one at a time.
  function swap() {
    if (!pending) {
      return;
    }
    setSupportGiven(dataUpdate, support, factionId, pending);
    setSupportGiven(dataUpdate, support, pending, factionId);
    close();
  }

  function giveSupport(receiver: FactionId) {
    setSupportGiven(dataUpdate, support, factionId, receiver);
    close();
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

  const giveLabel = (
    <FormattedMessage
      id="SqrJ9W"
      description="Label on a button that hands a promissory note to the selected player."
      defaultMessage="Give"
    />
  );

  return (
    <>
      <button
        type="button"
        className={styles.GiveKey}
        onClick={() => setOpen(true)}
        disabled={viewOnly}
        aria-haspopup="dialog"
        data-part="give"
      >
        <PromissoryMenuSVG color="currentColor" />
        {giveLabel}
      </button>
      {open ? (
        <SheetFrame title={giveLabel} onClose={close}>
          <div className={styles.GiveSheet}>
            {canGiveSupport ? (
              <section>
                <h3 className={styles.GiveHead}>
                  <FormattedMessage
                    id="Objectives.Support for the Throne.Title"
                    description="Title of Objective: Support for the Throne"
                    defaultMessage="Support for the Throne"
                  />
                </h3>
                {pending ? (
                  <div className={styles.ConfirmRow}>
                    <FactionLabel factionId={pending} iconSize={24} />
                    <button
                      className={styles.Confirm}
                      disabled={viewOnly}
                      onClick={() => giveSupport(pending)}
                    >
                      {giveLabel}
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
                ) : (
                  <SheetList items={items("support")} onSelect={pickSupport} />
                )}
              </section>
            ) : null}
            {canGiveAlliance ? (
              <section>
                <h3 className={styles.GiveHead}>
                  <FormattedMessage
                    id="Promissories.Alliance.Title"
                    defaultMessage="{count, plural, one {Alliance} other {Alliances}}"
                    description="Title of Promissory: Alliance"
                    values={{ count: 1 }}
                  />
                </h3>
                <SheetList
                  items={items("alliance")}
                  onSelect={(id) => {
                    setAllianceGiven(dataUpdate, alliances, factionId, id);
                    close();
                  }}
                />
              </section>
            ) : null}
          </div>
        </SheetFrame>
      ) : null}
    </>
  );
}
