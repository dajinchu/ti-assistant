import { Fragment, ReactNode, use, useEffect, useRef, useState } from "react";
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
import { useFaction } from "../../context/factionDataHooks";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import {
  CombatHint,
  CombatHints,
  getCombatHints,
  getFactionUnits,
  GROUND_UNIT_TYPES,
  SPACE_UNIT_TYPES,
} from "../../util/combatHints";
import { leaderTypeString } from "../../util/strings";
import { rem } from "../../util/util";
import Chip from "../Chip/Chip";
import ChipGroup from "../Chip/ChipGroup";
import {
  CombatParticipant,
  CombatTypeName,
} from "../CombatSection/CombatSection";
import FactionIcon from "../FactionIcon/FactionIcon";
import FormattedDescription from "../FormattedDescription/FormattedDescription";
import { ModalContent } from "../Modal/Modal";
import TechIcon from "../TechIcon/TechIcon";
import UnitIcon from "../Units/Icons";
import UnitStats from "../UnitStats/UnitStats";
import styles from "./CombatHelper.module.scss";

type Tab = "STEPS" | "UNITS";

interface StepGroup {
  label?: ReactNode;
  steps: CombatStep[];
}

const SPACE_STEPS: StepGroup[] = [
  {
    steps: ["SPACE_CANNON_OFFENSE", "START_OF_COMBAT", "ANTI_FIGHTER_BARRAGE"],
  },
  {
    label: <EachRoundLabel />,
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
  { label: <EachRoundLabel />, steps: ["ROLL_DICE", "ASSIGN_HITS"] },
  { label: <AfterCombatLabel />, steps: ["END_OF_COMBAT"] },
];

// Shows the steps of the active combat and which of each player's
// technologies, abilities, leaders and units matter at each step.
export default function CombatHelper({
  perspective,
}: {
  perspective?: FactionId;
}) {
  const activeCombat = useActiveCombat();
  const dataUpdate = useDataUpdate();
  const intl = useIntl();
  const leaders = useLeaders();
  const options = useOptions();
  const { popModal } = use(ModalContext);
  const techs = useTechs();
  const viewOnly = useViewOnly();
  const [tab, setTab] = useState<Tab>("STEPS");
  const [focus, setFocus] = useState<"attacker" | "defender">(
    perspective && perspective === activeCombat?.defender
      ? "defender"
      : "attacker",
  );

  const attacker = useFaction(activeCombat?.attacker ?? "Vuil'raith Cabal");
  const defender = useFaction(activeCombat?.defender ?? "Vuil'raith Cabal");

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

  const stepGroups = activeCombat.type === "SPACE" ? SPACE_STEPS : GROUND_STEPS;
  let stepNumber = 0;

  return (
    <ModalContent
      fullScreenOnMobile
      title={<CombatTypeName type={activeCombat.type} />}
    >
      <div className={styles.CombatHelper} data-focus={focus}>
        <div className={styles.Participants}>
          <div className={styles.Role}>
            <span className={styles.RoleLabel}>
              <FormattedMessage
                id="CKRE5z"
                description="Label for the active player in a combat."
                defaultMessage="Attacker"
              />
            </span>
            <CombatParticipant factionId={activeCombat.attacker} />
          </div>
          vs
          <div className={styles.Role}>
            <span className={styles.RoleLabel}>
              <FormattedMessage
                id="mMtYWF"
                description="Label for the player defending against the active player in a combat."
                defaultMessage="Defender"
              />
            </span>
            <CombatParticipant factionId={activeCombat.defender} />
          </div>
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
        <div className="flexRow" style={{ gap: rem(8), flexWrap: "wrap" }}>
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
          <div className={styles.SideSwitch}>
            <ChipGroup>
              <Chip
                selected={focus === "attacker"}
                toggleFn={() => setFocus("attacker")}
                fontSize={14}
              >
                <FactionIcon factionId={activeCombat.attacker} size={16} />
              </Chip>
              <Chip
                selected={focus === "defender"}
                toggleFn={() => setFocus("defender")}
                fontSize={14}
              >
                <FactionIcon factionId={activeCombat.defender} size={16} />
              </Chip>
            </ChipGroup>
          </div>
        </div>
        {tab === "STEPS" ? (
          <>
            <div className={styles.Steps}>
              {stepGroups.map((group, groupIndex) => (
                <Fragment key={groupIndex}>
                  {group.label ? (
                    <div className={styles.RoundLabel}>{group.label}</div>
                  ) : null}
                  {group.steps.map((step) => {
                    stepNumber++;
                    const forAttacker = attackerHints[step] ?? [];
                    const forDefender = defenderHints[step] ?? [];
                    const empty =
                      forAttacker.length === 0 && forDefender.length === 0;
                    return (
                      <div
                        key={step}
                        className={`${styles.Step} ${empty ? styles.EmptyStep : ""}`}
                      >
                        <span className={styles.StepNumber}>{stepNumber}</span>
                        <span className={styles.StepName}>
                          <StepName step={step} />
                        </span>
                        {!empty ? (
                          <div className={styles.StepHints}>
                            <FactionHints
                              className={styles.AttackerHints}
                              factionId={activeCombat.attacker}
                              hints={forAttacker}
                            />
                            <FactionHints
                              className={styles.DefenderHints}
                              factionId={activeCombat.defender}
                              hints={forDefender}
                            />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </Fragment>
              ))}
            </div>
            <FoldedHints
              className={styles.FoldedAttacker}
              factionId={activeCombat.attacker}
              hints={attackerHints}
            />
            <FoldedHints
              className={styles.FoldedDefender}
              factionId={activeCombat.defender}
              hints={defenderHints}
            />
          </>
        ) : (
          <div className={styles.Units}>
            {[attacker, defender].map((faction, index) => (
              <div
                key={faction.id}
                className={
                  index === 0 ? styles.AttackerHints : styles.DefenderHints
                }
              >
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
    </ModalContent>
  );
}

function FactionHints({
  className,
  factionId,
  hints,
}: {
  className?: string;
  factionId: FactionId;
  hints: CombatHint[];
}) {
  if (hints.length === 0) {
    return null;
  }
  return (
    <div className={`${styles.FactionHints} ${className}`}>
      <span className={styles.FactionLabel}>
        <FactionIcon factionId={factionId} size={18} />
      </span>
      {hints.map((hint) => (
        <HintButton key={hint.key} hint={hint} />
      ))}
    </div>
  );
}

// On narrow screens, lists the other player's items in one place.
function FoldedHints({
  className,
  factionId,
  hints,
}: {
  className?: string;
  factionId: FactionId;
  hints: CombatHints;
}) {
  const unique = new Map<string, CombatHint>();
  for (const stepHints of Object.values(hints)) {
    for (const hint of stepHints) {
      unique.set(hint.key, hint);
    }
  }
  if (unique.size === 0) {
    return null;
  }
  return (
    <div className={`${styles.Folded} ${className}`}>
      <FactionIcon factionId={factionId} size={20} />
      <div className={styles.FactionHints}>
        {Array.from(unique.values()).map((hint) => (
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
      {hint.name}
      {hint.leaderType ? (
        <span className={styles.HintTag}>
          {leaderTypeString(hint.leaderType, intl)}
        </span>
      ) : null}
      {hint.summary ? (
        <span className={styles.HintSummary}>{hint.summary}</span>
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
            <UnitStats stats={hint.unit.stats} type={hint.unit.type} />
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

function EachRoundLabel() {
  return (
    <FormattedMessage
      id="YLIAUQ"
      description="Label for combat steps that repeat every combat round."
      defaultMessage="Each round"
    />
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
