import { CSSProperties, use, useState } from "react";
import { FormattedMessage } from "react-intl";
import {
  useActiveCombat,
  useCombats,
  useTimers,
  useViewOnly,
} from "../../context/dataHooks";
import { useAllFactionColors } from "../../context/factionDataHooks";
import { useOrderedFactionIds } from "../../context/gameDataHooks";
import { ModalContext } from "../../context/contexts";
import { useFactionCombatTimer } from "../../Timer";
import { Combat, getCombatDuration } from "../../util/actionLog";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import { Optional } from "../../util/types/types";
import { useNow } from "../../util/useNow";
import { rem } from "../../util/util";
import Card from "../Card/Card";
import CombatHelper from "../CombatHelper/CombatHelper";
import { markCombatStartedOnThisDevice } from "../CombatHelper/useCombatHelperAutoOpen";
import FactionIcon from "../FactionIcon/FactionIcon";
import TimerDisplay from "../TimerDisplay/TimerDisplay";
import styles from "./CombatSection.module.scss";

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
  const factionColors = useAllFactionColors();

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
      <div
        className="flexColumn"
        style={{ width: "100%", gap: rem(8), alignItems: "flex-start" }}
      >
        {finishedCombats.map((combat, index) => (
          <FinishedCombat key={index} combat={combat} />
        ))}
        {activeCombat ? (
          <div
            className="flexColumn"
            style={{ gap: rem(4), alignItems: "flex-start" }}
          >
            <CombatTypeName type={activeCombat.type} />
            <div
              className="flexRow"
              style={{ gap: rem(12), justifyContent: "flex-start" }}
            >
              <CombatParticipant factionId={activeCombat.attacker} />
              vs
              <CombatParticipant factionId={activeCombat.defender} />
              <CombatDuration combat={activeCombat} />
            </div>
            <div
              className="flexRow"
              style={{ gap: rem(8), justifyContent: "flex-start" }}
            >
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
          <div
            className="flexRow"
            style={{
              gap: rem(8),
              flexWrap: "wrap",
              justifyContent: "flex-start",
            }}
          >
            {/* Opponents as a row of emblems: tap one, then start. Clearer
                than a radial picker hidden behind an empty circle. */}
            <div className={styles.Opponents} role="radiogroup">
              {factionIds
                .filter((factionId) => factionId !== activeFactionId)
                .map((factionId) => (
                  <button
                    key={factionId}
                    role="radio"
                    aria-checked={opponent === factionId}
                    aria-label={factionId}
                    disabled={viewOnly}
                    className={`${styles.Opponent} ${
                      opponent === factionId ? styles.selected : ""
                    }`}
                    style={
                      {
                        "--fc": factionColors[factionId]?.border,
                      } as CSSProperties
                    }
                    onClick={() => setSelectedOpponent(factionId)}
                  >
                    <FactionIcon factionId={factionId} size={30} />
                  </button>
                ))}
            </div>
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

// How long the current combat has lasted. Counted from when it started, since
// the game clock only ticks on the main screen; it stops while paused.
export function CombatDuration({ combat }: { combat: Combat }) {
  const paused = !!useTimers().paused;
  const now = useNow(!paused);

  return (
    <TimerDisplay
      time={now ? getCombatDuration(combat, now) : 0}
      hideHours
      width={150}
      style={{ fontSize: rem(20), fontFamily: "var(--main-font)" }}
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
        time={getCombatDuration(combat, combat.endMillis ?? combat.startMillis)}
        hideHours
        width={105}
        style={{ fontSize: rem(14), fontFamily: "var(--main-font)" }}
      />
    </div>
  );
}
