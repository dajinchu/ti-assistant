import { FormattedMessage } from "react-intl";
import FactionChips from "../../../../../../../../src/components/FactionChips/FactionChips";
import LabeledLine from "../../../../../../../../src/components/LabeledLine/LabeledLine";
import { Optional } from "../../../../../../../../src/util/types/types";
import {
  useCurrentTurn,
  useViewOnly,
} from "../../../../../../../../src/context/dataHooks";
import { useOrderedFactionIds } from "../../../../../../../../src/context/gameDataHooks";
import { useSpeaker } from "../../../../../../../../src/context/stateDataHooks";
import { getNewSpeakerEventFromLog } from "../../../../../../../../src/util/api/data";
import { useDataUpdate } from "../../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../../src/util/api/events";
import { rem } from "../../../../../../../../src/util/util";

const Politics = {
  Primary,
};

export default Politics;

function Primary() {
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const mapOrderedFactionIds = useOrderedFactionIds("MAP");
  const newSpeakerEvent = getNewSpeakerEventFromLog(currentTurn);
  const speaker = useSpeaker();
  const viewOnly = useViewOnly();

  const onSelect = (factionId: Optional<FactionId>) => {
    if (factionId) {
      dataUpdate(Events.SetSpeakerEvent(factionId));
    } else {
      if (!newSpeakerEvent?.prevSpeaker) {
        return;
      }
      dataUpdate(Events.SetSpeakerEvent(newSpeakerEvent.prevSpeaker));
    }
  };
  const currentSpeaker = newSpeakerEvent?.prevSpeaker
    ? newSpeakerEvent.prevSpeaker
    : speaker;
  const invalid = [currentSpeaker];

  return (
    <div className="flexColumn" style={{ width: "100%", gap: rem(6) }}>
      <LabeledLine
        leftLabel={
          <FormattedMessage
            id="pTiYPm"
            description="Label for a selector selecting a new speaker."
            defaultMessage="New Speaker"
          />
        }
      />
      <FactionChips
        factions={mapOrderedFactionIds}
        selected={newSpeakerEvent?.newSpeaker}
        invalid={invalid}
        notes={{
          [currentSpeaker]: (
            <FormattedMessage
              id="knjCH0"
              description="The title of the player that has the Speaker token."
              defaultMessage="Speaker"
            />
          ),
        }}
        onSelect={onSelect}
        viewOnly={viewOnly}
      />
    </div>
  );
}
