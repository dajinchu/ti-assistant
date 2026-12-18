import { FormattedMessage } from "react-intl";
import {
  useAttachments,
  usePlanets,
} from "../../../../../../../../src/context/dataHooks";
import { usePhonePicker } from "../../../../../../../../src/components/PickerSheet/PickerSheet";
import { applyAllPlanetAttachments } from "../../../../../../../../src/util/planets";
import pickerStyles from "../ComponentPicker.module.scss";

export default function IndustrialInitiative({
  factionId,
}: {
  factionId: FactionId;
}) {
  const attachments = useAttachments();
  const planets = usePlanets();
  const phone = usePhonePicker();

  const updatedPlanets = applyAllPlanetAttachments(
    Object.values(planets),
    attachments,
  );

  const numIndustrialPlanets = updatedPlanets.filter(
    (planet) =>
      planet.owner === factionId && planet.types.includes("INDUSTRIAL"),
  ).length;

  // Phone: a row on a hairline (label, count), like the turn's other steps.
  if (phone) {
    return (
      <div className={pickerStyles.ResultRow}>
        <span className={pickerStyles.ResultLabel}>
          <FormattedMessage
            id="neonTradeGoodsGained"
            description="Phone, Industrial Initiative: label of the row showing how many trade goods the player gains."
            defaultMessage="Trade goods"
          />
        </span>
        <span className={pickerStyles.ResultCount}>+{numIndustrialPlanets}</span>
      </div>
    );
  }

  return (
    <FormattedMessage
      id="M0ywrk"
      description="Text telling a player how many Trade Goods to gain."
      defaultMessage="Gain {count} Trade {count, plural, =0 {Goods} one {Good} other {Goods}}"
      values={{ count: numIndustrialPlanets }}
    />
  );
}
