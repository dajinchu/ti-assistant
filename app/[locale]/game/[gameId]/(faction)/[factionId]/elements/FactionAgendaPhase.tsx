import React from "react";
import { FormattedMessage, useIntl } from "react-intl";
import LabeledDiv from "../../../../../../../src/components/LabeledDiv/LabeledDiv";
import {
  canFactionVote,
  computeRemainingVotes,
  getTargets,
} from "../../../../../../../src/components/VoteBlock/VoteBlock";
import {
  useActionLog,
  useAgendas,
  useAttachments,
  useCurrentTurn,
  useLeaders,
  useOptions,
  usePlanets,
  useStrategyCards,
  useTechs,
  useViewOnly,
} from "../../../../../../../src/context/dataHooks";
import { useFactions } from "../../../../../../../src/context/factionDataHooks";
import { useObjectives } from "../../../../../../../src/context/objectiveDataHooks";
import {
  useGameState,
  useSpeaker,
} from "../../../../../../../src/context/stateDataHooks";
import { outcomeString } from "../../../../../../../src/util/strings";
import { PickerSheet } from "../../../../../../../src/components/PickerSheet/PickerSheet";
import { SelectableRow } from "../../../../../../../src/SelectableRow";
import {
  getActiveAgenda,
  getFactionVotes,
  getSelectedEligibleOutcomes,
  getSpeakerTieBreak,
} from "../../../../../../../src/util/actionLog";
import { getCurrentPhasePreviousLogEntries } from "../../../../../../../src/util/api/actionLog";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { Optional } from "../../../../../../../src/util/types/types";
import { rem } from "../../../../../../../src/util/util";
import { computeVotes } from "../../../main/phase/agenda/AgendaPhase";
import InfluenceCard, { useNeedsInfluence } from "./InfluenceCard";
import { AgendaCard, VoteCard } from "./VoteCard";
import WhensAfters from "./WhensAfters";
import { useCurrentVoter } from "./turnOrder";
import WaitingCard from "./WaitingCard";
import styles from "./Vote.module.scss";
import VoteTally from "./VoteTally";

function AgendaBody({ factionId }: { factionId: FactionId }) {
  const actionLog = useActionLog();
  const agendas = useAgendas();
  const attachments = useAttachments();
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const factions = useFactions();
  const intl = useIntl();
  const leaders = useLeaders();
  const objectives = useObjectives();
  const options = useOptions();
  const planets = usePlanets();
  const state = useGameState();
  const isSpeaker = useSpeaker() === factionId;
  const strategyCards = useStrategyCards();
  const techs = useTechs();
  const viewOnly = useViewOnly();
  const influenceNeeded = useNeedsInfluence(factionId);

  async function completeAgenda() {
    const tieBreak = getSpeakerTieBreak(currentTurn);
    const target = tieBreak ? tieBreak : selectedTargets[0];
    if (!target || !currentAgenda) {
      return;
    }
    dataUpdate(Events.ResolveAgendaEvent(currentAgenda.id, target));
  }

  let currentAgenda: Optional<Agenda>;
  const activeAgenda = getActiveAgenda(currentTurn);
  if (activeAgenda) {
    currentAgenda = agendas[activeAgenda];
  }

  if (!currentAgenda) {
    const orderedAgendas = Object.values(agendas ?? {}).sort((a, b) => {
      if (a.name < b.name) {
        return -1;
      }
      return 1;
    });
    if (!isSpeaker) {
      return (
        <div className={styles.Waiting}>
          <FormattedMessage
            id="oGilkZ"
            description="Shown to a player other than the speaker while the speaker has not revealed an agenda."
            defaultMessage="Waiting for the speaker"
          />
        </div>
      );
    }
    return (
      <LabeledDiv
        label={
          <FormattedMessage
            id="5R8kPv"
            description="Label for a section for actions by the speaker."
            defaultMessage="Speaker Actions"
          />
        }
        innerStyle={{ paddingTop: rem(12) }}
      >
        <PickerSheet
          label={
            <FormattedMessage
              id="ZAYAbS"
              description="Instruction telling the speaker to reveal an agenda."
              defaultMessage="Reveal and Read one Agenda"
            />
          }
          items={orderedAgendas.map((agenda) => ({
            id: agenda.id,
            label: agenda.name,
          }))}
          onSelect={(id) => dataUpdate(Events.RevealAgendaEvent(id))}
          disabled={viewOnly}
        />
      </LabeledDiv>
    );
  }

  const faction = factions[factionId];
  if (!faction) {
    return null;
  }
  const factionVotes = getFactionVotes(currentTurn, factionId);

  const localAgenda = structuredClone(currentAgenda);
  const eligibleOutcomes = getSelectedEligibleOutcomes(currentTurn);
  if (localAgenda && eligibleOutcomes && eligibleOutcomes !== "None") {
    localAgenda.elect = eligibleOutcomes;
  }
  const representativeGovernmentPassed =
    agendas["Representative Government"]?.passed;
  const targets = getTargets(
    localAgenda,
    factions,
    strategyCards,
    planets,
    agendas,
    objectives,
    options,
    intl,
  );
  const totalVotes = computeVotes(
    currentAgenda,
    currentTurn,
    Object.keys(factions).length,
    !!representativeGovernmentPassed,
  );
  const maxVotes = Object.values(totalVotes).reduce((maxVotes, voteCount) => {
    return Math.max(maxVotes, voteCount);
  }, 0);
  const selectedTargets = Object.entries(totalVotes)
    .filter(([_, voteCount]) => {
      return voteCount === maxVotes;
    })
    .map(([target, _]) => {
      return target;
    });
  const isTie = selectedTargets.length !== 1;

  let { influence, extraVotes } = computeRemainingVotes(
    factionId,
    factions,
    planets,
    attachments,
    agendas,
    options,
    state,
    getCurrentPhasePreviousLogEntries(actionLog),
    leaders,
    techs,
  );
  const agendaNum = state.agendaNum ?? 1;
  if (agendaNum > 2) {
    return null;
  }
  const tieBreak = getSpeakerTieBreak(currentTurn);
  const outcomes = new Set<OutcomeType>();
  Object.values(agendas ?? {}).forEach((agenda) => {
    if (agenda.target || agenda.elect === "???") return;
    outcomes.add(agenda.elect);
  });
  const label = (
    <FormattedMessage
      id="neonAgendaNofTwo"
      description="Phone agenda phase: title of the window with the agenda being voted on, e.g. Agenda 1/2."
      defaultMessage="Agenda {n}/2"
      values={{ n: agendaNum }}
    />
  );
  const hasVotableTarget =
    !!factionVotes?.target && factionVotes?.target !== "Abstain";
  const items = Math.min((targets ?? []).length, 12);

  return (
    <>
      <AgendaCard
        agenda={currentAgenda}
        label={label}
        onRemove={
          isSpeaker
            ? () => {
                if (!currentAgenda) {
                  return;
                }
                dataUpdate(Events.HideAgendaEvent(currentAgenda.id));
              }
            : undefined
        }
      />
      {currentAgenda.id === "Covert Legislation" ? (
        eligibleOutcomes ? (
          <LabeledDiv
            label={
              <FormattedMessage
                id="+BcBcX"
                description="Label for a section showing the eligible outcomes."
                defaultMessage="Eligible Outcomes"
              />
            }
            innerStyle={{ paddingTop: rem(8) }}
          >
            <SelectableRow
              itemId={eligibleOutcomes}
              removeItem={() =>
                dataUpdate(Events.SelectEligibleOutcomesEvent("None"))
              }
              viewOnly={viewOnly}
            >
              <div style={{ display: "flex", fontSize: rem(18) }}>
                {eligibleOutcomes}
              </div>
            </SelectableRow>
          </LabeledDiv>
        ) : !isSpeaker ? null : (
          <LabeledDiv
            label={
              <FormattedMessage
                id="5R8kPv"
                description="Label for a section for actions by the speaker."
                defaultMessage="Speaker Actions"
              />
            }
            style={{ marginTop: rem(4) }}
            innerStyle={{ paddingTop: rem(12) }}
          >
            <PickerSheet
              label={
                <FormattedMessage
                  id="cKaLW8"
                  description="Text on a hover menu for revealing eligible outcomes."
                  defaultMessage="Reveal Eligible Outcomes"
                />
              }
              items={Array.from(outcomes).map((outcome) => ({
                id: outcome,
                label: outcomeString(outcome, intl),
              }))}
              onSelect={(id) =>
                dataUpdate(Events.SelectEligibleOutcomesEvent(id))
              }
              disabled={viewOnly}
            />
          </LabeledDiv>
        )
      ) : null}
      <div
        className={`flexColumn ${styles.VoteStack} ${
          influenceNeeded ? styles.influenceNeeded : ""
        }`}
        style={{ alignItems: "stretch", width: "100%" }}
      >
        {!canFactionVote(faction, agendas, state, currentTurn, leaders) ? (
          <div className="flexRow">
            <FormattedMessage
              id="c4LYqr"
              description="Text informing a player that they cannot vote."
              defaultMessage="Cannot Vote"
            />
          </div>
        ) : (
          <VoteCard
            factionId={factionId}
            agenda={currentAgenda}
            targets={targets}
            tally={totalVotes}
            influence={influence}
            extraVotes={extraVotes}
            factionVotes={factionVotes}
          />
        )}
        <VoteTally agenda={localAgenda} targets={targets} tally={totalVotes} />
        <WhensAfters
          factionId={factionId}
          agenda={localAgenda}
          targets={targets}
        />
        {isTie && (isSpeaker || tieBreak) ? (
          !tieBreak ? (
            <LabeledDiv
              label={
                <FormattedMessage
                  id="5R8kPv"
                  description="Label for a section for actions by the speaker."
                  defaultMessage="Speaker Actions"
                />
              }
              innerStyle={{ paddingTop: rem(12) }}
            >
              <PickerSheet
                label={
                  <FormattedMessage
                    id="Kzzn9t"
                    description="Text on a hover menu for the speaker choosing the outcome."
                    defaultMessage="Choose outcome if tied"
                  />
                }
                items={
                  selectedTargets.length > 0
                    ? selectedTargets.map((target) => ({
                        id: target,
                        label: target,
                      }))
                    : targets
                        .filter((target) => target.id !== "Abstain")
                        .map((target) => ({
                          id: target.id,
                          label: target.name,
                        }))
                }
                onSelect={(id) => dataUpdate(Events.SpeakerTieBreakEvent(id))}
                disabled={viewOnly}
              />
            </LabeledDiv>
          ) : (
            <LabeledDiv
              label="SPEAKER TIE BREAK"
              innerStyle={{ paddingTop: rem(8) }}
            >
              <SelectableRow
                itemId={tieBreak}
                removeItem={() =>
                  dataUpdate(Events.SpeakerTieBreakEvent("None"))
                }
                viewOnly={viewOnly}
              >
                {tieBreak}
              </SelectableRow>
            </LabeledDiv>
          )
        ) : null}
        {isSpeaker && (selectedTargets.length === 1 || tieBreak) ? (
          <div
            className="flexRow"
            style={{ width: "100%", justifyContent: "center" }}
          >
            <button
              className={styles.Resolve}
              onClick={completeAgenda}
              disabled={viewOnly}
            >
              <FormattedMessage
                id="neonResolveWithTarget"
                description="Phone agenda phase, speaker: button that resolves the agenda with the winning outcome."
                defaultMessage="Resolve: {target}"
                values={{
                  target:
                    selectedTargets.length === 1
                      ? selectedTargets[0]
                      : tieBreak,
                }}
              />
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}

export default function FactionAgendaPhase({
  factionId,
}: {
  factionId: FactionId;
}) {
  const agendas = useAgendas();
  const currentTurn = useCurrentTurn();
  const factions = useFactions();
  const leaders = useLeaders();
  const state = useGameState();
  const faction = factions[factionId];
  const hasAgenda = !!getActiveAgenda(currentTurn);
  const needsInfluence = useNeedsInfluence(factionId);
  // The confirm prompt stays on top until answered, with the agenda below it.
  // Otherwise, once an agenda is up, influence lives inside the vote card.
  const standalone = needsInfluence || !hasAgenda;
  const currentVoter = useCurrentVoter();
  return (
    <div className={styles.AgendaPhase}>
      {currentVoter && currentVoter !== factionId ? (
        <WaitingCard activeFactionId={currentVoter} />
      ) : null}
      {standalone ? <InfluenceCard factionId={factionId} /> : null}
      <AgendaBody factionId={factionId} />
    </div>
  );
}
