import {
  CSSProperties,
  ReactNode,
  use,
  useEffect,
  useRef,
  useState,
} from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { CombatStep } from "../../../server/data/combat";
import { ModalContext } from "../../context/contexts";
import {
  useActiveCombat,
  useLeaders,
  useOptions,
  useTechs,
  useViewOnly,
} from "../../context/dataHooks";
import {
  useFaction,
  useFactionColors,
  useFactions,
} from "../../context/factionDataHooks";
import { useFactionCombatTimer } from "../../Timer";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import {
  CombatHint,
  getCombatHints,
  getCombatPromissories,
  getFactionUnits,
  GROUND_UNIT_TYPES,
  SPACE_UNIT_TYPES,
} from "../../util/combatHints";
import { leaderTypeString } from "../../util/strings";
import { rem } from "../../util/util";
import Chip from "../Chip/Chip";
import ChipGroup from "../Chip/ChipGroup";
import {
  CombatDuration,
  CombatParticipant,
  CombatTypeName,
} from "../CombatSection/CombatSection";
import FactionIcon from "../FactionIcon/FactionIcon";
import FormattedDescription from "../FormattedDescription/FormattedDescription";
import { ModalContent } from "../Modal/Modal";
import TechIcon from "../TechIcon/TechIcon";
import UnitIcon from "../Units/Icons";
import UnitStats from "../UnitStats/UnitStats";
import PromissoryMenuSVG from "../../icons/ui/PromissoryMenu";
import BeamTrace from "../BeamTrace/BeamTrace";
import styles from "./CombatHelper.module.scss";

type Tab = "STEPS" | "UNITS";
// Before the first round, then the steps that repeat each round and after.
type Page = "PRE" | "ROUNDS";

interface StepGroup {
  label?: ReactNode;
  steps: CombatStep[];
}

const SPACE_STEPS: StepGroup[] = [
  {
    steps: ["SPACE_CANNON_OFFENSE", "START_OF_COMBAT", "ANTI_FIGHTER_BARRAGE"],
  },
  {
    steps: ["ANNOUNCE_RETREATS", "ROLL_DICE", "ASSIGN_HITS", "RETREAT"],
  },
  { label: <AfterCombatLabel />, steps: ["END_OF_COMBAT"] },
];

const GROUND_STEPS: StepGroup[] = [
  {
    steps: [
      "BOMBARDMENT",
      "COMMIT_GROUND_FORCES",
      "SPACE_CANNON_DEFENSE",
      "START_OF_COMBAT",
    ],
  },
  { steps: ["ROLL_DICE", "ASSIGN_HITS"] },
  { label: <AfterCombatLabel />, steps: ["END_OF_COMBAT"] },
];

// Shows the steps of the active combat and which of each player's
// technologies, abilities, leaders and units matter at each step.
export default function CombatHelper() {
  const activeCombat = useActiveCombat();
  const dataUpdate = useDataUpdate();
  const intl = useIntl();
  const leaders = useLeaders();
  const options = useOptions();
  const { popModal } = use(ModalContext);
  const techs = useTechs();
  const viewOnly = useViewOnly();
  const [tab, setTab] = useState<Tab>("STEPS");
  const [page, setPage] = useState<Page>("PRE");

  useFactionCombatTimer(activeCombat?.attacker, !!activeCombat);
  useFactionCombatTimer(activeCombat?.defender, !!activeCombat);
  const factions = useFactions();
  const attacker = useFaction(activeCombat?.attacker ?? "Vuil'raith Cabal");
  const defender = useFaction(activeCombat?.defender ?? "Vuil'raith Cabal");
  const attackerColor = useFactionColors(
    activeCombat?.attacker ?? "Vuil'raith Cabal",
  ).color;
  const defenderColor = useFactionColors(
    activeCombat?.defender ?? "Vuil'raith Cabal",
  ).color;

  // Close once the combat ends.
  const hadCombat = useRef(!!activeCombat);
  useEffect(() => {
    if (activeCombat) {
      hadCombat.current = true;
    } else if (hadCombat.current) {
      hadCombat.current = false;
      popModal();
    }
  }, [activeCombat, popModal]);

  if (!activeCombat || !attacker || !defender) {
    return null;
  }

  const hintArgs = {
    combatType: activeCombat.type,
    expansions: options.expansions,
    intl,
    leaders,
    techs,
  };
  const attackerHints = getCombatHints({
    ...hintArgs,
    faction: attacker,
    isAttacker: true,
  });
  const defenderHints = getCombatHints({
    ...hintArgs,
    faction: defender,
    isAttacker: false,
  });

  const promissories = getCombatPromissories({
    attacker: activeCombat.attacker,
    combatType: activeCombat.type,
    defender: activeCombat.defender,
    expansions: options.expansions,
    factions,
  });

  const stepGroups = activeCombat.type === "SPACE" ? SPACE_STEPS : GROUND_STEPS;
  // The first group is the pre-combat page; the rest repeat each round.
  // On TV the each-round page is two columns, split after Roll Dice, so a
  // divider always sits above the steps it heads.
  const pageColumns: StepGroup[][] = (() => {
    if (page === "PRE") {
      return [stepGroups.slice(0, 1)];
    }
    const [rounds = { steps: [] }, ...after] = stepGroups.slice(1);
    const split = rounds.steps.indexOf("ROLL_DICE") + 1;
    return [
      [{ steps: rounds.steps.slice(0, split) }],
      [{ steps: rounds.steps.slice(split) }, ...after],
    ];
  })();
  // Numbers run on across pages.
  let stepNumber = stepGroups
    .slice(0, page === "PRE" ? 0 : 1)
    .reduce((count, group) => count + group.steps.length, 0);

  return (
    <ModalContent
      fullScreenOnMobile
      title={<CombatTypeName type={activeCombat.type} />}
    >
      <div className={styles.CombatHelper}>
        {/* TV: the two duel frames trace in from the VS outwards. */}
        <BeamTrace
          targets={`.${styles.Role}`}
          within={`.${styles.Participants}`}
          origin="center"
          colorVar="--rc"
          zIndex={2000}
          after={250}
        />
        <div className={styles.Participants}>
          <div
            className={`${styles.Role} ${styles.attacker}`}
            style={{ "--rc": attackerColor } as CSSProperties}
          >
            <span className={styles.RoleLabel}>
              <FormattedMessage
                id="CKRE5z"
                description="Label for the active player in a combat."
                defaultMessage="Attacker"
              />
            </span>
            <CombatParticipant factionId={activeCombat.attacker} />
          </div>
          <span className={styles.Vs}>vs</span>
          <div
            className={`${styles.Role} ${styles.defender}`}
            style={{ "--rc": defenderColor } as CSSProperties}
          >
            <span className={styles.RoleLabel}>
              <FormattedMessage
                id="mMtYWF"
                description="Label for the player defending against the active player in a combat."
                defaultMessage="Defender"
              />
            </span>
            <CombatParticipant factionId={activeCombat.defender} />
          </div>
        </div>
        <div
          className={`flexRow ${styles.Toggles}`}
          style={{ gap: rem(8), flexWrap: "wrap" }}
        >
          <ChipGroup>
            <Chip
              selected={tab === "STEPS"}
              toggleFn={() => setTab("STEPS")}
              fontSize={14}
            >
              <FormattedMessage
                id="GwCxnZ"
                description="Tab showing the steps of a combat."
                defaultMessage="Steps"
              />
            </Chip>
            <Chip
              selected={tab === "UNITS"}
              toggleFn={() => setTab("UNITS")}
              fontSize={14}
            >
              <FormattedMessage
                id="wv1gA8"
                description="Tab showing the units of each player in a combat."
                defaultMessage="Units"
              />
            </Chip>
          </ChipGroup>
        </div>
        <div className={styles.Scroll}>
          {tab === "STEPS" ? (
            <>
              <div
                className={`${styles.Steps} ${page === "ROUNDS" ? styles.rounds : ""}`}
              >
                {pageColumns.map((column, columnIndex) => (
                  <div key={columnIndex} className={styles.Column}>
                    {column.map((group, groupIndex) => (
                      <div key={groupIndex} className={styles.Group}>
                        {group.label ? (
                          <div className={styles.RoundLabel}>{group.label}</div>
                        ) : null}
                        {group.steps.map((step) => {
                          stepNumber++;
                          const forAttacker = attackerHints[step] ?? [];
                          const forDefender = defenderHints[step] ?? [];
                          const notes = promissories[step] ?? [];
                          const hasHints =
                            forAttacker.length > 0 ||
                            forDefender.length > 0 ||
                            notes.length > 0;
                          return (
                            <div key={step} className={styles.Step}>
                              <span className={styles.StepNumber}>
                                {stepNumber}
                              </span>
                              <span className={styles.StepName}>
                                <StepName step={step} />
                              </span>
                              {hasHints ? (
                                <div className={styles.StepHints}>
                                  <FactionHints
                                    factionId={activeCombat.attacker}
                                    hints={forAttacker}
                                    side="attacker"
                                  />
                                  <FactionHints
                                    factionId={activeCombat.defender}
                                    hints={forDefender}
                                    side="defender"
                                  />
                                  <PromissoryHints hints={notes} />
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className={styles.Units}>
              {[attacker, defender].map((faction) => (
                <div key={faction.id}>
                  <UnitTable
                    faction={faction}
                    types={
                      activeCombat.type === "SPACE"
                        ? SPACE_UNIT_TYPES
                        : GROUND_UNIT_TYPES
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        <div className={styles.Footer}>
          <span className={styles.Duration}>
            <CombatDuration combat={activeCombat} />
          </span>
          <div className={styles.FooterKeys}>
            {tab === "STEPS" ? (
              page === "PRE" ? (
                <button onClick={() => setPage("ROUNDS")}>
                  <FormattedMessage
                    id="wLA33h"
                    description="Text on a button that goes to the next page."
                    defaultMessage="Next"
                  />{" "}
                  ›
                </button>
              ) : (
                <button onClick={() => setPage("PRE")}>
                  ‹{" "}
                  <FormattedMessage
                    id="LNmymU"
                    description="Text on a button that goes back to the previous page."
                    defaultMessage="Back"
                  />
                </button>
              )
            ) : null}
          </div>
          <button
            className="primary"
            style={{ fontSize: rem(18) }}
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
    </ModalContent>
  );
}

function FactionHints({
  factionId,
  hints,
  side,
}: {
  factionId: FactionId;
  hints: CombatHint[];
  side: "attacker" | "defender";
}) {
  const color = useFactionColors(factionId).color;
  if (hints.length === 0) {
    return null;
  }
  return (
    <div
      className={`${styles.FactionHints} ${styles[side]}`}
      style={{ "--side": color } as CSSProperties}
    >
      <span className={styles.FactionLabel}>
        <FactionIcon factionId={factionId} size={18} />
      </span>
      <div className={styles.HintList}>
        {hints.map((hint) => (
          <HintButton key={hint.key} hint={hint} />
        ))}
      </div>
    </div>
  );
}

// Promissory notes either player might hold.
function PromissoryHints({ hints }: { hints: CombatHint[] }) {
  const intl = useIntl();
  if (hints.length === 0) {
    return null;
  }
  return (
    <div className={styles.FactionHints}>
      <span
        className={styles.FactionLabel}
        title={intl.formatMessage({
          id: "umQLdD",
          description:
            "Tooltip explaining that it is unknown which player holds these promissory notes.",
          defaultMessage: "Promissory note that either player might hold",
        })}
      >
        <span className={styles.UnknownBadge}>?</span>
      </span>
      <div className={styles.HintList}>
        {hints.map((hint) => (
          <HintButton key={hint.key} hint={hint} />
        ))}
      </div>
    </div>
  );
}

function HintButton({ hint }: { hint: CombatHint }) {
  const { openModal } = use(ModalContext);
  const intl = useIntl();
  return (
    <button
      className={styles.Hint}
      onClick={() => openModal(<CombatHintDetails hint={hint} />)}
    >
      {hint.techType && hint.techType !== "UPGRADE" ? (
        <TechIcon type={hint.techType} size={14} />
      ) : null}
      {hint.unit ? <UnitIcon type={hint.unit.type} size={14} /> : null}
      {hint.kind === "PROMISSORY" ? (
        <div style={{ width: rem(14), height: rem(14) }}>
          <PromissoryMenuSVG />
        </div>
      ) : null}
      {hint.name}
      {hint.leaderType ? (
        <span className={styles.HintTag}>
          {leaderTypeString(hint.leaderType, intl)}
        </span>
      ) : null}
      {hint.fromFaction ? (
        <FactionIcon factionId={hint.fromFaction} size={14} />
      ) : null}
    </button>
  );
}

function CombatHintDetails({ hint }: { hint: CombatHint }) {
  return (
    <ModalContent title={hint.unit?.name ?? hint.name}>
      <div
        className="flexColumn"
        style={{
          alignItems: "flex-start",
          maxWidth: rem(480),
          gap: rem(8),
          padding: `${rem(12)} ${rem(16)} ${rem(16)}`,
          textAlign: "left",
        }}
      >
        {hint.description ? (
          <FormattedDescription description={hint.description} />
        ) : null}
        {hint.unit ? (
          <>
            {(hint.unit.abilities ?? []).map((ability) => (
              <div key={ability} style={{ fontFamily: "var(--main-font)" }}>
                {ability}
              </div>
            ))}
            <UnitStats
              stats={hint.unit.stats}
              type={hint.unit.type}
              className={styles.UnitStats}
            />
          </>
        ) : null}
      </div>
    </ModalContent>
  );
}

function UnitTable({
  faction,
  types,
}: {
  faction: Faction;
  types: UnitType[];
}) {
  const intl = useIntl();
  const techs = useTechs();
  const units = getFactionUnits(faction, techs, intl);
  return (
    <table className={styles.UnitTable}>
      <thead>
        <tr>
          <th>
            <FactionIcon factionId={faction.id} size={18} />
          </th>
          <th className={styles.Combat}>
            <FormattedMessage
              id="KigTRK"
              description="Column header for a unit's combat value."
              defaultMessage="Combat"
            />
          </th>
          <th />
        </tr>
      </thead>
      <tbody>
        {types.map((type) => {
          const unit = units[type];
          if (!unit) {
            return null;
          }
          return (
            <tr key={type}>
              <td>{unit.name}</td>
              <td className={styles.Combat}>{unit.stats.combat ?? "–"}</td>
              <td style={{ fontSize: rem(12) }}>
                {(unit.abilities ?? []).join(", ")}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function AfterCombatLabel() {
  return (
    <FormattedMessage
      id="M4uqrI"
      description="Label for combat steps that happen after a combat ends."
      defaultMessage="After combat"
    />
  );
}

function StepName({ step }: { step: CombatStep }) {
  switch (step) {
    case "SPACE_CANNON_OFFENSE":
      return (
        <FormattedMessage
          id="ND+xJI"
          description="Name of the Space Cannon Offense step of a tactical action."
          defaultMessage="Space Cannon Offense"
        />
      );
    case "START_OF_COMBAT":
      return (
        <FormattedMessage
          id="k5sXtA"
          description="Label for abilities used at the start of a combat."
          defaultMessage="Start of combat"
        />
      );
    case "ANTI_FIGHTER_BARRAGE":
      return (
        <FormattedMessage
          id="cj8wka"
          description="Name of the Anti-Fighter Barrage step of a space combat."
          defaultMessage="Anti-Fighter Barrage"
        />
      );
    case "ANNOUNCE_RETREATS":
      return (
        <FormattedMessage
          id="JD52wC"
          description="Name of the Announce Retreats step of a space combat."
          defaultMessage="Announce Retreats"
        />
      );
    case "ROLL_DICE":
      return (
        <FormattedMessage
          id="VGNeTk"
          description="Name of the Roll Dice step of a combat."
          defaultMessage="Roll Dice"
        />
      );
    case "ASSIGN_HITS":
      return (
        <FormattedMessage
          id="NVROOz"
          description="Name of the Assign Hits step of a combat."
          defaultMessage="Assign Hits"
        />
      );
    case "RETREAT":
      return (
        <FormattedMessage
          id="qUri/M"
          description="Name of the Retreat step of a space combat."
          defaultMessage="Retreat"
        />
      );
    case "END_OF_COMBAT":
      return (
        <FormattedMessage
          id="h5+alf"
          description="Label for abilities used at the end of a combat."
          defaultMessage="End of combat"
        />
      );
    case "BOMBARDMENT":
      return (
        <FormattedMessage
          id="/Re2xx"
          description="Name of the Bombardment step of an invasion."
          defaultMessage="Bombardment"
        />
      );
    case "COMMIT_GROUND_FORCES":
      return (
        <FormattedMessage
          id="0Vjqa7"
          description="Name of the Commit Ground Forces step of an invasion."
          defaultMessage="Commit Ground Forces"
        />
      );
    case "SPACE_CANNON_DEFENSE":
      return (
        <FormattedMessage
          id="/UW/HL"
          description="Name of the Space Cannon Defense step of an invasion."
          defaultMessage="Space Cannon Defense"
        />
      );
  }
}
