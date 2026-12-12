import { FormattedMessage, useIntl } from "react-intl";
import LabeledDiv from "../../../../../../../../src/components/LabeledDiv/LabeledDiv";
import { translateOutcome } from "../../../../../../../../src/components/VoteBlock/VoteBlock";
import {
  useAgendas,
  useCurrentTurn,
  usePlanets,
  useStrategyCards,
  useViewOnly,
} from "../../../../../../../../src/context/dataHooks";
import { useFactions } from "../../../../../../../../src/context/factionDataHooks";
import { useObjectives } from "../../../../../../../../src/context/objectiveDataHooks";
import { useGameState } from "../../../../../../../../src/context/stateDataHooks";
import {
  getActiveAgenda,
  getSelectedEligibleOutcomes,
  getSelectedSubAgenda,
  getSpeakerTieBreak,
} from "../../../../../../../../src/util/actionLog";
import { useDataUpdate } from "../../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../../src/util/api/events";
import { ActionLog } from "../../../../../../../../src/util/types/types";
import { objectKeys, rem } from "../../../../../../../../src/util/util";
import { computeVotes } from "../AgendaPhase";
import AgendaDetails from "./AgendaDetails";
import CovertLegislation from "./CovertLegislation";

export function CastVotesSection({
  hideObjectives,
  showRemainingVotes,
  bare,
}: {
  // TV: render the contents without the "Results" frame.
  bare?: boolean;
  hideObjectives?: boolean;
  // On the agenda screen the tally band shows the votes and what is left to
  // cast, so this section keeps only the details and the resolve button.
  showRemainingVotes?: boolean;
}) {
  const agendas = useAgendas();
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const intl = useIntl();
  const objectives = useObjectives();
  const planets = usePlanets();
  const state = useGameState();
  const strategyCards = useStrategyCards();
  const viewOnly = useViewOnly();

  if (!state.votingStarted) {
    return null;
  }

  const currentAgendaId = getActiveAgenda(currentTurn);
  if (!currentAgendaId) {
    return null;
  }
  const currentAgenda = agendas[currentAgendaId];
  if (!currentAgenda) {
    return null;
  }

  const localAgenda = structuredClone(currentAgenda);
  // Hack for Covert Legislation.
  const eligibleOutcomes = getSelectedEligibleOutcomes(currentTurn);
  if (eligibleOutcomes && eligibleOutcomes !== "None" && localAgenda) {
    localAgenda.elect = eligibleOutcomes;
  }

  const representativeGovernmentPassed =
    agendas["Representative Government"]?.passed;

  const votes = computeVotes(
    currentAgenda,
    currentTurn,
    objectKeys(factions).length,
    !!representativeGovernmentPassed,
  );
  const maxVotes = Object.values(votes).reduce((maxVotes, voteCount) => {
    return Math.max(maxVotes, voteCount);
  }, 0);
  const selectedTargets = Object.entries(votes)
    .filter(([_, voteCount]) => {
      return voteCount === maxVotes;
    })
    .map(([target, _]) => {
      return target;
    });

  const selectedSubAgenda = getSelectedSubAgenda(currentTurn);
  const subAgenda = selectedSubAgenda ? agendas[selectedSubAgenda] : undefined;

  function getSelectedOutcome(
    selectedTargets: string[],
    currentTurn: ActionLog,
  ) {
    if (selectedTargets.length === 1) {
      return selectedTargets[0];
    }
    return getSpeakerTieBreak(currentTurn);
  }

  function readyToResolve() {
    if (!currentAgenda || !getSelectedOutcome(selectedTargets, currentTurn)) {
      return false;
    }
    const localAgenda =
      currentAgenda.id === "Covert Legislation" ? subAgenda : currentAgenda;
    if (!localAgenda) {
      return false;
    }
    return true;
  }

  function completeAgenda() {
    if (!currentAgenda) {
      return;
    }
    const target = getSelectedOutcome(selectedTargets, currentTurn);
    if (!target) {
      return;
    }

    dataUpdate(Events.ResolveAgendaEvent(currentAgenda.id, target));
  }

  const Wrapper = bare ? BareWrapper : LabeledDiv;
  return (
    <Wrapper
      label={
        <FormattedMessage
          id="uxvbkq"
          defaultMessage="Results"
          description="Label for section describing the results of voting on an agenda."
        />
      }
    >
      {!showRemainingVotes && votes && Object.keys(votes).length > 0 ? (
        <div
          className="flexColumn"
          style={{
            gap: rem(4),
            padding: `${rem(8)} ${rem(20)}`,
            alignItems: "flex-start",
            border: `${"1px"} solid var(--passed-text)`,
            width: "100%",
          }}
        >
          {Object.entries(votes).map(([target, voteCount]) => {
            let displayText = translateOutcome(
              target,
              localAgenda.elect,
              planets,
              factions,
              objectives,
              agendas,
              strategyCards,
              intl,
            );
            return (
              <div key={target}>
                {displayText}: {voteCount}
              </div>
            );
          })}
        </div>
      ) : null}
      <CovertLegislation.RevealAgenda />
      <AgendaDetails hideObjectives={hideObjectives} />
      {readyToResolve() ? (
        <div
          className="flexColumn"
          style={{ paddingTop: rem(8), width: "100%" }}
        >
          <button onClick={completeAgenda} disabled={viewOnly}>
            <FormattedMessage
              id="GR4fXA"
              defaultMessage="Resolve with Outcome: {outcome}"
              description="Text on a button that resolves the current agenda with a specific outcome."
              values={{
                outcome: translateOutcome(
                  getSelectedOutcome(selectedTargets, currentTurn),
                  localAgenda?.elect,
                  planets,
                  factions,
                  objectives,
                  agendas,
                  strategyCards,
                  intl,
                ),
              }}
            />
          </button>
        </div>
      ) : null}
    </Wrapper>
  );
}

function BareWrapper({
  children,
}: {
  label?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div
      className="flexColumn"
      style={{ width: "100%", alignItems: "stretch" }}
    >
      {children}
    </div>
  );
}
