import { CSSProperties, use } from "react";
import { FormattedMessage } from "react-intl";
import CombatHelper from "../../../../../../../src/components/CombatHelper/CombatHelper";
import { CombatTypeName } from "../../../../../../../src/components/CombatSection/CombatSection";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import { ModalContext } from "../../../../../../../src/context/contexts";
import { useActiveCombat } from "../../../../../../../src/context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import styles from "./OffTurn.module.scss";

function Opponent({ factionId }: { factionId: FactionId }) {
  const names = useFactionDisplayNameObject(factionId);
  const colors = useFactionColors(factionId);
  return (
    <span className={styles.With}>
      <FactionIcon factionId={factionId} size={24} />
      <span style={{ color: colors.color }}>{names.shortName}</span>
    </span>
  );
}

// When the viewer is in the active combat: what kind, against whom, and a
// button back into the combat helper (it opens by itself once, then can be
// closed).
export default function CombatBanner({ factionId }: { factionId: FactionId }) {
  const combat = useActiveCombat();
  const { openModal } = use(ModalContext);

  if (!combat) {
    return null;
  }
  const attacking = combat.attacker === factionId;
  if (!attacking && combat.defender !== factionId) {
    return null;
  }
  const opponent = attacking ? combat.defender : combat.attacker;
  const faction = <Opponent factionId={opponent} />;

  return (
    <div className={styles.Combat}>
      <div className={styles.CombatText}>
        <span className={styles.CombatType}>
          <CombatTypeName type={combat.type} />
        </span>
        <span className={styles.CombatLine}>
          {attacking ? (
            <FormattedMessage
              id="GLSbgH"
              description="Shows the viewing player is the attacker in the current combat."
              defaultMessage="Attacking {faction}"
              values={{ faction }}
            />
          ) : (
            <FormattedMessage
              id="opWnkD"
              description="Shows the viewing player is the defender in the current combat."
              defaultMessage="Defending against {faction}"
              values={{ faction }}
            />
          )}
        </span>
      </div>
      <button onClick={() => openModal(<CombatHelper />)}>
        <FormattedMessage
          id="ajKJpO"
          description="Text on a button that opens the combat helper."
          defaultMessage="Combat Helper"
        />
      </button>
    </div>
  );
}
