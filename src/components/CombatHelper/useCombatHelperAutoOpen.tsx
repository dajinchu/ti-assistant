import { use, useEffect } from "react";
import { ModalContext } from "../../context/contexts";
import { useActiveCombat, useCombats } from "../../context/dataHooks";
import CombatHelper from "./CombatHelper";

// Combats the window was already opened for on this device, keyed by how many
// combats have started. Never cleared: the log can flicker through "no
// combat" while it loads, which would open the window a second time.
const openedCombats = new Set<string>();
let startedOnThisDevice = false;

export function markCombatStartedOnThisDevice() {
  startedOnThisDevice = true;
}

// Opens the combat helper when a combat starts, on the device that started it
// and on the faction pages of both participants.
export function useCombatHelperAutoOpen(factionId?: FactionId) {
  const activeCombat = useActiveCombat();
  const combats = useCombats();
  const { openModal } = use(ModalContext);

  useEffect(() => {
    if (!activeCombat) {
      return;
    }
    const key = `${combats.length}-${activeCombat.type}-${activeCombat.attacker}-${activeCombat.defender}`;
    if (openedCombats.has(key)) {
      return;
    }
    const isParticipant =
      factionId === activeCombat.attacker ||
      factionId === activeCombat.defender;
    if (!isParticipant && !startedOnThisDevice) {
      return;
    }
    openedCombats.add(key);
    startedOnThisDevice = false;
    openModal(<CombatHelper />);
  }, [activeCombat, combats.length, factionId, openModal]);
}
