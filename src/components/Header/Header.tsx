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
import GameTimer, { PauseIconButton } from "../GameTimer/GameTimer";
import { MapButton } from "../QRCode/QRCodeButton";
import QRCodeButtonWrapper, {
  UndoButtonWrapper,
} from "../QRCode/QRCodeButtonWrapper";
import SettingsButton from "../SettingsModal/SettingsButton";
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
      {archive ? null : <TvBand />}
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
    </React.Fragment>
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
        <span className={styles.PhaseTimer}>
          <TimerDisplay
            time={phaseSeconds}
            width={92}
            style={{
              fontSize: rem(20),
              fontWeight: 700,
              color: "var(--muted-text)",
            }}
          />
        </span>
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

// TV / desktop header (wide screens only): Session window, phase title, and
// the Sys window. The Update window is the footer's panel, moved up here by
// CSS. Replaces the nav bar and top bar on wide screens.
function TvBand() {
  const phase = usePhase();
  const round = useRound();
  const actionLog = useActionLog();
  const timers = useTimers();
  const intl = useIntl();

  const showTimer = phase !== "SETUP" && phase !== "END";
  const phaseStart = getNthMostRecentAction(actionLog, "ADVANCE_PHASE", 1);
  const phaseSeconds = Math.max(
    (timers.game ?? 0) - (phaseStart?.gameSeconds ?? 0),
    0,
  );

  return (
    <div className={styles.TvBand} data-tv-band>
      <div className={styles.Session}>
        <span className="nf" aria-hidden>
          <i />
        </span>
        <span className={`nfTab ${styles.WinTab}`}>
          <FormattedMessage
            id="neonSession"
            description="Label of the TV header window with the game code, round and game clock."
            defaultMessage="Session"
          />
        </span>
        <div className={styles.SessionRows}>
          <div className={styles.SessionRow}>
            <span className={styles.SessionKey}>
              <FormattedMessage
                id="neonCode"
                description="Label for the game code in the TV header."
                defaultMessage="Code"
              />
            </span>
            <QRCodeButtonWrapper />
          </div>
          {phase !== "SETUP" ? (
            <div
              className={`${styles.SessionRow} ${styles.SessionRound}`}
            >
              <span className={styles.SessionPair}>
                <span className={styles.SessionKey}>
                  <FormattedMessage
                    id="neonRound"
                    description="Label for the round number in the TV header."
                    defaultMessage="Round"
                  />
                </span>
                <span className={styles.SessionVal}>{round}</span>
              </span>
              <span className={styles.SessionClock}>
                <GameTimer frozen />
              </span>
            </div>
          ) : null}
        </div>
      </div>
      <div className={styles.TvTitle}>
        <span className={styles.TvPhase}>
          <FormattedMessage
            id="Irm2+w"
            defaultMessage="{phase} Phase"
            description="Text shown on side of screen during a specific phase"
            values={{ phase: phaseString(phase, intl) }}
          />
        </span>
        {showTimer ? (
          <span className={styles.TvPhaseTime}>
            <span className={styles.Diamond} aria-hidden />
            <FormattedMessage
              id="neonPhaseTime"
              description="Label before the time spent in the current phase."
              defaultMessage="Phase"
            />
            <TimerDisplay
              time={phaseSeconds}
              width={80}
              style={{ fontSize: rem(15), fontWeight: 500 }}
            />
            <span className={styles.Diamond} aria-hidden />
          </span>
        ) : null}
      </div>
      <div className={styles.Sys}>
        <span className="nf" aria-hidden>
          <i />
        </span>
        <span className={`nfTab ${styles.WinTab}`}>
          <FormattedMessage
            id="neonSys"
            description="Label of the TV header window with pause, undo and settings."
            defaultMessage="Sys"
          />
        </span>
        <div className={styles.SysButtons}>
          {phase !== "SETUP" && phase !== "END" ? <PauseIconButton /> : null}
          <UndoButtonWrapper keepSlot />
          <MapButton />
          <SettingsButton />
        </div>
      </div>
    </div>
  );
}
