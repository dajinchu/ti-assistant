import dynamic from "next/dynamic";
import { CSSProperties, KeyboardEvent, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { VPNumeral } from "../../../../../../../src/FactionSummary";
import FactionIcon from "../../../../../../../src/components/FactionIcon/FactionIcon";
import {
  StrategyCardMini,
  strategyCardNumber,
} from "../../../../../../../src/components/StrategyCardMark/StrategyCardMark";
import { Strings } from "../../../../../../../src/components/strings";
import { useOpenMap } from "../../../../../../../src/components/Footer/Footer";
import {
  useAttachments,
  useLeaders,
  useOptions,
  usePlanets,
  useStrategyCards,
  useTechs,
} from "../../../../../../../src/context/dataHooks";
import {
  useAllFactionAlliances,
  useFaction,
  useFactionColors,
  useFactionDisplayNameObject,
  useFactions,
} from "../../../../../../../src/context/factionDataHooks";
import {
  useCompleteOrderedFactionIds,
  useManualFactionVPs,
  useScoredFactionVPs,
} from "../../../../../../../src/context/gameDataHooks";
import { useObjectives } from "../../../../../../../src/context/objectiveDataHooks";
import { useSpeaker } from "../../../../../../../src/context/stateDataHooks";
import MapMenuSVG from "../../../../../../../src/icons/ui/MapMenu";
import { getStrategyCardsForFaction } from "../../../../../../../src/util/helpers";
import {
  applyAllPlanetAttachments,
  filterToClaimedPlanets,
} from "../../../../../../../src/util/planets";
import { leaderTypeString } from "../../../../../../../src/util/strings";
import { getTechColor } from "../../../../../../../src/util/techs";
import { objectEntries } from "../../../../../../../src/util/util";
import FactionLabel from "../../../../../../../src/components/FactionLabel/FactionLabel";
import { TechRow } from "../../../../../../../src/TechRow";
import { ReadOnlyPlanetCards, useFactionPlanets } from "./FactionPlanets";
import { Emblem } from "./ObjectivesTab";
import { FactionTechBlock } from "./TechsTab";
import styles from "./Tabs.module.scss";

const FactionPanel = dynamic(
  () => import("../../../../../../../src/components/FactionPanel"),
  {
    loading: () => <span className="popupIcon">&#x24D8;</span>,
    ssr: false,
  },
);

type PlayersView = "player" | "tech";
const VIEW_KEY = "tia.playersView";

function getPlayersView(): PlayersView {
  if (typeof window === "undefined") {
    return "player";
  }
  return window.localStorage.getItem(VIEW_KEY) === "tech" ? "tech" : "player";
}

function setPlayersView(view: PlayersView) {
  try {
    window.localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Private mode: the choice just won't stick.
  }
}

// You first, then everyone else in speaker order. Tapping a row opens a read-only look at that
// player without leaving the tab. Acting as another player is Play As.
export default function PlayersTab({ factionId }: { factionId: FactionId }) {
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const ordered = [factionId, ...order.filter((id) => id !== factionId)];
  const openMap = useOpenMap();
  const [viewing, setViewing] = useState<FactionId | undefined>(undefined);
  const [view, setView] = useState<PlayersView>(getPlayersView);

  if (viewing) {
    return (
      <PlayerDetail
        factionId={viewing}
        isYou={viewing === factionId}
        back={() => setViewing(undefined)}
      />
    );
  }

  function choose(next: PlayersView) {
    setView(next);
    setPlayersView(next);
  }

  return (
    <div className={styles.Stack} style={{ gap: "0.375rem" }}>
      <div className={styles.ViewSwitch} role="tablist">
        <button
          role="tab"
          aria-selected={view === "player"}
          className={view === "player" ? styles.on : ""}
          onClick={() => choose("player")}
        >
          <FormattedMessage
            id="UQxooV"
            description="Switch that lists everything grouped by player."
            defaultMessage="By player"
          />
        </button>
        <button
          role="tab"
          aria-selected={view === "tech"}
          className={view === "tech" ? styles.on : ""}
          onClick={() => choose("tech")}
        >
          <FormattedMessage
            id="tRSmnH"
            description="Switch that lists every owned tech with the players who own it."
            defaultMessage="By tech"
          />
        </button>
      </div>
      {view === "tech" ? <TechsByTech order={ordered} /> : null}
      {view === "player"
        ? ordered.map((id) => (
            <PlayerRow
              key={id}
              factionId={id}
              isYou={id === factionId}
              open={() => setViewing(id)}
            />
          ))
        : null}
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

function LeaderStatus({ factionId }: { factionId: FactionId }) {
  const intl = useIntl();
  const leaders = useLeaders();
  const faction = useFaction(factionId);
  // Alliance gives the holder these players' commanders, so it sits here.
  const allianceGivers = useAllFactionAlliances()[factionId] ?? [];
  if (!faction) {
    return null;
  }
  const list = Object.values(leaders)
    .filter((leader) => leader.faction === factionId)
    .filter((leader) =>
      faction.startswith?.faction && leader.subFaction
        ? leader.subFaction === faction.startswith.faction
        : true,
    );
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

function ObjectiveStatus({ factionId }: { factionId: FactionId }) {
  const objectives = useObjectives();
  const all = Object.values(objectives);
  const scoredPublic = all.filter(
    (obj) =>
      (obj.type === "STAGE ONE" || obj.type === "STAGE TWO") &&
      (obj.scorers ?? []).includes(factionId),
  );
  const secrets = all.filter(
    (obj) => obj.type === "SECRET" && (obj.scorers ?? []).includes(factionId),
  ).length;
  const others = all.filter(
    (obj) =>
      obj.type === "OTHER" &&
      ((obj.scorers ?? []).includes(factionId) ||
        Object.values(obj.keyedScorers ?? {}).some((list) =>
          (list ?? []).includes(factionId),
        )),
  );
  return (
    <div className={styles.DetailList}>
      {scoredPublic.map((obj) => (
        <div
          key={obj.id}
          className={styles.DetailLine}
          style={
            {
              "--edge": obj.type === "STAGE ONE" ? "orange" : "royalblue",
            } as CSSProperties
          }
        >
          <span className={styles.DetailMain}>{obj.name}</span>
          <span className={styles.DetailMuted}>
            {obj.type === "STAGE ONE" ? "I" : "II"}
          </span>
        </div>
      ))}
      <div className={styles.DetailLine}>
        <span className={styles.DetailMain}>
          <FormattedMessage
            id="QrrIrN"
            description="The title of secret objectives."
            defaultMessage="Secrets"
          />
        </span>
        <span className={styles.DetailMuted}>{secrets}</span>
      </div>
      {others.map((obj) => (
        <div key={obj.id} className={styles.DetailLine}>
          <span className={styles.DetailMain}>{obj.name}</span>
        </div>
      ))}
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

// One player's sheet, planets, techs, objectives and leaders. Read-only,
// except that your own techs keep Research and remove.
function PlayerDetail({
  factionId,
  isYou,
  back,
}: {
  factionId: FactionId;
  isYou: boolean;
  back: () => void;
}) {
  const colors = useFactionColors(factionId);
  const options = useOptions();
  const speaker = useSpeaker();
  const manual = useManualFactionVPs(factionId);
  const scored = useScoredFactionVPs(factionId);
  const { resources, influence } = useFactionPlanets(factionId);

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
        {speaker === factionId ? (
          <span className={styles.Tag}>
            <Strings.Speaker />
          </span>
        ) : null}
        <span className={styles.Totals}>
          <span className={styles.Res}>{resources}</span>
          <span className={styles.Inf}>{influence}</span>
        </span>
      </div>
      <DetailSection
        title={
          <FormattedMessage
            id="1fNqTf"
            description="Planets."
            defaultMessage="Planets"
          />
        }
      >
        <ReadOnlyPlanetCards factionId={factionId} />
      </DetailSection>
      <DetailSection
        title={
          <FormattedMessage
            id="ys7uwX"
            description="Shortened version of technologies."
            defaultMessage="Techs"
          />
        }
      >
        <FactionTechBlock factionId={factionId} isYou={isYou} />
      </DetailSection>
      <DetailSection
        title={
          <FormattedMessage
            id="5Bl4Ek"
            description="Cards that define how to score victory points."
            defaultMessage="Objectives"
          />
        }
      >
        <ObjectiveStatus factionId={factionId} />
      </DetailSection>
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

const TECH_GROUPS = ["BLUE", "GREEN", "YELLOW", "RED", "UPGRADE"] as const;

// Every tech anyone owns, grouped by colour, with an emblem per player lit for
// the owners. Handy for Nekro, and for "who has Gravity Drive?".
function TechsByTech({ order }: { order: FactionId[] }) {
  const factions = useFactions();
  const techs = useTechs();

  const owners: Partial<Record<TechId, FactionId[]>> = {};
  for (const id of order) {
    for (const [techId, tech] of objectEntries(factions[id]?.techs ?? {})) {
      if (tech.state === "purged") {
        continue;
      }
      (owners[techId] ??= []).push(id);
    }
  }
  const owned = objectEntries(owners)
    .map(([techId]) => techs[techId])
    .filter((tech): tech is Tech => !!tech)
    .sort((a, b) => a.name.localeCompare(b.name));

  const groups: { key: string; title: React.ReactNode; list: Tech[] }[] = [
    ...TECH_GROUPS.map((type) => ({
      key: type,
      title: <TechGroupTitle type={type} />,
      list: owned.filter((tech) => tech.type === type && !tech.faction),
    })),
    {
      key: "FACTION",
      title: (
        <FormattedMessage
          id="guDxd4"
          description="Heading for technologies that belong to a specific faction."
          defaultMessage="Faction Techs"
        />
      ),
      list: owned.filter((tech) => !!tech.faction),
    },
  ];

  return (
    <div className={styles.Stack}>
      <div className={styles.Legend}>
        {order.map((id) => (
          <FactionLabel key={id} factionId={id} iconSize={20} />
        ))}
      </div>
      {groups
        .filter((group) => group.list.length > 0)
        .map((group) => (
          <DetailSection key={group.key} title={group.title}>
            <div className={styles.DetailList}>
              {group.list.map((tech) => (
                <div
                  key={tech.id}
                  className={styles.TechOwnerRow}
                  style={{ "--edge": getTechColor(tech) } as CSSProperties}
                >
                  <div className={styles.TechOwnerName}>
                    <TechRow
                      techId={tech.id}
                      opts={{ hideSymbols: true, hideIcon: true }}
                    />
                  </div>
                  <div className={styles.EmblemRow}>
                    {order.map((id) => (
                      <Emblem
                        key={id}
                        factionId={id}
                        lit={(owners[tech.id] ?? []).includes(id)}
                        size={22}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </DetailSection>
        ))}
    </div>
  );
}

function TechGroupTitle({ type }: { type: (typeof TECH_GROUPS)[number] }) {
  const intl = useIntl();
  switch (type) {
    case "BLUE":
      return (
        <>
          {intl.formatMessage({
            id: "fftyBH",
            description: "Heading for blue (propulsion) technologies.",
            defaultMessage: "Propulsion",
          })}
        </>
      );
    case "GREEN":
      return (
        <>
          {intl.formatMessage({
            id: "SBMJ7p",
            description: "Heading for green (biotic) technologies.",
            defaultMessage: "Biotic",
          })}
        </>
      );
    case "YELLOW":
      return (
        <>
          {intl.formatMessage({
            id: "hxMKZ3",
            description: "Heading for yellow (cybernetic) technologies.",
            defaultMessage: "Cybernetic",
          })}
        </>
      );
    case "RED":
      return (
        <>
          {intl.formatMessage({
            id: "bB51ok",
            description: "Heading for red (warfare) technologies.",
            defaultMessage: "Warfare",
          })}
        </>
      );
    case "UPGRADE":
      return (
        <>
          {intl.formatMessage({
            id: "KqLMjk",
            description: "Heading for unit upgrade technologies.",
            defaultMessage: "Unit Upgrades",
          })}
        </>
      );
  }
}
