import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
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
import NeonWindow from "./NeonWindow";
import styles from "./OffTurn.module.scss";

function Opponent({ factionId }: { factionId: FactionId }) {
  return <FactionLabel factionId={factionId} iconSize={24} />;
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
    <NeonWindow
      color="var(--neon-pink)"
      label={<CombatTypeName type={combat.type} />}
    >
      <div className={styles.Versus}>
        <Side factionId={combat.attacker} mine={attacking} attack />
        <span className={styles.Vs}>
          <FormattedMessage
            id="neonVersus"
            description="Between the two sides of a combat: versus."
            defaultMessage="VS"
          />
        </span>
        <Side factionId={combat.defender} mine={!attacking} />
      </div>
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
      <button
        className={styles.HelperButton}
        onClick={() => openModal(<CombatHelper />)}
      >
        <FormattedMessage
          id="ajKJpO"
          description="Text on a button that opens the combat helper."
          defaultMessage="Combat Helper"
        />
      </button>
    </NeonWindow>
  );
}

// One side of the combat: its emblem over ATTACK / DEFEND.
function Side({
  factionId,
  mine,
  attack = false,
}: {
  factionId: FactionId;
  mine: boolean;
  attack?: boolean;
}) {
  return (
    <span className={`${styles.Side} ${mine ? styles.mine : ""}`}>
      <FactionIcon factionId={factionId} size={44} />
      <span className={attack ? styles.Attack : styles.Defend}>
        {attack ? (
          <FormattedMessage
            id="neonAttack"
            description="Label under the attacker's emblem in a combat."
            defaultMessage="Attack"
          />
        ) : (
          <FormattedMessage
            id="neonDefend"
            description="Label under the defender's emblem in a combat."
            defaultMessage="Defend"
          />
        )}
      </span>
    </span>
  );
}
