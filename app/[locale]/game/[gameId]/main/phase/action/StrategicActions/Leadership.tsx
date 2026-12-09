import GainCommandTokens from "../../../../../../../../src/components/Actions/GainCCs";
import Conditional from "../../../../../../../../src/components/Conditional/Conditional";
import FactionComponents from "../../../../../../../../src/components/FactionComponents/FactionComponents";
import LabeledDiv from "../../../../../../../../src/components/LabeledDiv/LabeledDiv";
import { useFactionColors } from "../../../../../../../../src/context/factionDataHooks";
import { useOrderedFactionIds } from "../../../../../../../../src/context/gameDataHooks";
import FactionLabel from "../../../../../../../../src/components/FactionLabel/FactionLabel";
import styles from "./Leadership.module.scss";

const Leadership = {
  Primary,
  Secondary,
  AllSecondaries,
};

export default Leadership;

function Primary({ factionId }: { factionId: FactionId }) {
  return (
    <Conditional appSection="COMMAND_COUNTERS">
      <GainCommandTokens factionId={factionId} stepper compact />
    </Conditional>
  );
}

function Secondary({
  factionId,
  bare,
}: {
  factionId: FactionId;
  // Without the faction's label box, for a player's own phone.
  bare?: boolean;
}) {
  const colors = useFactionColors(factionId);
  if (bare) {
    return (
      <Conditional appSection="COMMAND_COUNTERS">
        <GainCommandTokens factionId={factionId} stepper />
      </Conditional>
    );
  }
  return (
    <Conditional appSection="COMMAND_COUNTERS">
      <LabeledDiv
        label={<FactionComponents.Name factionId={factionId} />}
        color={colors.color}
        borderColor={colors.border}
        blur
      >
        <GainCommandTokens factionId={factionId} />
      </LabeledDiv>
    </Conditional>
  );
}

// TV: every other player in a grid, name and a token stepper each.
function AllSecondaries({ activeFactionId }: { activeFactionId: FactionId }) {
  const orderedFactionIds = useOrderedFactionIds("MAP");

  return (
    <Conditional appSection="COMMAND_COUNTERS">
      <div className={styles.Secondaries}>
        {orderedFactionIds.map((factionId) => {
          if (factionId === activeFactionId) {
            return null;
          }
          return (
            <div key={factionId} className={styles.SecondaryRow}>
              <FactionLabel factionId={factionId} short iconSize={24} />
              <GainCommandTokens
                factionId={factionId}
                stepper
                compact
                caption={false}
              />
            </div>
          );
        })}
      </div>
    </Conditional>
  );
}
