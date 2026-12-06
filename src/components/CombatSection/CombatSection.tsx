import { use, useEffect, useState } from "react";
import { FormattedMessage } from "react-intl";
import {
  useActiveCombat,
  useCombats,
  useTimers,
  useViewOnly,
} from "../../context/dataHooks";
import { useFactionColors } from "../../context/factionDataHooks";
import { useOrderedFactionIds } from "../../context/gameDataHooks";
import { ModalContext } from "../../context/contexts";
import { useFactionCombatTimer } from "../../Timer";
import { Combat } from "../../util/actionLog";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import { Optional } from "../../util/types/types";
import { rem } from "../../util/util";
import Card from "../Card/Card";
import CombatHelper from "../CombatHelper/CombatHelper";
import { markCombatStartedOnThisDevice } from "../CombatHelper/useCombatHelperAutoOpen";
import FactionIcon from "../FactionIcon/FactionIcon";
import FactionSelectRadialMenu from "../FactionSelectRadialMenu/FactionSelectRadialMenu";
import TimerDisplay from "../TimerDisplay/TimerDisplay";

// Lets the active player mark when they are in a space or ground combat during
// a tactical action. Time spent in combat is tracked separately for both
// players instead of counting against the active player's turn.
export default function CombatSection({
  activeFactionId,
}: {
  activeFactionId: FactionId;
}) {
  const activeCombat = useActiveCombat();
  const combats = useCombats();
  const dataUpdate = useDataUpdate();
  const factionIds = useOrderedFactionIds("MAP");
  const viewOnly = useViewOnly();
  const { openModal } = use(ModalContext);
  // Combat time counts for both players, but only shows at the end of the game.
  useFactionCombatTimer(activeCombat?.attacker, !!activeCombat);
  useFactionCombatTimer(activeCombat?.defender, !!activeCombat);

  const lastDefender = combats.at(-1)?.defender;
  const [selectedOpponent, setSelectedOpponent] =
    useState<Optional<FactionId>>();
  // Ground combat is usually against the space combat opponent.
  const opponent = selectedOpponent ?? lastDefender;
  const opponentColors = useFactionColors(opponent ?? activeFactionId);

  const hadSpaceCombat = combats.some((combat) => combat.type === "SPACE");
  const finishedCombats = combats.filter(
    (combat) => combat.endSeconds !== undefined,
  );

  function startCombat(type: CombatType) {
    if (!opponent) {
      return;
    }
    markCombatStartedOnThisDevice();
    dataUpdate(Events.StartCombatEvent(type, activeFactionId, opponent));
  }

  return (
    <Card
      label={
        <FormattedMessage
          id="3Y3byU"
          description="Label for a section for tracking combats during a tactical action."
          defaultMessage="Combat"
        />
      }
    >
      <div className="flexColumn" style={{ width: "100%", gap: rem(8) }}>
        {finishedCombats.map((combat, index) => (
          <FinishedCombat key={index} combat={combat} />
        ))}
        {activeCombat ? (
          <div className="flexColumn" style={{ gap: rem(4) }}>
            <CombatTypeName type={activeCombat.type} />
            <div className="flexRow" style={{ gap: rem(12) }}>
              <CombatParticipant factionId={activeCombat.attacker} />
              vs
              <CombatParticipant factionId={activeCombat.defender} />
              <CombatDuration combat={activeCombat} />
            </div>
            <div className="flexRow" style={{ gap: rem(8) }}>
              <button onClick={() => openModal(<CombatHelper />)}>
                <FormattedMessage
                  id="ajKJpO"
                  description="Text on a button that opens the combat helper."
                  defaultMessage="Combat Helper"
                />
              </button>
              <button
                disabled={viewOnly}
                onClick={() =>
                  dataUpdate(
                    Events.EndCombatEvent(
                      activeCombat.type,
                      activeCombat.attacker,
                      activeCombat.defender,
                    ),
                  )
                }
              >
                <FormattedMessage
                  id="0uJeam"
                  description="Text on a button that ends the current combat."
                  defaultMessage="End Combat"
                />
              </button>
            </div>
          </div>
        ) : (
          <div className="flexRow" style={{ gap: rem(8), flexWrap: "wrap" }}>
            <FactionSelectRadialMenu
              factions={factionIds.filter(
                (factionId) => factionId !== activeFactionId,
              )}
              selectedFaction={opponent}
              onSelect={(factionId) => setSelectedOpponent(factionId)}
              borderColor={opponent ? opponentColors.border : undefined}
              viewOnly={viewOnly}
              size={40}
            />
            {!hadSpaceCombat ? (
              <button
                disabled={viewOnly || !opponent}
                onClick={() => startCombat("SPACE")}
              >
                <FormattedMessage
                  id="ZHlItC"
                  description="Text on a button that starts a space combat."
                  defaultMessage="Start Space Combat"
                />
              </button>
            ) : null}
            <button
              disabled={viewOnly || !opponent}
              onClick={() => startCombat("GROUND")}
            >
              <FormattedMessage
                id="Ro+y1E"
                description="Text on a button that starts a ground combat."
                defaultMessage="Start Ground Combat"
              />
            </button>
          </div>
        )}
      </div>
    </Card>
  );
}

export function CombatTypeName({ type }: { type: CombatType }) {
  switch (type) {
    case "SPACE":
      return (
        <FormattedMessage
          id="t+oOsP"
          description="Name of a combat that happens in space."
          defaultMessage="Space Combat"
        />
      );
    case "GROUND":
      return (
        <FormattedMessage
          id="9+UuFt"
          description="Name of a combat that happens on a planet."
          defaultMessage="Ground Combat"
        />
      );
  }
}

export function CombatParticipant({ factionId }: { factionId: FactionId }) {
  return <FactionIcon factionId={factionId} size={28} />;
}

// How long the current combat has lasted. The game clock only ticks on the
// main screen, so other devices count locally between timer saves.
export function CombatDuration({ combat }: { combat: Combat }) {
  const timers = useTimers();
  const gameTime = timers.game ?? 0;
  const paused = !!timers.paused;
  const [sinceUpdate, setSinceUpdate] = useState(0);

  useEffect(() => {
    setSinceUpdate(0);
    if (paused) {
      return;
    }
    const interval = setInterval(
      () => setSinceUpdate((seconds) => seconds + 1),
      1000,
    );
    return () => clearInterval(interval);
  }, [gameTime, paused]);

  return (
    <TimerDisplay
      time={Math.max(gameTime + sinceUpdate - combat.startSeconds, 0)}
      hideHours
      width={64}
      style={{ fontSize: rem(18) }}
    />
  );
}

function FinishedCombat({ combat }: { combat: Combat }) {
  return (
    <div
      className="flexRow"
      style={{ gap: rem(6), fontSize: rem(14), justifyContent: "flex-start" }}
    >
      <CombatTypeName type={combat.type} />
      <FactionIcon factionId={combat.attacker} size={18} />
      vs
      <FactionIcon factionId={combat.defender} size={18} />
      <TimerDisplay
        time={Math.max((combat.endSeconds ?? 0) - combat.startSeconds, 0)}
        hideHours
        width={56}
      />
    </div>
  );
}
