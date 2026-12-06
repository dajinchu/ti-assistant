import dynamic from "next/dynamic";
import { CSSProperties, KeyboardEvent, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { VPNumeral } from "../../../../../../../src/FactionSummary";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import { useOpenMap } from "../../../../../../../src/components/Footer/Footer";
import {
  StrategyCardMini,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import { Strings } from "../../../../../../../src/components/strings";
import {
  useAttachments,
  useLeaders,
  useOptions,
  usePlanets,
  useRelics,
  useStrategyCards,
  useTechs,
} from "../../../../../../../src/context/dataHooks";
import {
  useAllFactionAlliances,
  useFaction,
  useFactionColors,
  useFactionDisplayNameObject,
} from "../../../../../../../src/context/factionDataHooks";
import {
  useCompleteOrderedFactionIds,
  useManualFactionVPs,
  useScoredFactionVPs,
} from "../../../../../../../src/context/gameDataHooks";
import { useObjectives } from "../../../../../../../src/context/objectiveDataHooks";
import { useSpeaker } from "../../../../../../../src/context/stateDataHooks";
import MapMenuSVG from "../../../../../../../src/icons/ui/MapMenu";
import { getFactionUnits } from "../../../../../../../src/util/combatHints";
import { getStrategyCardsForFaction } from "../../../../../../../src/util/helpers";
import {
  applyAllPlanetAttachments,
  filterToClaimedPlanets,
} from "../../../../../../../src/util/planets";
import { leaderTypeString } from "../../../../../../../src/util/strings";
import { useFactionPlanets } from "./FactionPlanets";
import styles from "./Tabs.module.scss";

const FactionPanel = dynamic(
  () => import("../../../../../../../src/components/FactionPanel"),
  {
    loading: () => <span className="popupIcon">&#x24D8;</span>,
    ssr: false,
  },
);

// You first, then everyone else in speaker order. Tapping a row opens a read-only look at that
// player without leaving the tab. Acting as another player is Play As.
export default function PlayersTab({ factionId }: { factionId: FactionId }) {
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const ordered = [factionId, ...order.filter((id) => id !== factionId)];
  const openMap = useOpenMap();
  const [viewing, setViewing] = useState<FactionId | undefined>(undefined);

  if (viewing) {
    return (
      <PlayerDetail
        factionId={viewing}
        viewer={factionId}
        back={() => setViewing(undefined)}
      />
    );
  }

  return (
    <div className={styles.Stack} style={{ gap: "0.375rem" }}>
      {ordered.map((id) => (
        <PlayerRow
          key={id}
          factionId={id}
          isYou={id === factionId}
          open={() => setViewing(id)}
        />
      ))}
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
  return (
    <div className={styles.DetailList}>
      {list.map((leader) => (
        <div key={leader.id} className={styles.DetailLine}>
          <span className={styles.DetailMain}>{leader.name}</span>
          <span className={styles.DetailMuted}>
            {leaderTypeString(leader.type, intl)}
          </span>
          <span
            className={`${styles.Tag} ${
              leader.state === "purged" ? styles.dim : ""
            }`}
          >
            {label(leader)}
          </span>
        </div>
      ))}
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
          <div
            key={relic.id}
            className={styles.DetailLine}
            style={relic.state === "purged" ? { opacity: 0.5 } : undefined}
          >
            <span className={styles.DetailMain}>{relic.name}</span>
            {relic.state === "purged" || relic.state === "exhausted" ? (
              <span className={styles.Tag}>
                {relic.state === "purged"
                  ? intl.formatMessage({
                      id: "kcp2UK",
                      description:
                        "Status of a leader that has been purged from the game.",
                      defaultMessage: "Purged",
                    })
                  : intl.formatMessage({
                      id: "5j0hPQ",
                      description:
                        "Label on a component that has been exhausted.",
                      defaultMessage: "Exhausted",
                    })}
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </DetailSection>
  );
}

const UNIT_ORDER: UnitType[] = [
  "War Sun",
  "Flagship",
  "Dreadnought",
  "Carrier",
  "Cruiser",
  "Destroyer",
  "Fighter",
  "Mech",
  "Infantry",
  "PDS",
  "Space Dock",
];

// Each unit the faction uses right now, with upgrades and faction units
// already applied.
function UnitStatTable({ faction }: { faction: Faction }) {
  const intl = useIntl();
  const techs = useTechs();
  const units = getFactionUnits(faction, techs, intl);
  const upgradeNames = new Set(
    Object.values(techs)
      .filter((tech) => tech.type === "UPGRADE")
      .map((tech) => tech.name),
  );
  const dash = "–";
  return (
    <div className={styles.UnitTable}>
      <div className={`${styles.UnitHead}`}>
        <span>
          <FormattedMessage
            id="cLcQiC"
            description="Column header for the name of a unit."
            defaultMessage="Unit"
          />
        </span>
        <span>
          <FormattedMessage
            id="KigTRK"
            description="Column header for a unit's combat value."
            defaultMessage="Combat"
          />
        </span>
        <span>
          <FormattedMessage
            id="RSEqwu"
            description="Column header for a unit's move value."
            defaultMessage="Move"
          />
        </span>
        <span>
          <FormattedMessage
            id="Jo5jjG"
            description="Short column header for a unit's capacity."
            defaultMessage="Cap."
          />
        </span>
      </div>
      {UNIT_ORDER.map((type) => {
        const unit = units[type];
        if (!unit) {
          return null;
        }
        const upgraded = type !== "War Sun" && upgradeNames.has(unit.name);
        const abilities = (unit.abilities ?? []).join(", ");
        return (
          <div
            key={type}
            className={`${styles.UnitRow} ${upgraded ? styles.upgraded : ""}`}
          >
            <span className={styles.UnitName}>{unit.name}</span>
            <span className={styles.UnitStat}>{unit.stats.combat ?? dash}</span>
            <span className={styles.UnitStat}>{unit.stats.move ?? dash}</span>
            <span className={styles.UnitStat}>
              {unit.stats.capacity ?? dash}
            </span>
            {abilities ? (
              <span className={styles.UnitAbilities}>{abilities}</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function FactionAbilities({ faction }: { faction: Faction }) {
  const options = useOptions();
  const [open, setOpen] = useState(false);
  const breakthrough = options.expansions.includes("THUNDERS EDGE")
    ? faction.breakthrough
    : undefined;
  if ((faction.abilities ?? []).length === 0 && !breakthrough?.name) {
    return null;
  }
  return (
    <div className={styles.Stack} style={{ gap: "0.375rem" }}>
      <button
        className={styles.Disclosure}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <FormattedMessage
          id="PqrdKV"
          description="Heading for the list of a faction's abilities."
          defaultMessage="Abilities"
        />
        <span aria-hidden>{open ? "▴" : "▾"}</span>
      </button>
      {open ? (
        <div className={styles.DetailList}>
          {(faction.abilities ?? []).map((ability) => (
            <div key={ability.name} className={styles.AbilityCard}>
              <div className={styles.AbilityName}>{ability.name}</div>
              <FormattedDescription description={ability.description} />
            </div>
          ))}
          {breakthrough?.name ? (
            <div className={styles.AbilityCard}>
              <div className={styles.AbilityName}>
                {breakthrough.name}
                <span className={styles.DetailMuted}>
                  <FormattedMessage
                    id="eQmF5i"
                    description="Faction ability introduced in Thunder's Edge that usually includes a tech synergy."
                    defaultMessage="Breakthrough"
                  />
                </span>
              </div>
              <FormattedDescription description={breakthrough.description} />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// One player's sheet: what matters when fighting, defending or dealing with
// them. Read-only. Techs and planets have their own tabs.
function PlayerDetail({
  factionId,
  viewer,
  back,
}: {
  factionId: FactionId;
  viewer: FactionId;
  back: () => void;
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
        <button onClick={back}>
          &lsaquo;{" "}
          <FormattedMessage
            id="LNmymU"
            description="Text on a button that goes back to the previous page."
            defaultMessage="Back"
          />
        </button>
        <div className={styles.EditTitle}>
          <FactionIcon factionId={factionId} size={28} />
          <FactionLabel
            factionId={factionId}
            className={styles.PlayerNameText}
          />
          <span className={styles.Info}>
            <FactionPanel factionId={factionId} options={options} readOnly />
          </span>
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
      <DetailSection
        title={
          <FormattedMessage
            id="wv1gA8"
            description="Tab showing the units of each player in a combat."
            defaultMessage="Units"
          />
        }
      >
        <UnitStatTable faction={faction} />
      </DetailSection>
      <FactionAbilities faction={faction} />
    </div>
  );
}

function PlayerRow({
  factionId,
  isYou,
  open,
}: {
  factionId: FactionId;
  isYou: boolean;
  open: () => void;
}) {
  const colors = useFactionColors(factionId);
  const faction = useFaction(factionId);
  const options = useOptions();
  const speaker = useSpeaker();
  const strategyCards = useStrategyCards();
  const planets = usePlanets();
  const attachments = useAttachments();
  const manual = useManualFactionVPs(factionId);
  const scored = useScoredFactionVPs(factionId);
  const hero = useFactionLeaders(factionId).find(
    (leader) => leader.type === "HERO",
  );

  if (!faction) {
    return null;
  }

  const cards = getStrategyCardsForFaction(strategyCards, factionId);
  let resources = 0;
  let influence = 0;
  for (const planet of applyAllPlanetAttachments(
    filterToClaimedPlanets(planets, factionId),
    attachments,
  )) {
    resources += planet.resources;
    influence += planet.influence;
  }

  function onKey(event: KeyboardEvent) {
    if (event.target === event.currentTarget && event.key === "Enter") {
      open();
    }
  }

  return (
    <div
      className={`${styles.PlayerRow} ${isYou ? styles.you : ""} ${
        faction.passed ? styles.passed : ""
      }`}
      style={{ "--fc": colors.color } as CSSProperties}
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={onKey}
    >
      <div className={styles.PlayerVP}>
        <VPNumeral value={manual + scored} size={34} />
      </div>
      <div className={styles.PlayerBody}>
        <div className={styles.PlayerName}>
          <FactionIcon factionId={factionId} size={24} />
          <FactionLabel
            factionId={factionId}
            className={styles.PlayerNameText}
          />
          <span
            className={styles.Info}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <FactionPanel factionId={factionId} options={options} />
          </span>
          {isYou ? (
            <span className={styles.YouMark}>
              <FormattedMessage
                id="zyqCgd"
                description="Marker for the player whose page is being viewed."
                defaultMessage="You"
              />
            </span>
          ) : null}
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
          {speaker === factionId ? (
            <span className={styles.Tag}>
              <Strings.Speaker />
            </span>
          ) : null}
          {faction.passed ? (
            <span className={styles.Tag}>
              <FormattedMessage
                id="7ECd6J"
                description="Text on a button that will pass."
                defaultMessage="Pass"
              />
            </span>
          ) : null}
          {hero?.state === "readied" || hero?.state === "exhausted" ? (
            <span className={`${styles.Tag} ${styles.HeroTag}`}>
              <FormattedMessage
                id="AskOfr"
                description="Badge on a player's row when their hero is unlocked."
                defaultMessage="Hero unlocked"
              />
            </span>
          ) : null}
          {hero?.state === "purged" ? (
            <span className={`${styles.Tag} ${styles.dim}`}>
              <FormattedMessage
                id="vG/Y0H"
                description="Badge on a player's row when their hero has been purged."
                defaultMessage="Hero purged"
              />
            </span>
          ) : null}
          <span className={styles.Totals}>
            <span className={styles.Res}>{resources}</span>
            <span className={styles.Inf}>{influence}</span>
          </span>
        </div>
      </div>
      <span className={styles.Chevron} aria-hidden>
        &rsaquo;
      </span>
    </div>
  );
}
