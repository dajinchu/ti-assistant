import { CSSProperties, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import { useOptions } from "../../../../../../../src/context/dataHooks";
import {
  useAllFactionColors,
  useFactions,
} from "../../../../../../../src/context/factionDataHooks";
import { useCompleteOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import {
  useObjective,
  useObjectiveRevealOrder,
  useObjectives,
} from "../../../../../../../src/context/objectiveDataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import { computeVPs } from "../../../../../../../src/util/factions";
import { objectiveTypeString } from "../../../../../../../src/util/strings";
import {
  Dots,
  LedgerPage,
  LedgerRow,
  PageText,
  PickRow,
  SectionLabel,
  stagePoints,
  usePlayerName,
} from "./Ledger";
import ledger from "./Ledger.module.scss";
import NeonWindow from "./NeonWindow";
import OtherVPs from "./OtherVPs";
import { SecretTab } from "./SecretTab";
import { SUPPORT } from "./notes";
import styles from "./Tabs.module.scss";

export function Emblem({
  factionId,
  lit,
  size = 26,
  onClick,
  disabled,
  selected,
  label,
}: {
  factionId: FactionId;
  lit: boolean;
  size?: number;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
  label?: string;
}) {
  const colors = useAllFactionColors();
  const className = `${styles.Emblem} ${lit ? styles.lit : ""} ${
    selected ? styles.picked : ""
  }`;
  const style = { "--fc": colors[factionId]?.color } as CSSProperties;
  if (onClick) {
    return (
      <button
        className={`${className} ${styles.EmblemButton}`}
        style={style}
        onClick={onClick}
        disabled={disabled}
        aria-pressed={lit}
        aria-label={label}
        title={label}
      >
        <FactionIcon factionId={factionId} size={size} />
      </button>
    );
  }
  return (
    <span className={className} style={style}>
      <FactionIcon factionId={factionId} size={size} />
    </span>
  );
}

function canScore(objective: Objective, factionId: FactionId) {
  if (objective.max && (objective.scorers ?? []).length >= objective.max) {
    return false;
  }
  return (
    !(objective.scorers ?? []).includes(factionId) || !!objective.repeatable
  );
}

// Everyone's total in one row, in speaker order; the viewer's lit.
function Standings({
  order,
  factionId,
}: {
  order: FactionId[];
  factionId: FactionId;
}) {
  const factions = useFactions();
  const objectives = useObjectives();
  const options = useOptions();
  const colors = useAllFactionColors();
  const name = usePlayerName();
  const target = options["victory-points"] || 10;
  return (
    <div className={ledger.Standings}>
      <em className={ledger.WinLine} aria-hidden>
        {target}
      </em>
      {order.map((id) => {
        const vps = computeVPs(factions, id, objectives);
        const fill = Math.max(0, Math.min(1, vps / target));
        return (
          <div
            key={id}
            className={ledger.Standing}
            data-you={id === factionId ? "" : undefined}
            style={
              { "--fc": colors[id]?.color, "--fill": fill } as CSSProperties
            }
          >
            <div className={ledger.Column}>
              <b>{vps}</b>
              <i aria-hidden />
            </div>
            <span>{name(id)}</span>
          </div>
        );
      })}
    </div>
  );
}

// The viewer's total and where it comes from. Derived only: the manual
// correction lives on the main screen's Objectives page.
function YourPoints({ factionId }: { factionId: FactionId }) {
  const intl = useIntl();
  const factions = useFactions();
  const objectives = useObjectives();
  const options = useOptions();
  const colors = useAllFactionColors();
  const color = colors[factionId]?.color ?? "var(--neon-violet)";

  const total = computeVPs(factions, factionId, objectives);
  const target = options["victory-points"] || 10;
  const pointsFrom = (obj: Objective) =>
    (obj.scorers ?? []).filter((id) => id === factionId).length * obj.points;
  const sum = (filter: (obj: Objective) => boolean) =>
    Object.values(objectives)
      .filter(filter)
      .reduce((total, obj) => total + pointsFrom(obj), 0);

  const parts: { key: string; label: string; value: number }[] = [
    {
      key: "public",
      label: intl.formatMessage({
        id: "Q5RisO",
        description: "Heading above the public objectives a player can score.",
        defaultMessage: "Public",
      }),
      value: sum(
        (obj) => obj.type === "STAGE ONE" || obj.type === "STAGE TWO",
      ),
    },
    {
      key: "secret",
      label: intl.formatMessage({
        id: "CGZwXC",
        description: "Heading above the secret objectives a player can score.",
        defaultMessage: "Secret",
      }),
      value: sum((obj) => obj.type === "SECRET"),
    },
  ];
  if (objectives[SUPPORT]) {
    parts.push({
      key: "support",
      label: intl.formatMessage({
        id: "neonVpSupport",
        description:
          "Short label for victory points from Support for the Throne in a player's points breakdown.",
        defaultMessage: "Support",
      }),
      value: sum((obj) => obj.id === SUPPORT),
    });
  }
  if (objectives["Custodians Token"]) {
    parts.push({
      key: "custodians",
      label: intl.formatMessage({
        id: "neonVpCustodians",
        description:
          "Short label for the victory point from the Custodians token in a player's points breakdown.",
        defaultMessage: "Custodians",
      }),
      value: sum((obj) => obj.id === "Custodians Token"),
    });
  }
  if (objectives["Imperial Point"]) {
    parts.push({
      key: "imperial",
      label: intl.formatMessage({
        id: "neonVpImperial",
        description:
          "Short label for victory points from the Imperial strategy card in a player's points breakdown.",
        defaultMessage: "Imperial",
      }),
      value: sum((obj) => obj.id === "Imperial Point"),
    });
  }
  // Anything else the app counts (agendas, relics…), only when it counts.
  for (const obj of Object.values(objectives)) {
    if (
      obj.type !== "OTHER" ||
      obj.id === SUPPORT ||
      obj.id === "Custodians Token" ||
      obj.id === "Imperial Point"
    ) {
      continue;
    }
    const value = pointsFrom(obj);
    if (value !== 0) {
      parts.push({ key: obj.id, label: obj.name, value });
    }
  }
  const manual = factions[factionId]?.vps ?? 0;
  if (manual !== 0) {
    parts.push({
      key: "manual",
      label: intl.formatMessage({
        id: "neonVpAdjusted",
        description:
          "Short label for victory points added or removed by hand on the main screen, in a player's points breakdown.",
        defaultMessage: "Adjusted",
      }),
      value: manual,
    });
  }

  return (
    <NeonWindow
      compact
      color={color}
      label={
        <FormattedMessage
          id="neonYourPoints"
          description="Title of the window showing the viewing player's victory points and where they came from."
          defaultMessage="Your points"
        />
      }
    >
      <div className={ledger.Total} style={{ "--fc": color } as CSSProperties}>
        <b>{total}</b>
        <span>
          <FormattedMessage
            id="neonVpOf"
            description="Shown after a player's victory point total: how many points win the game."
            defaultMessage="of {target}"
            values={{ target: options["victory-points"] }}
          />
        </span>
      </div>
      <div
        className={ledger.Meter}
        style={{ "--fc": color } as CSSProperties}
        aria-hidden
      >
        {Array.from({ length: target }, (_, i) => (
          <i key={i} data-on={i < total ? "" : undefined} />
        ))}
      </div>
      <div
        className={ledger.Breakdown}
        style={{ "--fc": color } as CSSProperties}
      >
        {parts.map((part) => (
          <div
            key={part.key}
            className={ledger.Bar}
            data-zero={part.value === 0 ? "" : undefined}
          >
            <span>{part.label}</span>
            <i aria-hidden>
              {Array.from({ length: Math.max(0, part.value) }, (_, i) => (
                <b key={i} />
              ))}
            </i>
            <em>{part.value}</em>
          </div>
        ))}
      </div>
    </NeonWindow>
  );
}

// A page for one public objective: what it asks, and who has scored it.
// Each player toggles with one tap.
function ObjectivePage({
  objectiveId,
  order,
  onClose,
}: {
  objectiveId: ObjectiveId;
  order: FactionId[];
  onClose: () => void;
}) {
  const intl = useIntl();
  const dataUpdate = useDataUpdate();
  const objective = useObjective(objectiveId);
  if (!objective) {
    return null;
  }
  const scorers = objective.scorers ?? [];
  return (
    <LedgerPage title={objective.name} onClose={onClose}>
      <PageText>
        <span className={ledger.Dim}>{stagePoints(objective, intl)}</span>
        <span>
          <FormattedDescription description={objective.description} />
        </span>
      </PageText>
      <SectionLabel color="var(--neon-dim)">
        <FormattedMessage
          id="neonScoredBy"
          description="Heading above the list of players who have scored an objective."
          defaultMessage="Scored by"
        />
      </SectionLabel>
      <div className={ledger.List}>
        {order.map((id) => {
          const scored = scorers.includes(id);
          return (
            <PickRow
              key={id}
              factionId={id}
              on={scored}
              disabled={!scored && !canScore(objective, id)}
              state={
                scored ? (
                  <FormattedMessage
                    id="neonScored"
                    description="Small state word beside a player who has scored an objective."
                    defaultMessage="Scored"
                  />
                ) : null
              }
              onClick={() =>
                dataUpdate(
                  scored
                    ? Events.UnscoreObjectiveEvent(id, objective.id)
                    : Events.ScoreObjectiveEvent(id, objective.id),
                )
              }
            />
          );
        })}
      </div>
    </LedgerPage>
  );
}

// The Objectives tab: a ledger of who has how many points and why. Scoring
// happens in the status phase (and on Imperial); every row here opens a page
// to correct it.
export default function ObjectivesTab({ factionId }: { factionId: FactionId }) {
  const intl = useIntl();
  const objectives = useObjectives();
  const revealOrder = useObjectiveRevealOrder();
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const [open, setOpen] = useState<ObjectiveId>();

  const all = Object.values(objectives);
  const revealed = (type: ObjectiveType) =>
    all
      .filter((obj) => obj.type === type && obj.selected)
      .sort((a, b) => {
        const ra = revealOrder[a.id];
        const rb = revealOrder[b.id];
        if (ra && rb) {
          return ra - rb;
        }
        if (ra || rb) {
          return ra ? 1 : -1;
        }
        return a.name.localeCompare(b.name);
      });

  return (
    <div className={ledger.Tab}>
      <Standings order={order} factionId={factionId} />
      <YourPoints factionId={factionId} />
      {[
        {
          type: "STAGE ONE" as const,
          color: "var(--neon-orange)",
        },
        {
          type: "STAGE TWO" as const,
          color: "var(--neon-blue)",
        },
      ].map(({ type, color }) => {
        const list = revealed(type);
        if (list.length === 0) {
          return null;
        }
        return (
          <section key={type} className={ledger.Section}>
            <SectionLabel color={color}>
              {objectiveTypeString(type, intl)}
            </SectionLabel>
            {list.map((objective) => {
              const scorers = objective.scorers ?? [];
              const mine = scorers.includes(factionId);
              return (
                <LedgerRow
                  key={objective.id}
                  mark={mine}
                  lit={mine}
                  title={objective.name}
                  detail={
                    <FormattedDescription
                      description={objective.description}
                    />
                  }
                  side={
                    <Dots
                      order={order}
                      viewer={factionId}
                      on={(id) => scorers.includes(id)}
                    />
                  }
                  onClick={() => setOpen(objective.id)}
                />
              );
            })}
          </section>
        );
      })}
      <SecretTab factionId={factionId} />
      <OtherVPs factionId={factionId} />
      {open ? (
        <ObjectivePage
          objectiveId={open}
          order={order}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
    </div>
  );
}

