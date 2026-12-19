import { CSSProperties, use } from "react";
import { FormattedMessage } from "react-intl";
import {
  useActiveCombat,
  useCombats,
  useTimers,
  useViewOnly,
} from "../../context/dataHooks";
import {
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../context/factionDataHooks";
import { ClientOnlyHoverMenu } from "../../HoverMenu";
import { useOrderedFactionIds } from "../../context/gameDataHooks";
import { ModalContext } from "../../context/contexts";
import { useFactionCombatTimer } from "../../Timer";
import { Combat, getCombatDuration } from "../../util/actionLog";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import { useNow } from "../../util/useNow";
import { rem } from "../../util/util";
import Card from "../Card/Card";
import CombatHelper from "../CombatHelper/CombatHelper";
import { markCombatStartedOnThisDevice } from "../CombatHelper/useCombatHelperAutoOpen";
import FactionIcon from "../FactionIcon/FactionIcon";
import FactionLabel from "../FactionLabel/FactionLabel";
import PickerOrMenu from "../PickerSheet/PickerSheet";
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
  // Ground combat is usually against the space combat opponent, so they go
  // first in the list.
  const opponents = factionIds
    .filter((factionId) => factionId !== activeFactionId)
    .sort((a, b) => (a === lastDefender ? -1 : b === lastDefender ? 1 : 0));

  const hadSpaceCombat = combats.some((combat) => combat.type === "SPACE");
  const finishedCombats = combats.filter(
    (combat) => combat.endSeconds !== undefined,
  );

  function startCombat(type: CombatType, opponent: FactionId) {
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
        {activeCombat ? (
          <div className={styles.Active} data-results="combat">
            <span className={styles.ActiveType}>
              <CombatTypeName type={activeCombat.type} />
            </span>
            <span className={styles.ActiveTime}>
              <CombatDuration combat={activeCombat} />
            </span>
            <div className={styles.Versus}>
              <CombatParticipant factionId={activeCombat.attacker} size={22} />
              <span className={styles.Vs}>vs</span>
              <CombatParticipant factionId={activeCombat.defender} size={22} />
            </div>
            <div className={styles.ActiveButtons}>
              <button
                className={styles.Helper}
                onClick={() => openModal(<CombatHelper />)}
              >
                <FormattedMessage
                  id="ajKJpO"
                  description="Text on a button that opens the combat helper."
                  defaultMessage="Combat Helper"
                />
              </button>
              <button
                className={styles.End}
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
        ) : viewOnly ? null : (
          <PickerOrMenu
            label={
              hadSpaceCombat ? (
                <FormattedMessage
                  id="lA3tSl"
                  description="Text on a button that opens a list of opponents to start a ground combat with."
                  defaultMessage="Begin Ground Combat"
                />
              ) : (
                <FormattedMessage
                  id="OBWEr2"
                  description="Text on a button that opens a list of opponents to start a combat with."
                  defaultMessage="Begin Combat"
                />
              )
            }
            items={opponents.map((factionId) => ({
              id: factionId,
              label: (
                <FactionLabel
                  factionId={factionId}
                  iconSize={32}
                  layout="stacked"
                />
              ),
            }))}
            onSelect={(factionId) =>
              startCombat(hadSpaceCombat ? "GROUND" : "SPACE", factionId)
            }
            fallback={
              <ClientOnlyHoverMenu
                label={
                  hadSpaceCombat ? (
                    <FormattedMessage
                      id="lA3tSl"
                      description="Text on a button that opens a list of opponents to start a ground combat with."
                      defaultMessage="Begin Ground Combat"
                    />
                  ) : (
                    <FormattedMessage
                      id="OBWEr2"
                      description="Text on a button that opens a list of opponents to start a combat with."
                      defaultMessage="Begin Combat"
                    />
                  )
                }
                renderProps={(closeFn) => (
                  <div className={styles.OpponentList}>
                    {opponents.map((factionId) => (
                      <OpponentRow
                        key={factionId}
                        factionId={factionId}
                        onSelect={() => {
                          closeFn();
                          // Space combat comes first; with no ships to fight, end
                          // it straight away and begin the ground combat.
                          startCombat(
                            hadSpaceCombat ? "GROUND" : "SPACE",
                            factionId,
                          );
                        }}
                      />
                    ))}
                  </div>
                )}
              />
            }
          />
        )}
        {finishedCombats.length > 0 ? (
          <div className={styles.Log} data-results="combat-done">
            <span className={styles.LogHead}>
              <FormattedMessage
                id="RkwsFT"
                description="Small heading over the combats that already ended this turn."
                defaultMessage="Earlier this turn"
              />
            </span>
            {finishedCombats.map((combat, index) => (
              <FinishedCombat key={index} combat={combat} />
            ))}
          </div>
        ) : null}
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

// Emblem plus name: many players don't know every faction's symbol.
export function CombatParticipant({
  factionId,
  size = 28,
}: {
  factionId: FactionId;
  size?: number;
}) {
  return (
    <FactionLabel
      factionId={factionId}
      iconSize={size}
      className={styles.Participant}
    />
  );
}

// One opponent in the Begin Combat list: emblem, faction, and player name.
function OpponentRow({
  factionId,
  onSelect,
}: {
  factionId: FactionId;
  onSelect: () => void;
}) {
  const names = useFactionDisplayNameObject(factionId);
  const colors = useFactionColors(factionId);
  return (
    <button
      className={styles.OpponentRow}
      style={{ "--fc": colors.color } as CSSProperties}
      onClick={onSelect}
    >
      <FactionIcon factionId={factionId} size={32} />
      <span className={styles.OpponentNames}>
        <span className={styles.OpponentFaction}>{names.name}</span>
        {names.playerName ? (
          <span className={styles.OpponentPlayer}>{names.playerName}</span>
        ) : null}
      </span>
    </button>
  );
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
    <div className={styles.Finished}>
      <span className={styles.FinishedType}>
        <CombatTypeName type={combat.type} />
      </span>
      <span className={styles.FinishedSides}>
        <CombatParticipant factionId={combat.attacker} size={0} />
        <span className={styles.FinishedVs}>vs</span>
        <CombatParticipant factionId={combat.defender} size={0} />
      </span>
      <span className={styles.FinishedTime}>
        <TimerDisplay
          time={getCombatDuration(
            combat,
            combat.endMillis ?? combat.startMillis,
          )}
          hideHours
          width={60}
        />
      </span>
    </div>
  );
}
