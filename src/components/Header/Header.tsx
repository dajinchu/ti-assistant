"use client";
import { getSiteUrl } from "../../util/siteUrl";

import QRCode from "qrcode";
import React, { useRef, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { AgendaRow } from "../../AgendaRow";
import { ClientOnlyHoverMenu } from "../../HoverMenu";
import {
  useActionLog,
  useAgendas,
  useGameId,
  useOptions,
  useTimers,
  useViewOnly,
} from "../../context/dataHooks";
import { useFactions } from "../../context/factionDataHooks";
import { useObjectives } from "../../context/objectiveDataHooks";
import { useGameState, usePhase, useRound } from "../../context/stateDataHooks";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { getNthMostRecentAction } from "../../util/api/actionLog";
import { useEnterPassword } from "../../util/api/enterPassword";
import { Events } from "../../util/api/events";
import { computeVPs } from "../../util/factions";
import { phaseString } from "../../util/strings";
import { rem } from "../../util/util";
import GameTimer from "../GameTimer/GameTimer";
import TimerDisplay from "../TimerDisplay/TimerDisplay";
import styles from "./Header.module.scss";

const BASE_URL = getSiteUrl(
  "https://dev-dot-twilight-imperium-360307.wm.r.appspot.com",
);

export default function Header({ archive }: { archive?: boolean }) {
  const dataUpdate = useDataUpdate();
  const enterPassword = useEnterPassword();
  const factions = useFactions();
  const gameId = useGameId();
  const objectives = useObjectives();
  const options = useOptions();
  const state = useGameState();
  const viewOnly = useViewOnly();

  const passwordRef = useRef<HTMLInputElement>(null);

  const intl = useIntl();

  const [qrCode, setQrCode] = useState<string>();

  if (!qrCode && gameId) {
    QRCode.toDataURL(
      `${BASE_URL}${
        intl.locale && intl.locale !== "en" ? `/${intl.locale}` : ""
      }/game/${gameId}`,
      {
        color: {
          dark: "#eeeeeeff",
          light: "#222222ff",
        },
        width: 164,
        margin: 4,
      },
      (err, url) => {
        if (err) {
          throw err;
        }
        setQrCode(url);
      },
    );
  }

  let gameFinished = false;
  if (options && factions) {
    switch (options["game-variant"]) {
      case "alliance-combined":
        Object.values(factions).forEach((faction) => {
          if (!faction.alliancePartner) {
            return;
          }
          if (
            computeVPs(factions, faction.id, objectives ?? {}) +
              computeVPs(factions, faction.alliancePartner, objectives ?? {}) >=
            options["victory-points"]
          ) {
            gameFinished = true;
          }
        });
        break;
      case "alliance-separate":
        Object.values(factions).forEach((faction) => {
          if (
            computeVPs(factions, faction.id, objectives ?? {}) >=
              (options["secondary-victory-points"] ?? 0) &&
            faction.alliancePartner
          ) {
            if (
              computeVPs(factions, faction.alliancePartner, objectives ?? {}) >=
              options["victory-points"]
            ) {
              gameFinished = true;
            }
          }
        });
        break;
      default:
      case "normal":
        Object.values(factions).forEach((faction) => {
          if (
            computeVPs(factions, faction.id, objectives ?? {}) >=
            options["victory-points"]
          ) {
            gameFinished = true;
          }
        });
        break;
    }
  }

  return (
    <React.Fragment>
      <div className={styles.TopBar}>
        {state.phase !== "SETUP" ? (
          <div className={styles.GameTimer}>
            <GameTimer frozen={state.phase === "END"} />
          </div>
        ) : null}
        <PhaseTitle />
      </div>
      {viewOnly ? (
        <div className={styles.ControlButtons}>
          {archive ? null : (
            <div className="flexRow">
              <input
                ref={passwordRef}
                type="textbox"
                placeholder="Enter Password"
              ></input>
              <button
                onClick={() => {
                  const password = passwordRef.current?.value;
                  if (!password) {
                    return;
                  }
                  enterPassword(gameId, password);
                }}
              >
                Submit
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className={styles.ControlButtons}>
          {gameFinished ? (
            state?.phase === "END" ? (
              <button
                className="primary"
                style={{ fontSize: rem(24) }}
                onClick={() => {
                  dataUpdate(Events.ContinueGameEvent());
                }}
              >
                <FormattedMessage
                  id="7SZHCO"
                  description="Text shown on a button that will return to the game."
                  defaultMessage="Back to Game"
                />
              </button>
            ) : (
              <button
                className="primary"
                style={{ fontSize: rem(32) }}
                onClick={() => {
                  dataUpdate(Events.EndGameEvent());
                }}
              >
                <FormattedMessage
                  id="vsuOf1"
                  description="Text shown on a button that will end the game."
                  defaultMessage="End Game"
                />
              </button>
            )
          ) : null}
        </div>
      )}
      <PassedLaws viewOnly={viewOnly} />
    </React.Fragment>
  );
}

function PassedLaws({ viewOnly }: { viewOnly?: boolean }) {
  const agendas = useAgendas();
  const dataUpdate = useDataUpdate();

  const passedLaws = Object.values(agendas).filter((agenda) => {
    return agenda.passed && agenda.type === "LAW";
  });
  async function removeAgenda(agendaId: AgendaId) {
    const target = agendas[agendaId]?.target;
    if (!target) {
      return;
    }
    dataUpdate(Events.RepealAgendaEvent(agendaId, target));
  }

  if (passedLaws.length === 0) {
    return null;
  }

  return (
    <div className={styles.PassedLaws}>
      <ClientOnlyHoverMenu
        label={
          <FormattedMessage
            id="9qHL4G"
            description="Text on a hover menu that will display the current laws that have been passed."
            defaultMessage="{count} {count, plural, one {Law} other {Laws}} in Effect"
            values={{ count: passedLaws.length }}
          />
        }
      >
        <div
          className="flexColumn"
          style={{ alignItems: "flex-start", padding: rem(8) }}
        >
          {passedLaws.map((agenda) => (
            <AgendaRow
              key={agenda.id}
              agenda={agenda}
              removeAgenda={viewOnly ? undefined : removeAgenda}
            />
          ))}
        </div>
      </ClientOnlyHoverMenu>
    </div>
  );
}

// Centre of the header: "ACTION PHASE 0:34:12 · Round 3". The phase timer is
// derived from the action log, the same way as the agenda timers.
function PhaseTitle() {
  const actionLog = useActionLog();
  const intl = useIntl();
  const phase = usePhase();
  const round = useRound();
  const timers = useTimers();

  const showTimer = phase !== "SETUP" && phase !== "END";
  const phaseStart = getNthMostRecentAction(actionLog, "ADVANCE_PHASE", 1);
  const phaseSeconds = Math.max(
    (timers.game ?? 0) - (phaseStart?.gameSeconds ?? 0),
    0,
  );

  return (
    <div className={styles.PhaseTitle} data-phase-bar>
      <span className={styles.PhaseName}>
        <FormattedMessage
          id="Irm2+w"
          defaultMessage="{phase} Phase"
          description="Text shown on side of screen during a specific phase"
          values={{ phase: phaseString(phase, intl) }}
        />
      </span>
      {showTimer ? (
        <TimerDisplay
          time={phaseSeconds}
          width={92}
          style={{
            fontSize: rem(20),
            fontWeight: 600,
            color: "var(--muted-text)",
          }}
        />
      ) : null}
      {phase !== "SETUP" ? (
        <span className={styles.Round}>
          <span className={styles.RoundDot}>·</span>
          <FormattedMessage
            id="hhm3kX"
            description="The current round of the game."
            defaultMessage="Round {value}"
            values={{ value: round }}
          />
        </span>
      ) : null}
    </div>
  );
}
