import { CSSProperties, KeyboardEvent, use } from "react";
import { useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { VPNumeral } from "../../../../../../../src/FactionSummary";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import { ModalContent } from "../../../../../../../src/components/Modal/Modal";
import { useOpenMap } from "../../../../../../../src/components/Footer/Footer";
import {
  StrategyCardMini,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import { Strings } from "../../../../../../../src/components/strings";
import { ModalContext } from "../../../../../../../src/context/contexts";
import {
  useLeaders,
  useOptions,
  useRelics,
  useStrategyCards,
  useTechs,
} from "../../../../../../../src/context/dataHooks";
import {
  useAllFactionAlliances,
  useFaction,
  useFactionColors,
  useFactionDisplayNameObject,
  useFactionTechs,
} from "../../../../../../../src/context/factionDataHooks";
import {
  useCompleteOrderedFactionIds,
  useManualFactionVPs,
  useScoredFactionVPs,
} from "../../../../../../../src/context/gameDataHooks";
import { useObjectives } from "../../../../../../../src/context/objectiveDataHooks";
import { useSpeaker } from "../../../../../../../src/context/stateDataHooks";
import MapMenuSVG from "../../../../../../../src/icons/ui/MapMenu";
import { hasTech } from "../../../../../../../src/util/api/techs";
import { getTechColor } from "../../../../../../../src/util/techs";
import { Optional } from "../../../../../../../src/util/types/types";
import { getFactionUnits } from "../../../../../../../src/util/combatHints";
import { getStrategyCardsForFaction } from "../../../../../../../src/util/helpers";
import { leaderTypeString } from "../../../../../../../src/util/strings";
import { useFactionPlanets } from "./FactionPlanets";
import styles from "./Tabs.module.scss";

// The last player looked at, so the choice survives tab switches.
let rememberedPlayer: FactionId | undefined;

// You first, then everyone else in speaker order, as chips above one player's
// read-only sheet. Acting as another player is Play As.
export default function PlayersTab({ factionId }: { factionId: FactionId }) {
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const ordered = [factionId, ...order.filter((id) => id !== factionId)];
  const openMap = useOpenMap();
  const [picked, setPicked] = useState<FactionId | undefined>(rememberedPlayer);

  // Never default to yourself unless you are the only faction: take the first
  // player after you in speaker order.
  const myIndex = order.indexOf(factionId);
  const after =
    order.length > 1 ? order[(myIndex + 1) % order.length] : undefined;
  const viewing =
    picked && ordered.includes(picked) ? picked : (after ?? factionId);

  function choose(id: FactionId) {
    rememberedPlayer = id;
    setPicked(id);
  }

  return (
    <div className={styles.Stack} style={{ gap: "0.5rem" }}>
      <PlayerChips ordered={ordered} selected={viewing} choose={choose} />
      <PlayerDetail factionId={viewing} viewer={factionId} />
      {openMap ? (
        <button className={styles.MapButton} onClick={openMap}>
          <span className={styles.MapIcon}>
            <MapMenuSVG />
          </span>
          <FormattedMessage
            id="xDzJ9/"
            description="Text shown on a button that opens the map."
            defaultMessage="View Map"
          />
        </button>
      ) : null}
    </div>
  );
}

function PlayerChips({
  ordered,
  selected,
  choose,
}: {
  ordered: FactionId[];
  selected: FactionId;
  choose: (id: FactionId) => void;
}) {
  return (
    <div
      className={styles.Chips}
      role="tablist"
      style={{
        gridTemplateColumns: `repeat(${Math.min(ordered.length, 3)}, minmax(0, 1fr))`,
      }}
    >
      {ordered.map((id) => (
        <PlayerChip
          key={id}
          factionId={id}
          selected={id === selected}
          onClick={() => choose(id)}
        />
      ))}
    </div>
  );
}

function PlayerChip({
  factionId,
  selected,
  onClick,
}: {
  factionId: FactionId;
  selected: boolean;
  onClick: () => void;
}) {
  const colors = useFactionColors(factionId);
  const faction = useFaction(factionId);
  return (
    <button
      role="tab"
      aria-selected={selected}
      className={`${styles.Chip} ${selected ? styles.on : ""} ${
        faction?.passed ? styles.passed : ""
      }`}
      style={{ "--fc": colors.color } as CSSProperties}
      onClick={onClick}
    >
      <FactionLabel factionId={factionId} layout="stacked" iconSize={20} />
    </button>
  );
}

// The leaders that belong to this faction, with Keleres' choice of sub faction
// applied.
function useFactionLeaders(factionId: FactionId) {
  const leaders = useLeaders();
  const faction = useFaction(factionId);
  return Object.values(leaders)
    .filter((leader) => leader.faction === factionId)
    .filter((leader) =>
      faction?.startswith?.faction && leader.subFaction
        ? leader.subFaction === faction.startswith.faction
        : true,
    );
}

function LeaderStatus({ factionId }: { factionId: FactionId }) {
  const intl = useIntl();
  const faction = useFaction(factionId);
  // Alliance gives the holder these players' commanders, so it sits here.
  const allianceGivers = useAllFactionAlliances()[factionId] ?? [];
  const list = useFactionLeaders(factionId);
  if (!faction) {
    return null;
  }
  if (list.length === 0 && allianceGivers.length === 0) {
    return null;
  }
  const label = (leader: Leader) => {
    const state =
      leader.state ?? (leader.type === "AGENT" ? "readied" : "locked");
    switch (state) {
      case "locked":
        return intl.formatMessage({
          id: "PgY67X",
          description: "Status of a leader that has not been unlocked yet.",
          defaultMessage: "Locked",
        });
      case "readied":
        return intl.formatMessage({
          id: "x0uDyH",
          description: "Status of a leader that is ready to be used.",
          defaultMessage: "Ready",
        });
      case "exhausted":
        return intl.formatMessage({
          id: "5j0hPQ",
          description: "Label on a component that has been exhausted.",
          defaultMessage: "Exhausted",
        });
      case "purged":
        return intl.formatMessage({
          id: "kcp2UK",
          description: "Status of a leader that has been purged from the game.",
          defaultMessage: "Purged",
        });
    }
  };
  const order: Record<LeaderType, number> = { AGENT: 0, COMMANDER: 1, HERO: 2 };
  const sorted = [...list].sort((a, b) => order[a.type] - order[b.type]);
  return (
    <div className={styles.DetailList}>
      {sorted.map((leader) => {
        const state =
          leader.state ?? (leader.type === "AGENT" ? "readied" : "locked");
        return (
          <InfoItem
            key={leader.id}
            title={leader.name}
            muted={leaderTypeString(leader.type, intl)}
            tag={label(leader)}
            dim={state === "locked" || state === "purged"}
            text={<FormattedDescription description={leader.description} />}
            body={
              <>
                {leader.abilityName ? (
                  <div className={styles.AbilityName}>{leader.abilityName}</div>
                ) : null}
                <FormattedDescription description={leader.description} />
                {leader.unlock ? (
                  <div className={styles.UnitAbilities}>{leader.unlock}</div>
                ) : null}
              </>
            }
          />
        );
      })}
      {allianceGivers.map((giver) => (
        <AllianceLine key={giver} giver={giver} status={label} />
      ))}
    </div>
  );
}

// "[emblem] Jol-Nar · Alliance [Locked]": this player holds Jol-Nar's
// Alliance, which is only useful once Jol-Nar's commander is unlocked.
function AllianceLine({
  giver,
  status,
}: {
  giver: FactionId;
  status: (leader: Leader) => string;
}) {
  const intl = useIntl();
  const names = useFactionDisplayNameObject(giver);
  const leaders = useLeaders();
  const commander = Object.values(leaders).find(
    (leader) => leader.faction === giver && leader.type === "COMMANDER",
  );
  return (
    <div className={styles.DetailLine}>
      <span
        className={styles.DetailMain}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.375rem",
        }}
      >
        <FactionIcon factionId={giver} size={20} />
        {names.shortName}
      </span>
      <span className={styles.DetailMuted}>
        {intl.formatMessage(
          {
            id: "Promissories.Alliance.Title",
            defaultMessage: "{count, plural, one {Alliance} other {Alliances}}",
            description: "Title of Promissory: Alliance",
          },
          { count: 1 },
        )}
      </span>
      {commander ? (
        <span className={styles.Tag}>{status(commander)}</span>
      ) : null}
    </div>
  );
}

function DetailSection({
  title,
  children,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.Stack} style={{ gap: "0.375rem" }}>
      <h3 className={styles.GroupTitle}>{title}</h3>
      {children}
    </div>
  );
}

// What the two of you hold of each other's: Alliance and Support for the
// Throne. Only lines that apply, and nothing at all when none do.
function BetweenUs({
  factionId,
  viewer,
}: {
  factionId: FactionId;
  viewer: FactionId;
}) {
  const options = useOptions();
  const theirs = useFaction(factionId);
  const mine = useFaction(viewer);
  const objectives = useObjectives();
  const support = objectives["Support for the Throne"]?.keyedScorers ?? {};
  const showSupport = !options.hide?.includes("OBJECTIVES");

  const lines: React.ReactNode[] = [];
  if ((theirs?.alliances ?? []).includes(viewer)) {
    lines.push(
      <FormattedMessage
        key="theirAlliance"
        id="3AyLWK"
        description="Line shown when the viewed player holds your Alliance promissory note."
        defaultMessage="Holds your Alliance"
      />,
    );
  }
  if ((mine?.alliances ?? []).includes(factionId)) {
    lines.push(
      <FormattedMessage
        key="myAlliance"
        id="JXq9uU"
        description="Line shown when you hold the viewed player's Alliance promissory note."
        defaultMessage="You hold their Alliance"
      />,
    );
  }
  // Keyed by the player who gave it; the scorer is whoever holds it.
  if (showSupport && (support[viewer] ?? []).includes(factionId)) {
    lines.push(
      <FormattedMessage
        key="theirSupport"
        id="SjDBam"
        description="Line shown when the viewed player holds your Support for the Throne promissory note."
        defaultMessage="Holds your Support for the Throne"
      />,
    );
  }
  if (showSupport && (support[factionId] ?? []).includes(viewer)) {
    lines.push(
      <FormattedMessage
        key="mySupport"
        id="J7mFd1"
        description="Line shown when you hold the viewed player's Support for the Throne promissory note."
        defaultMessage="You hold their Support for the Throne"
      />,
    );
  }
  if (lines.length === 0) {
    return null;
  }
  return (
    <DetailSection
      title={
        <FormattedMessage
          id="UvakpK"
          description="Heading for what the viewed player and you hold of each other's."
          defaultMessage="Between us"
        />
      }
    >
      <div className={styles.DetailList}>
        {lines.map((line, index) => (
          <div
            key={index}
            className={styles.DetailLine}
            style={{ "--edge": "var(--fc)" } as CSSProperties}
          >
            <span className={styles.DetailMain}>{line}</span>
          </div>
        ))}
      </div>
    </DetailSection>
  );
}

// A tappable row: name and tags on top, a few clamped lines of text below.
// Tapping opens the full text. Dimmed rows are not unlocked yet.
function InfoItem({
  title,
  muted,
  tag,
  text,
  dim,
  edge,
  stats,
  body,
}: {
  title: React.ReactNode;
  muted?: React.ReactNode;
  tag?: React.ReactNode;
  text?: React.ReactNode;
  dim?: boolean;
  edge?: string;
  stats?: React.ReactNode;
  // Full text for the modal.
  body: React.ReactNode;
}) {
  const { openModal } = use(ModalContext);
  function open() {
    openModal(
      <ModalContent title={title}>
        <div className={styles.ModalBody}>
          {muted || tag ? (
            <div className={styles.ModalTags}>
              {muted ? (
                <span className={styles.DetailMuted}>{muted}</span>
              ) : null}
              {tag ? <span className={styles.Tag}>{tag}</span> : null}
            </div>
          ) : null}
          {stats}
          {body}
        </div>
      </ModalContent>,
    );
  }
  function onKey(event: KeyboardEvent) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open();
    }
  }
  return (
    <div
      className={`${styles.InfoItem} ${dim ? styles.dimmed : ""}`}
      style={edge ? ({ "--edge": edge } as CSSProperties) : undefined}
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={onKey}
    >
      <div className={styles.InfoTop}>
        <span className={styles.DetailMain}>{title}</span>
        {muted ? <span className={styles.DetailMuted}>{muted}</span> : null}
        {tag ? <span className={styles.Tag}>{tag}</span> : null}
        <span className={styles.ItemChevron} aria-hidden>
          &rsaquo;
        </span>
      </div>
      {stats}
      {text ? <div className={styles.Clamp}>{text}</div> : null}
    </div>
  );
}

function NotResearched() {
  return (
    <FormattedMessage
      id="AT42kr"
      description="Tag on a faction tech or unit upgrade the player has not researched yet."
      defaultMessage="Not researched"
    />
  );
}

function LockedTag() {
  return (
    <FormattedMessage
      id="PgY67X"
      description="Status of a leader that has not been unlocked yet."
      defaultMessage="Locked"
    />
  );
}

function RelicLines({ factionId }: { factionId: FactionId }) {
  const relics = useRelics();
  const options = useOptions();
  const intl = useIntl();
  if (options.hide?.includes("RELICS")) {
    return null;
  }
  const owned = Object.values(relics)
    .filter((relic) => relic.owner === factionId)
    .sort((a, b) => a.name.localeCompare(b.name));
  if (owned.length === 0) {
    return null;
  }
  return (
    <DetailSection
      title={
        <FormattedMessage
          id="pPpzkR"
          description="The title of relic cards."
          defaultMessage="Relics"
        />
      }
    >
      <div className={styles.DetailList}>
        {owned.map((relic) => (
          <InfoItem
            key={relic.id}
            title={relic.name}
            dim={relic.state === "purged"}
            tag={
              relic.state === "purged"
                ? intl.formatMessage({
                    id: "kcp2UK",
                    description:
                      "Status of a leader that has been purged from the game.",
                    defaultMessage: "Purged",
                  })
                : relic.state === "exhausted"
                  ? intl.formatMessage({
                      id: "5j0hPQ",
                      description:
                        "Label on a component that has been exhausted.",
                      defaultMessage: "Exhausted",
                    })
                  : undefined
            }
            body={<FormattedDescription description={relic.description} />}
          />
        ))}
      </div>
    </DetailSection>
  );
}

function StatLine({ stats }: { stats: UnitStats }) {
  const dash = "–";
  return (
    <div className={styles.StatLine}>
      <span>
        <i>
          <FormattedMessage
            id="KigTRK"
            description="Column header for a unit's combat value."
            defaultMessage="Combat"
          />
        </i>
        <b>{stats.combat ?? dash}</b>
      </span>
      <span>
        <i>
          <FormattedMessage
            id="RSEqwu"
            description="Column header for a unit's move value."
            defaultMessage="Move"
          />
        </i>
        <b>{stats.move ?? dash}</b>
      </span>
      <span>
        <i>
          <FormattedMessage
            id="Jo5jjG"
            description="Short column header for a unit's capacity."
            defaultMessage="Cap."
          />
        </i>
        <b>{stats.capacity ?? dash}</b>
      </span>
    </div>
  );
}

function techAsUnit(tech: Tech): Optional<Unit> {
  if (tech.type !== "UPGRADE") {
    return undefined;
  }
  return {
    abilities: tech.abilities,
    description: tech.description,
    expansion: tech.expansion,
    name: tech.name,
    stats: tech.stats,
    type: tech.unitType,
  };
}

function unitText(unit: Unit) {
  const abilities = (unit.abilities ?? []).join(", ");
  if (!abilities && !unit.description) {
    return undefined;
  }
  return (
    <>
      {abilities ? (
        <div className={styles.UnitAbilities}>{abilities}</div>
      ) : null}
      <FormattedDescription description={unit.description} />
    </>
  );
}

function unitBody(unit: Unit) {
  const abilities = (unit.abilities ?? []).join(", ");
  return (
    <>
      {abilities ? (
        <div className={styles.UnitAbilities}>{abilities}</div>
      ) : null}
      <FormattedDescription description={unit.description} />
    </>
  );
}

// Only the faction's own units: what they use now, then the upgrades they
// have not researched yet, dimmed.
function UniqueUnits({ faction }: { faction: Faction }) {
  const intl = useIntl();
  const techs = useTechs();
  const units = getFactionUnits(faction, techs, intl);
  const current: Unit[] = [];
  const upcoming: Unit[] = [];
  for (const base of faction.units) {
    current.push(units[base.type] ?? base);
    const upgradeTech = base.upgrade ? techs[base.upgrade] : undefined;
    if (upgradeTech && !hasTech(faction, upgradeTech)) {
      const upgraded = techAsUnit(upgradeTech);
      if (upgraded) {
        upcoming.push(upgraded);
      }
    }
  }
  if (current.length === 0) {
    return null;
  }
  const render = (unit: Unit, dim: boolean) => (
    <InfoItem
      key={`${dim ? "next" : "now"}-${unit.name}`}
      title={unit.name}
      muted={dim ? undefined : unit.type}
      tag={dim ? <NotResearched /> : undefined}
      dim={dim}
      stats={<StatLine stats={unit.stats} />}
      text={unitText(unit)}
      body={unitBody(unit)}
    />
  );
  return (
    <DetailSection
      title={
        <FormattedMessage
          id="wv1gA8"
          description="Tab showing the units of each player in a combat."
          defaultMessage="Units"
        />
      }
    >
      <div className={styles.DetailList}>
        {current.map((unit) => render(unit, false))}
        {upcoming.map((unit) => render(unit, true))}
      </div>
    </DetailSection>
  );
}

function FactionAbilities({ faction }: { faction: Faction }) {
  const options = useOptions();
  const breakthrough = options.expansions.includes("THUNDERS EDGE")
    ? faction.breakthrough
    : undefined;
  const abilities = faction.abilities ?? [];
  if (abilities.length === 0 && !breakthrough?.name) {
    return null;
  }
  const locked = !breakthrough?.state || breakthrough.state === "locked";
  return (
    <DetailSection
      title={
        <FormattedMessage
          id="PqrdKV"
          description="Heading for the list of a faction's abilities."
          defaultMessage="Abilities"
        />
      }
    >
      <div className={styles.DetailList}>
        {abilities.map((ability) => (
          <InfoItem
            key={ability.name}
            title={ability.name}
            text={<FormattedDescription description={ability.description} />}
            body={<FormattedDescription description={ability.description} />}
          />
        ))}
        {breakthrough?.name ? (
          <InfoItem
            title={breakthrough.name}
            dim={locked}
            muted={
              <FormattedMessage
                id="eQmF5i"
                description="Faction ability introduced in Thunder's Edge that usually includes a tech synergy."
                defaultMessage="Breakthrough"
              />
            }
            tag={locked ? <LockedTag /> : undefined}
            text={
              <FormattedDescription description={breakthrough.description} />
            }
            body={
              <FormattedDescription description={breakthrough.description} />
            }
          />
        ) : null}
      </div>
    </DetailSection>
  );
}

function techBody(tech: Tech) {
  return (
    <>
      {tech.type === "UPGRADE" ? (
        <>
          <StatLine stats={tech.stats} />
          {tech.abilities.length > 0 ? (
            <div className={styles.UnitAbilities}>
              {tech.abilities.join(", ")}
            </div>
          ) : null}
        </>
      ) : null}
      <FormattedDescription description={tech.description} />
    </>
  );
}

const TECH_COLOURS = ["BLUE", "GREEN", "YELLOW", "RED"] as const;

// Owned techs by colour, upgrades, then faction techs; generic ones are just
// names. Faction techs not yet researched sit dimmed at the end.
function TechList({ factionId }: { factionId: FactionId }) {
  const options = useOptions();
  const techs = useTechs();
  const factionTechs = useFactionTechs(factionId);
  if (options.hide?.includes("TECHS")) {
    return null;
  }
  const owned = Array.from(factionTechs)
    .map((id) => techs[id])
    .filter((tech): tech is Tech => !!tech);
  const byName = (a: Tech, b: Tech) => a.name.localeCompare(b.name);
  const isFactionTech = (tech: Tech) =>
    !!tech.faction && tech.type !== "UPGRADE";
  const sorted = [
    ...TECH_COLOURS.flatMap((type) =>
      owned.filter((tech) => tech.type === type && !tech.faction).sort(byName),
    ),
    ...owned.filter((tech) => tech.type === "UPGRADE").sort(byName),
    ...owned.filter(isFactionTech).sort(byName),
  ];
  const ownedIds = new Set(owned.map((tech) => tech.id));
  const missing = Object.values(techs)
    .filter(
      (tech) =>
        tech.faction === factionId &&
        tech.type !== "UPGRADE" &&
        !ownedIds.has(tech.id),
    )
    .sort(byName);
  if (sorted.length === 0 && missing.length === 0) {
    return null;
  }
  return (
    <DetailSection
      title={
        <FormattedMessage
          id="ys7uwX"
          description="Shortened version of technologies."
          defaultMessage="Techs"
        />
      }
    >
      <div className={styles.DetailList}>
        {sorted.map((tech) => (
          <InfoItem
            key={tech.id}
            title={tech.name}
            edge={getTechColor(tech)}
            text={
              isFactionTech(tech) ? (
                <FormattedDescription description={tech.description} />
              ) : undefined
            }
            body={techBody(tech)}
          />
        ))}
        {missing.map((tech) => (
          <InfoItem
            key={tech.id}
            title={tech.name}
            edge={getTechColor(tech)}
            dim
            tag={<NotResearched />}
            text={<FormattedDescription description={tech.description} />}
            body={techBody(tech)}
          />
        ))}
      </div>
    </DetailSection>
  );
}

// One player's sheet: what matters when fighting, defending or dealing with
// them. Read-only. Techs and planets have their own tabs.
function PlayerDetail({
  factionId,
  viewer,
}: {
  factionId: FactionId;
  viewer: FactionId;
}) {
  const colors = useFactionColors(factionId);
  const faction = useFaction(factionId);
  const options = useOptions();
  const speaker = useSpeaker();
  const strategyCards = useStrategyCards();
  const manual = useManualFactionVPs(factionId);
  const scored = useScoredFactionVPs(factionId);
  const { resources, influence } = useFactionPlanets(factionId);

  if (!faction) {
    return null;
  }
  const cards = getStrategyCardsForFaction(strategyCards, factionId);
  const showTokens =
    !options.hide?.includes("COMMAND_COUNTERS") &&
    faction.commandCounters !== undefined;

  return (
    <div
      className={styles.Stack}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <div className={styles.EditHead}>
        <div className={styles.EditTitle}>
          <FactionIcon factionId={factionId} size={28} />
          <FactionLabel
            factionId={factionId}
            className={styles.PlayerNameText}
          />
        </div>
        <VPNumeral value={manual + scored} size={30} />
      </div>
      <div className={styles.PlayerMeta}>
        {cards.map((card) => (
          <StrategyCardMini
            key={card.id}
            number={strategyCardNumber(card)}
            faded={card.used}
            height={30}
            label={card.name}
          />
        ))}
        {faction.passed ? (
          <span className={styles.Tag}>
            <FormattedMessage
              id="1FJW5b"
              description="Shows that the viewing player has passed and takes no more turns this round."
              defaultMessage="Passed"
            />
          </span>
        ) : null}
        {speaker === factionId ? (
          <span className={styles.Tag}>
            <Strings.Speaker />
          </span>
        ) : null}
        {showTokens ? (
          <span className={styles.Tokens}>
            <FormattedMessage
              id="x+prCn"
              description="Tokens used to perform tactical and strategic actions."
              defaultMessage="Command Tokens"
            />
            <b>{faction.commandCounters}</b>
          </span>
        ) : null}
        {options.hide?.includes("PLANETS") ? null : (
          <span className={styles.Totals}>
            <span className={styles.Res}>{resources}</span>
            <span className={styles.Inf}>{influence}</span>
          </span>
        )}
      </div>
      {viewer !== factionId ? (
        <BetweenUs factionId={factionId} viewer={viewer} />
      ) : null}
      <FactionAbilities faction={faction} />
      <DetailSection
        title={
          <FormattedMessage
            id="/MkeMw"
            defaultMessage="Leaders"
            description="Agent, commander, and hero cards."
          />
        }
      >
        <LeaderStatus factionId={factionId} />
      </DetailSection>
      <RelicLines factionId={factionId} />
      <UniqueUnits faction={faction} />
      <TechList factionId={factionId} />
    </div>
  );
}
