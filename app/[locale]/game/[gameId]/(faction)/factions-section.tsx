"use client";

import { useRouter } from "next/navigation";
import { FormattedMessage, useIntl } from "react-intl";
import FactionCircle from "../../../../../src/components/FactionCircle/FactionCircle";
import {
  useCurrentTurn,
  useGameId,
  useOptions,
  useStrategyCards,
  useViewOnly,
} from "../../../../../src/context/dataHooks";
import {
  useFaction,
  useFactions,
} from "../../../../../src/context/factionDataHooks";
import {
  FactionOrdering,
  useActiveFactionId,
  useCompleteOrderedFactionIds,
} from "../../../../../src/context/gameDataHooks";
import {
  useFinalPhase,
  useGameState,
  usePhase,
} from "../../../../../src/context/stateDataHooks";
import { LockedButtons } from "../../../../../src/LockedButton";
import { getLogEntries } from "../../../../../src/util/actionLog";
import {
  getFactionBorder,
  getFactionColor,
} from "../../../../../src/util/factions";
import { getStrategyCardsForFaction } from "../../../../../src/util/helpers";
import { phaseString } from "../../../../../src/util/strings";
import { Optional } from "../../../../../src/util/types/types";
import { rem } from "../../../../../src/util/util";
import { setupPhaseComplete } from "../main/phase/setup/SetupPhase";
import { statusPhaseComplete } from "../main/phase/status/StatusPhase";
import styles from "./factions-section.module.scss";
import { useDataUpdate } from "../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../src/util/api/events";

function NextPhaseButtons({}) {
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const gameId = useGameId();
  const options = useOptions();
  const state = useGameState();
  const viewOnly = useViewOnly();

  const intl = useIntl();

  const revealedObjectives = getLogEntries<RevealObjectiveData>(
    currentTurn,
    "REVEAL_OBJECTIVE",
  ).map((logEntry) => logEntry.data.event.objective);

  switch (state.phase) {
    case "SETUP":
      return (
        <div className="flexColumn" style={{ marginTop: rem(8) }}>
          <LockedButtons
            unlocked={setupPhaseComplete(factions, revealedObjectives, options)}
            buttons={[
              {
                text: intl.formatMessage({
                  id: "lYD2yu",
                  description: "Text on a button that will start a game.",
                  defaultMessage: "Start Game",
                }),
                onClick: () => {
                  dataUpdate(Events.AdvancePhaseEvent());
                },
                primary: setupPhaseComplete(factions, revealedObjectives, options),
              },
            ]}
            viewOnly={viewOnly}
          />
        </div>
      );
    case "STRATEGY":
      if (state.activeplayer === "None") {
        return (
          <div className="flexColumn" style={{ marginTop: rem(8) }}>
            <button
              onClick={() => {
                dataUpdate(Events.AdvancePhaseEvent());
              }}
              disabled={viewOnly}
            >
              <FormattedMessage
                id="8/h2ME"
                defaultMessage="Advance to {phase} Phase"
                description="Text on a button that will advance the game to a specific phase."
                values={{
                  phase: phaseString("ACTION", intl),
                }}
              />
            </button>
          </div>
        );
      }
      return null;
    case "ACTION":
      return (
        <div className="flexColumn" style={{ marginTop: rem(8) }}>
          <LockedButtons
            unlocked={state.activeplayer === "None"}
            buttons={[
              {
                text: intl.formatMessage(
                  {
                    id: "8/h2ME",
                    defaultMessage: "Advance to {phase} Phase",
                    description:
                      "Text on a button that will advance the game to a specific phase.",
                  },
                  { phase: phaseString("STATUS", intl) },
                ),
                onClick: () => {
                  dataUpdate(Events.AdvancePhaseEvent());
                },
                primary: state.activeplayer === "None",
              },
            ]}
            viewOnly={viewOnly}
          />
        </div>
      );
    case "STATUS":
      let buttons = [];
      if (!state.agendaUnlocked) {
        buttons.push({
          text: intl.formatMessage({
            id: "5WXn8l",
            defaultMessage: "Start Next Round",
            description: "Text on a button that will start the next round.",
          }),
          primary: false,
          onClick: () => {
            dataUpdate(Events.AdvancePhaseEvent(/* skipAgenda= */ true));
          },
        });
      }
      buttons.push({
        text: intl.formatMessage(
          {
            id: "8/h2ME",
            defaultMessage: "Advance to {phase} Phase",
            description:
              "Text on a button that will advance the game to a specific phase.",
          },
          { phase: phaseString("AGENDA", intl) },
        ),
        primary: statusPhaseComplete(currentTurn),
        onClick: () => {
          dataUpdate(Events.AdvancePhaseEvent());
        },
      });
      return (
        <div className="flexColumn" style={{ marginTop: rem(8) }}>
          <LockedButtons
            unlocked={statusPhaseComplete(currentTurn)}
            buttons={buttons}
            viewOnly={viewOnly}
          />
        </div>
      );
    case "AGENDA":
      return (
        <div className="flexColumn" style={{ marginTop: rem(8) }}>
          <LockedButtons
            unlocked={state.agendaNum === 3}
            buttons={[
              {
                text: intl.formatMessage({
                  id: "5WXn8l",
                  defaultMessage: "Start Next Round",
                  description:
                    "Text on a button that will start the next round.",
                }),
                onClick: () => {
                  dataUpdate(Events.AdvancePhaseEvent(/* skipAgenda= */ true));
                },
                primary: state.agendaNum === 3,
              },
            ]}
            viewOnly={viewOnly}
          />
        </div>
      );
  }
  return null;
}

// Ordering used by the nav bar's faction switcher.
export function useFactionSwitcherOrder() {
  const phase = usePhase();
  const finalPhase = useFinalPhase();

  let ordering: FactionOrdering = "SPEAKER";
  let tieBreak: Optional<FactionOrdering>;
  switch (phase) {
    case "ACTION":
    case "STATUS":
      ordering = "INITIATIVE";
      break;
    case "AGENDA":
      ordering = "VOTING";
      break;
    case "END":
      ordering = "VICTORY_POINTS";
      switch (finalPhase) {
        case "ACTION":
        case "STATUS":
          tieBreak = "INITIATIVE";
          break;
        default:
          tieBreak = "SPEAKER";
          break;
      }
      break;
  }

  return useCompleteOrderedFactionIds(ordering, tieBreak);
}

// Phase-advance controls (with their lock), shown in the Turn tab.
export default function PhaseAdvanceSection() {
  return (
    <div className={styles.Section}>
      <NextPhaseButtons />
    </div>
  );
}
