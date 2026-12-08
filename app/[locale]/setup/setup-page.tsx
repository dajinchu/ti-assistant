"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  CSSProperties,
  PropsWithChildren,
  use,
  useEffect,
  useRef,
  useState,
} from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { getFactions } from "../../../server/data/factions";
import Chip from "../../../src/components/Chip/Chip";
import ExpansionIcon from "../../../src/components/ExpansionIcon/ExpansionIcon";
import FactionComponents from "../../../src/components/FactionComponents/FactionComponents";
import FactionSelectRadialMenu from "../../../src/components/FactionSelectRadialMenu/FactionSelectRadialMenu";
import FormattedDescription from "../../../src/components/FormattedDescription/FormattedDescription";
import LabeledDiv from "../../../src/components/LabeledDiv/LabeledDiv";
import GameMap from "../../../src/components/Map/GameMap";
import SiteLogo from "../../../src/components/SiteLogo/SiteLogo";
import { Strings } from "../../../src/components/strings";
import Toggle from "../../../src/components/Toggle/Toggle";
import {
  DatabaseFnsContext,
  ModalContext,
} from "../../../src/context/contexts";
import { ClientOnlyHoverMenu } from "../../../src/HoverMenu";
import { PickerSheet } from "../../../src/components/PickerSheet/PickerSheet";
import CodexSVG from "../../../src/icons/ui/Codex";
import { InfoRow } from "../../../src/InfoRow";
import { buildMergeFunction } from "../../../src/util/expansions";
import { convertToFactionColor } from "../../../src/util/factions";
import { extractFactionIds, processMapString } from "../../../src/util/map";
import { mapStyleString } from "../../../src/util/strings";
import { Optional } from "../../../src/util/types/types";
import { objectEntries, rem } from "../../../src/util/util";
import ColorPicker from "./components/ColorPicker";
import PlayerNameInput from "./components/PlayerNameInput";
import Stepper from "./components/Stepper";
import styles from "./setup.module.scss";
import ChipGroup from "../../../src/components/Chip/ChipGroup";
import FactionIcon from "../../../src/components/FactionIcon/FactionIcon";

const SetupFactionPanel = dynamic(
  () => import("../../../src/components/SetupFactionPanel"),
  {
    loading: () => (
      <div
        className="popupIcon"
        style={{
          fontSize: rem(16),
        }}
      >
        &#x24D8;
      </div>
    ),
    ssr: false,
  },
);

export function capitalizeFirstLetter(string: string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}

interface OptionsProps {
  updatePlayerCount: (count: number) => void;
  toggleOption: (value: any, name: string) => void;
  toggleExpansion: (enable: boolean, expansion: Expansion) => void;
  toggleEvent: (enable: boolean, event: EventId) => void;
  options: SetupOptions;
  numFactions: number;
  maxFactions: number;
  events: Optional<Record<EventId, TIEvent>>;
}

function createOptions(setupOptions: SetupOptions) {
  const expansions = Array.from(setupOptions.expansions);
  const events = Array.from(setupOptions.events);
  const hide = Array.from(setupOptions.hide);
  const optionsToSend: Options = {
    ...setupOptions,
    expansions,
    events,
    hide,
  };
  return optionsToSend;
}

function getMapStyles(numFactions: number) {
  let mapStyles: MapStyle[] = [];
  switch (numFactions) {
    case 3:
      mapStyles = ["standard"];
      break;
    case 4:
      mapStyles = ["standard", "warp", "skinny"];
      break;
    case 5:
      mapStyles = ["standard", "warp", "skinny"];
      break;
    case 6:
      mapStyles = ["standard", "large"];
      break;
    case 7:
      mapStyles = ["standard", "warp"];
      break;
    case 8:
      mapStyles = ["standard", "warp"];
      break;
  }
  return mapStyles;
}

function getVariants(numFactions: number): GameVariant[] {
  switch (numFactions) {
    case 4:
    case 6:
    case 8:
      return ["normal", "alliance-separate", "alliance-combined"];
  }
  return ["normal"];
}

function Label({ children }: PropsWithChildren) {
  return <span className={styles.Key}>{children}</span>;
}

interface MapOptionsProps {
  toggleOption: (value: any, name: string) => void;
  options: SetupOptions;
  numFactions: number;
  // Set on the big screen, where the map string also picks the factions.
  updateAllPlayerFactions?: (factions: Record<number, FactionId>) => void;
}

function MapOptions({
  toggleOption,
  options,
  numFactions,
  updateAllPlayerFactions,
}: MapOptionsProps) {
  const intl = useIntl();
  const mapStringRef = useRef<HTMLInputElement>(null);
  const mapString = options["map-string"];

  useEffect(() => {
    if (mapStringRef.current && mapString === "") {
      mapStringRef.current.value = "";
    }
  }, [mapString]);

  function updateMapString(value: string, style: MapStyle) {
    toggleOption(value, "map-string");
    toggleOption(
      processMapString(
        value,
        style,
        numFactions,
        options.expansions.has("THUNDERS EDGE"),
      ),
      "processed-map-string",
    );
    if (updateAllPlayerFactions) {
      const factionIds = extractFactionIds(
        value,
        style,
        numFactions,
        options.expansions.has("THUNDERS EDGE"),
      );
      if (factionIds) {
        updateAllPlayerFactions(factionIds);
      }
    }
  }

  const mapStyles = getMapStyles(numFactions);

  return (
    <div className={styles.MapOptions}>
      {mapStyles.length > 1 ? (
        <div className={styles.Row}>
          <Label>
            <FormattedMessage
              id="ZZ/Lhe"
              description="A label for a selector for selecting which map style to use."
              defaultMessage="Map Type"
            />
          </Label>
          <ChipGroup>
            {mapStyles.map((style) => (
              <Chip
                key={style}
                selected={options["map-style"] === style}
                toggleFn={() => updateMapString(options["map-string"], style)}
                fontSize={15}
              >
                {mapStyleString(style, intl)}
              </Chip>
            ))}
          </ChipGroup>
        </div>
      ) : null}
      <input
        ref={mapStringRef}
        className={styles.MapString}
        placeholder={intl.formatMessage({
          id: "UJSVtn",
          description: "Label for a textbox used to specify the map string.",
          defaultMessage: "Map String",
        })}
        title={intl.formatMessage({
          id: "zjv9Gr",
          description: "Part of a label explaining what the map string does.",
          defaultMessage: "(filters out non-claimable planets)",
        })}
        type="textbox"
        pattern={"((([0-9]{1,4}((A|B)[0-5]?)?)|(P[1-8])|(-1))($|\\s))+"}
        defaultValue={mapString}
        onChange={(event) =>
          updateMapString(event.currentTarget.value, options["map-style"])
        }
      />
    </div>
  );
}

interface GameOptionsProps extends OptionsProps {
  // On the phone the map options live under "More options".
  mapOptions?: MapOptionsProps;
}

// The "Game" panel: player count, victory points, expansions, and a button
// that opens everything else.
function GameOptions({
  updatePlayerCount,
  toggleOption,
  toggleExpansion,
  toggleEvent,
  options,
  numFactions,
  maxFactions,
  events,
  mapOptions,
}: GameOptionsProps) {
  const [showMore, setShowMore] = useState(false);

  const variants = getVariants(numFactions);

  const filteredEvents = objectEntries(events ?? {})
    .filter(([_, event]) => {
      if (options.expansions.has("TWILIGHTS FALL")) {
        return false;
      }
      return options.expansions.has(event.expansion);
    })
    .sort(([_, a], [__, b]) => {
      if (a.name > b.name) {
        return 1;
      }
      return -1;
    });

  const codices: [Expansion, string][] = [
    ["CODEX ONE", "I"],
    ["CODEX TWO", "II"],
    ["CODEX THREE", "III"],
    ["CODEX FOUR", "IV"],
  ];

  return (
    <div className={styles.GameOptions}>
      <div className={styles.Row}>
        <Label>
          <FormattedMessage
            id="Jh0WRk"
            defaultMessage="Player Count"
            description="Label for a selector to change the number of players"
          />
        </Label>
        <ChipGroup>
          {[...Array(maxFactions - 2)].map((e, index) => {
            const number = index + 3;
            return (
              <Chip
                key={number}
                selected={numFactions === number}
                toggleFn={() => updatePlayerCount(number)}
                fontSize={15}
              >
                {number}
              </Chip>
            );
          })}
        </ChipGroup>
      </div>
      <div className={styles.Row}>
        <Label>
          <FormattedMessage
            id="R06tnh"
            description="A label for a selector specifying the number of victory points required."
            defaultMessage="Victory Points"
          />
        </Label>
        <Stepper
          value={options["victory-points"]}
          onChange={(newVal) => toggleOption(newVal, "victory-points")}
          minValue={0}
        />
        {options["game-variant"] === "alliance-separate" ? (
          <>
            <span className={styles.Key}>
              <FormattedMessage
                id="+WkrHz"
                description="Text between two fields linking them together."
                defaultMessage="AND"
              />
            </span>
            <Stepper
              value={options["secondary-victory-points"]}
              onChange={(newVal) =>
                toggleOption(newVal, "secondary-victory-points")
              }
              minValue={0}
            />
          </>
        ) : null}
      </div>
      <div className={styles.Stack}>
        <Label>
          <FormattedMessage
            id="2jNcVD"
            description="A label for a selector specifying which expansions should be enabled."
            defaultMessage="Expansions:"
          />
        </Label>
        <div className={styles.Chips}>
          <Toggle
            selected={options.expansions.has("POK")}
            toggleFn={(prevValue) => {
              toggleExpansion(!prevValue, "POK");
            }}
          >
            <FormattedMessage
              id="p9XVGB"
              description="Text on a button that will enable/disable the Prophecy of Kings expansion."
              defaultMessage="Prophecy of Kings"
            />
          </Toggle>
          <Toggle
            selected={options.expansions.has("THUNDERS EDGE")}
            toggleFn={(prevValue) => {
              toggleExpansion(!prevValue, "THUNDERS EDGE");
            }}
          >
            <FormattedMessage
              id="SpNTY7"
              description="Text on a button that will enable/disable the Thunder's Edge expansion."
              defaultMessage="Thunder's Edge"
            />
          </Toggle>
          {options.expansions.has("THUNDERS EDGE") ? (
            <Toggle
              selected={options.expansions.has("TWILIGHTS FALL")}
              toggleFn={(prevValue) => {
                toggleExpansion(!prevValue, "TWILIGHTS FALL");
              }}
            >
              <FormattedMessage
                id="X+daca"
                description="Text on a button that will enable/disable the Twilight's Fall gamemode."
                defaultMessage="Twilight's Fall"
              />
            </Toggle>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        className={`${styles.MoreButton} ${showMore ? styles.open : ""}`}
        aria-expanded={showMore}
        onClick={() => setShowMore(!showMore)}
      >
        <FormattedMessage
          id="vvpNJv"
          description="Button on the new game setup page that shows the less common game options."
          defaultMessage="More options"
        />
        <span className={styles.MoreChevron} aria-hidden="true" />
      </button>
      {showMore ? (
        <div className={styles.More}>
          {!options.expansions.has("THUNDERS EDGE") ? (
            <div className={styles.Stack}>
              <Label>
                Codices
                <span className={styles.CodexIcon}>
                  <CodexSVG />
                </span>
              </Label>
              <div className={styles.Chips}>
                {codices.map(([codex, numeral]) => (
                  <Toggle
                    key={codex}
                    selected={options.expansions.has(codex)}
                    toggleFn={(prevValue) => {
                      toggleExpansion(!prevValue, codex);
                    }}
                  >
                    {numeral}
                  </Toggle>
                ))}
              </div>
            </div>
          ) : null}
          <div className={styles.Stack}>
            <Label>
              <FormattedMessage
                id="weIxIg"
                description="A label for a selector specifying expansions that are homemade."
                defaultMessage="Homebrew:"
              />
            </Label>
            <div className={styles.Chips}>
              <Toggle
                selected={options.expansions.has("DISCORDANT STARS")}
                toggleFn={(prevValue) => {
                  toggleExpansion(!prevValue, "DISCORDANT STARS");
                }}
              >
                <FormattedMessage
                  id="ZlvDZB"
                  description="Text on a button that will enable/disable the Discordant Stars expansion."
                  defaultMessage="Discordant Stars"
                />
              </Toggle>
            </div>
          </div>
          {filteredEvents.length > 0 ? (
            <div className={styles.Stack}>
              <Label>
                <FormattedMessage
                  id="WVs5Hr"
                  description="Event actions."
                  defaultMessage="Events"
                />
                :
              </Label>
              <div className={styles.Chips}>
                {filteredEvents.map(([eventId, event]) => (
                  <Toggle
                    key={eventId}
                    selected={options.events.has(eventId)}
                    toggleFn={(prevValue) => toggleEvent(!prevValue, eventId)}
                    info={{
                      title: event.name,
                      description: (
                        <FormattedDescription description={event.description} />
                      ),
                    }}
                  >
                    {event.name}
                  </Toggle>
                ))}
              </div>
            </div>
          ) : null}
          {variants.length > 1 ? (
            <div className={styles.Stack}>
              <Label>Variants (WIP):</Label>
              <ChipGroup>
                {variants.map((variant) => {
                  let variantText = capitalizeFirstLetter(variant);
                  let baseVPs = 10;
                  switch (variant) {
                    case "alliance-combined":
                      variantText = "Alliance (combined VPs)";
                      baseVPs = 22;
                      break;
                    case "alliance-separate":
                      variantText = "Alliance (separate VPs)";
                      baseVPs = 14;
                      break;
                  }
                  return (
                    <Chip
                      key={variant}
                      selected={options["game-variant"] === variant}
                      toggleFn={() => {
                        toggleOption(baseVPs, "victory-points");
                        toggleOption(10, "secondary-victory-points");
                        toggleOption(variant, "game-variant");
                      }}
                      fontSize={14}
                    >
                      {variantText}
                    </Chip>
                  );
                })}
              </ChipGroup>
            </div>
          ) : null}
          {mapOptions ? (
            <div className={styles.Stack}>
              <Label>
                <FormattedMessage
                  id="46dzNs"
                  description="A label for a section of options related to the map."
                  defaultMessage="Map:"
                />
              </Label>
              <MapOptions {...mapOptions} />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function TrackOptions({
  options,
  toggleHide,
}: {
  options: SetupOptions;
  toggleHide: (value: boolean, hide: AppSection) => void;
}) {
  return (
    <div className={styles.Chips}>
      <Toggle
        selected={!options.hide.has("TECHS")}
        toggleFn={() => toggleHide(!options.hide.has("TECHS"), "TECHS")}
      >
        {options.expansions.has("TWILIGHTS FALL") ? (
          <FormattedMessage
            id="kGGZS+"
            description="Cards."
            defaultMessage="Cards"
          />
        ) : (
          <FormattedMessage
            id="ys7uwX"
            description="Shortened version of technologies."
            defaultMessage="Techs"
          />
        )}
      </Toggle>
      <Toggle
        selected={!options.hide.has("PLANETS")}
        toggleFn={() => toggleHide(!options.hide.has("PLANETS"), "PLANETS")}
      >
        <FormattedMessage
          id="1fNqTf"
          description="Planets."
          defaultMessage="Planets"
        />
      </Toggle>
      <Toggle
        selected={!options.hide.has("OBJECTIVES")}
        toggleFn={() =>
          toggleHide(!options.hide.has("OBJECTIVES"), "OBJECTIVES")
        }
      >
        <FormattedMessage
          id="5Bl4Ek"
          description="Cards that define how to score victory points."
          defaultMessage="Objectives"
        />
      </Toggle>
      <Toggle
        selected={!options.hide.has("RELICS")}
        toggleFn={() => toggleHide(!options.hide.has("RELICS"), "RELICS")}
      >
        <FormattedMessage
          id="pPpzkR"
          description="The title of relic cards."
          defaultMessage="Relics"
        />
      </Toggle>
      <Toggle
        selected={!options.hide.has("COMMAND_COUNTERS")}
        toggleFn={() =>
          toggleHide(
            !options.hide.has("COMMAND_COUNTERS"),
            "COMMAND_COUNTERS",
          )
        }
        info={{
          title: (
            <FormattedMessage
              id="x+prCn"
              description="Tokens used to perform tactical and strategic actions."
              defaultMessage="Command Tokens"
            />
          ),
          description: <CommandTokenDisclaimer />,
        }}
      >
        <FormattedMessage
          id="x+prCn"
          description="Tokens used to perform tactical and strategic actions."
          defaultMessage="Command Tokens"
        />
      </Toggle>
    </div>
  );
}

// Randomize and Reset buttons.
function PlayerActions({
  randomSpeaker,
  randomFactions,
  disableRandomizeFactions,
  reset,
  split,
}: {
  randomSpeaker: () => void;
  randomFactions: () => void;
  disableRandomizeFactions: boolean;
  reset: () => void;
  // Spell out "Randomize speaker" / "Randomize factions" (big screen).
  split?: boolean;
}) {
  return (
    <div className={styles.PlayerActions}>
      {split ? null : (
        <span className={styles.Key}>
          <FormattedMessage
            id="x42AMg"
            description="Label for a section that involves randomly selecting things."
            defaultMessage="Randomize"
          />
        </span>
      )}
      <button type="button" className={styles.Small} onClick={randomSpeaker}>
        {split ? (
          <>
            <FormattedMessage
              id="x42AMg"
              description="Label for a section that involves randomly selecting things."
              defaultMessage="Randomize"
            />{" "}
          </>
        ) : null}
        <Strings.Speaker />
      </button>
      <button
        type="button"
        className={styles.Small}
        onClick={randomFactions}
        disabled={disableRandomizeFactions}
      >
        {split ? (
          <>
            <FormattedMessage
              id="x42AMg"
              description="Label for a section that involves randomly selecting things."
              defaultMessage="Randomize"
            />{" "}
            </>
        ) : null}
        <FormattedMessage
          id="r2htpd"
          description="Text on a button that will randomize factions."
          defaultMessage="Factions"
        />
      </button>
      <button
        type="button"
        className={`${styles.Small} ${styles.ResetButton}`}
        onClick={reset}
      >
        <FormattedMessage
          id="tocXJ4"
          description="Text on a button that will reset selections."
          defaultMessage="Reset"
        />
      </button>
    </div>
  );
}

interface StartSectionProps {
  creatingGame: boolean;
  disabled: boolean;
  alliance: boolean;
  compact?: boolean;
  password: string;
  setPassword: (password: string) => void;
  startGame: () => void;
}

// What is left to do, the password and the START GAME button.
function StartSection({
  creatingGame,
  disabled,
  alliance,
  compact,
  password,
  setPassword,
  startGame,
}: StartSectionProps) {
  return (
    <>
      {!creatingGame && disabled ? (
        <div className={styles.Status}>
          <FormattedMessage
            id="LYA+Dm"
            description="Error message explaining that all factions and colors need to be selected."
            defaultMessage="Select all factions and colors"
          />
          {alliance ? " and alliance partners" : ""}
        </div>
      ) : null}
      <div className={styles.StartRow}>
        <div className={styles.Password}>
          <input
            id="password"
            type="textbox"
            placeholder={compact ? "Password" : "Password (optional)"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <InfoRow
            infoTitle="Password Protection"
            infoContent={
              <div>
                Only users that have entered the password will be able to make
                changes.
                <br />
                <br />
                Once the game is started, it is not possible to change the
                password.
              </div>
            }
          >
            <span className="popupIcon" aria-label="Password protection">
              &#x24D8;
            </span>
          </InfoRow>
        </div>
        <button
          className={`primary ${styles.StartButton}`}
          style={{
            color: creatingGame ? "var(--disabled-bg)" : undefined,
          }}
          onClick={startGame}
          disabled={disabled}
        >
          <FormattedMessage
            id="lYD2yu"
            description="Text on a button that will start a game."
            defaultMessage="Start Game"
          />
          {creatingGame ? (
            <div className={styles.Spinner}>
              <div>
                <SiteLogo />
              </div>
            </div>
          ) : null}
        </button>
      </div>
    </>
  );
}


function getFactionIndex(
  numFactions: number,
  position: number,
  options: SetupOptions,
) {
  switch (numFactions) {
    case 3:
      switch (position) {
        case 7:
          return 2;
        case 1:
          return 0;
        case 4:
          return 1;
      }
    case 4:
      const standard = options["map-style"] === "standard";
      switch (position) {
        case 7:
          return standard ? 2 : 3;
        case 6:
          return 2;
        case 0:
          return standard ? 3 : 0;
        case 1:
          return 0;
        case 2:
          return 1;
        case 4:
          return standard ? 1 : 2;
      }
    case 5:
      const warp = options["map-style"] === "warp";
      switch (position) {
        case 0:
          return 0;
        case 1:
          return warp ? 1 : 0;
        case 2:
          return warp ? 2 : 1;
        case 4:
          return 2;
        case 6:
          return 3;
        case 7:
          return 4;
      }
    case 6:
      switch (position) {
        case 0:
          return 0;
        case 1:
          return 1;
        case 2:
          return 2;
        case 4:
          return 3;
        case 6:
          return 4;
        case 7:
          return 5;
      }
    case 7:
      switch (position) {
        case 0:
          return 0;
        case 1:
          return 1;
        case 2:
          return 2;
        case 3:
          return 3;
        case 4:
          return 3;
        case 5:
          return 4;
        case 6:
          return 5;
        case 7:
          return 6;
      }
    case 8:
      return position;
  }
  return 0;
}

interface FactionSelectProps {
  factions: SetupFaction[];
  position: number;
  mobile?: boolean;
  numFactions: number;
  speaker: number;
  setFaction: (index: number, factionId: Optional<FactionId>) => void;
  setColor: (index: number, colorName: Optional<FactionColor>) => void;
  setSpeaker: (index: number) => void;
  setPlayerName: (index: number, playerName: string) => void;
  setAlliancePartner: (
    index: number,
    alliancePartner: Optional<number>,
  ) => void;
  options: SetupOptions;
}

function FactionSelect({
  factions,
  position,
  mobile = false,
  numFactions,
  speaker,
  setFaction,
  setColor,
  setSpeaker,
  setPlayerName,
  setAlliancePartner,
  options,
}: FactionSelectProps) {
  const nameRef = useRef<HTMLInputElement>(null);
  const intl = useIntl();
  const availableFactions = getFactions(intl);

  const factionIndex = mobile
    ? position
    : getFactionIndex(numFactions, position, options);
  const faction = factions[factionIndex] ?? {};
  const playerName = faction.playerName;
  const currentNameRef = nameRef?.current;
  useEffect(() => {
    if (currentNameRef && !playerName) {
      currentNameRef.value = "";
    }
  }, [playerName, currentNameRef]);

  const isSpeaker = speaker === factionIndex;

  const omegaMergeFn = buildMergeFunction(Array.from(options.expansions));

  const updatedFactions: Record<FactionId, BaseFaction> = {} as Record<
    FactionId,
    BaseFaction
  >;
  for (const [factionId, faction] of objectEntries(availableFactions)) {
    const updatedFaction = omegaMergeFn(faction);

    if (updatedFaction.abilities) {
      updatedFaction.abilities = updatedFaction.abilities.map(omegaMergeFn);
    }
    if (updatedFaction.promissories) {
      updatedFaction.promissories =
        updatedFaction.promissories.map(omegaMergeFn);
    }
    updatedFaction.units = updatedFaction.units.map(omegaMergeFn);

    updatedFactions[factionId] = updatedFaction;
  }

  const filteredFactions = Object.values(updatedFactions).filter((faction) => {
    if (faction.locked) {
      return false;
    }
    if (faction.removedIn && options.expansions.has(faction.removedIn)) {
      return false;
    }
    if (faction.expansion === "BASE") {
      return true;
    }
    if (!options.expansions.has(faction.expansion)) {
      return false;
    }
    return true;
  });
  filteredFactions.sort((a, b) => {
    if (a.name > b.name) {
      return 1;
    }
    return -1;
  });

  const selectedFactions = factions
    .filter((faction, index) => !!faction.id && index < numFactions)
    .map((faction) => faction.id as FactionId);

  function selectFaction(factionId: Optional<FactionId>) {
    setFaction(factionIndex, factionId);
  }

  function selectColor(color: Optional<FactionColor>) {
    setColor(factionIndex, color);
  }

  function savePlayerName(name: string) {
    setPlayerName(factionIndex, name);
  }

  function selectAlliancePartner(factionId: Optional<FactionId>) {
    if (factionIndex == undefined) {
      return;
    }
    const index = factions.reduce(
      (alliance: Optional<number>, faction, index) => {
        if (faction.id === factionId) {
          return index;
        }
        return alliance;
      },
      undefined,
    );
    setAlliancePartner(factionIndex, index);
  }

  const factionColor = convertToFactionColor(faction.color);

  const selectedColors = factions
    .map((faction) => faction.color)
    .filter((color) => !!color) as string[];

  const pickerItems = filteredFactions.map((faction) => {
    const taken = selectedFactions.includes(faction.id);
    return {
      id: faction.id,
      searchText: faction.name,
      label: (
        <span style={taken ? { opacity: 0.45 } : undefined}>
          {faction.name}
        </span>
      ),
      icon: <FactionComponents.Icon factionId={faction.id} size={24} />,
      secondary:
        faction.expansion !== "BASE" ? (
          <ExpansionIcon expansion={faction.expansion} size={14} />
        ) : undefined,
    };
  });

  const pickLabel = (
    <FormattedMessage
      id="Cw3noi"
      description="Text on a hover menu for selecting a player's faction"
      defaultMessage="Pick Faction"
    />
  );
  const buttonLabel = faction.id ? (
    <span className={styles.FactionLabel}>
      <FactionIcon factionId={faction.id} size={22} />
      <span className={styles.FactionName}>
        {updatedFactions[faction.id]?.name ?? faction.id}
      </span>
    </span>
  ) : (
    <FormattedMessage
      id="QKDXiB"
      description="Text on the button that opens the faction picker for a player, before a faction is picked."
      defaultMessage="Faction"
    />
  );

  return (
    <div
      className={`${styles.Player} ${mobile ? "" : styles.card}`}
      style={
        {
          "--c": faction.color ? factionColor : undefined,
        } as CSSProperties
      }
    >
      {isSpeaker ? (
        <span className={styles.SpeakerTag}>
          <Strings.Speaker />
        </span>
      ) : null}
      <button
        type="button"
        className={`${styles.Seat} ${isSpeaker ? styles.speaker : ""}`}
        onClick={() => setSpeaker(factionIndex)}
        aria-pressed={isSpeaker}
        aria-label={intl.formatMessage({
          id: "qq1ouV",
          description:
            "Label for the seat number button that makes that player the speaker.",
          defaultMessage: "Make speaker",
        })}
        title={intl.formatMessage({
          id: "qq1ouV",
          description:
            "Label for the seat number button that makes that player the speaker.",
          defaultMessage: "Make speaker",
        })}
      >
        {factionIndex + 1}
      </button>
      <div className={styles.Name}>
        <PlayerNameInput
          playerName={faction.playerName}
          tabIndex={position + 1}
          updatePlayerName={savePlayerName}
        />
      </div>
      <div className={styles.Faction}>
        <div className={styles.FactionPicker}>
          {mobile ? (
            <PickerSheet
              label={pickLabel}
              triggerLabel={buttonLabel}
              triggerClassName={styles.FactionButton}
              items={pickerItems}
              onSelect={(id) => selectFaction(id)}
              compact
            />
          ) : (
            <ClientOnlyHoverMenu label={buttonLabel} important={!faction.id}>
              <div
                style={{
                  display: "grid",
                  gridAutoFlow: "column",
                  gridTemplateRows: `repeat(${Math.min(
                    filteredFactions.length,
                    10,
                  )}, minmax(0, 1fr))`,
                  gap: rem(4),
                  padding: rem(8),
                  maxWidth: `min(80vw, ${rem(700)})`,
                  overflowX: "auto",
                }}
              >
                {filteredFactions.map((faction) => {
                  const faded = selectedFactions.includes(faction.id);
                  return (
                    <button
                      key={faction.id}
                      className={`flexRow ${faded ? "faded" : ""}`}
                      style={{
                        position: "relative",
                        justifyContent: "flex-start",
                        alignItems: "center",
                        fontSize: rem(16),
                      }}
                      onClick={() => selectFaction(faction.id)}
                    >
                      <FactionComponents.Icon
                        factionId={faction.id}
                        size={20}
                      />
                      {faction.name}
                      {faction.expansion !== "BASE" ? (
                        <>
                          <div style={{ width: rem(4) }}></div>
                          <div
                            style={{
                              position: "absolute",
                              bottom: rem(4),
                              right: rem(4),
                            }}
                          >
                            <ExpansionIcon
                              expansion={faction.expansion}
                              size={8}
                              color={faded ? "var(--passed-text)" : undefined}
                            />
                          </div>
                        </>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </ClientOnlyHoverMenu>
          )}
        </div>
        {faction.id ? (
          <>
            <button
              type="button"
              className={`iconButton ${styles.Remove}`}
              onClick={() => selectFaction(undefined)}
              aria-label={intl.formatMessage({
                id: "Dy8kZo",
                description: "Label for the button that clears a player's faction.",
                defaultMessage: "Remove faction",
              })}
            >
              &#x2715;
            </button>
            <SetupFactionPanel
              faction={updatedFactions[faction.id]}
              options={createOptions(options)}
              altFaction={
                faction.id === "Firmament"
                  ? updatedFactions["Obsidian"]
                  : undefined
              }
            />
          </>
        ) : null}
      </div>
      <div className={styles.Swatch}>
        {options.expansions.has("TWILIGHTS FALL") ? null : (
          <ColorPicker
            pickedColor={faction.color}
            selectedColors={selectedColors}
            updateColor={selectColor}
            label={
              <span
                className={`${styles.Dot} ${faction.color ? styles.set : ""}`}
              />
            }
          />
        )}
      </div>
      {options["game-variant"].startsWith("alliance") ? (
        <div className={styles.Partner}>
          Partner:
          <FactionSelectRadialMenu
            selectedFaction={
              faction.alliancePartner != undefined
                ? (factions[faction.alliancePartner]?.id as FactionId)
                : undefined
            }
            fadedFactions={factions
              .filter((faction) => faction.alliancePartner != undefined)
              .map((faction) => faction.id as FactionId)}
            factions={
              selectedFactions.filter(
                (factionName) => factionName !== faction.id,
              ) as FactionId[]
            }
            onSelect={(factionName) => {
              selectAlliancePartner(factionName);
            }}
            borderColor={
              faction.alliancePartner != undefined
                ? convertToFactionColor(
                    factions[faction.alliancePartner]?.color,
                  )
                : undefined
            }
            size={32}
          />
        </div>
      ) : null}
    </div>
  );
}


const INITIAL_FACTIONS: SetupFaction[] = [{}, {}, {}, {}, {}, {}, {}, {}];

const INITIAL_OPTIONS: SetupOptions = {
  expansions: new Set<Expansion>([
    "POK",
    "CODEX ONE",
    "CODEX TWO",
    "CODEX THREE",
    "CODEX FOUR",
    "THUNDERS EDGE",
  ]),
  events: new Set<EventId>(),
  "game-variant": "normal",
  "map-style": "standard",
  "map-string": "",
  "hide-objectives": false,
  "hide-planets": false,
  "hide-techs": false,
  hide: new Set<AppSection>(["COMMAND_COUNTERS", "PLANET_STATE", "STRUCTURES"]),
  "victory-points": 10,
  "secondary-victory-points": 10,
};

export default function SetupPage() {
  const [speaker, setSpeaker] = useState(0);
  const [setupFactions, setFactions] = useState([...INITIAL_FACTIONS]);
  const [options, setOptions] = useState<SetupOptions>({
    ...INITIAL_OPTIONS,
    expansions: new Set(INITIAL_OPTIONS.expansions),
    events: new Set(),
    hide: new Set(INITIAL_OPTIONS.hide),
  });
  const [numFactions, setNumFactions] = useState(6);
  const [creatingGame, setCreatingGame] = useState(false);
  const [password, setPassword] = useState("");

  const router = useRouter();

  const intl = useIntl();
  const databaseFns = use(DatabaseFnsContext);

  const baseFactions: Optional<Record<FactionId, BaseFaction>> =
    databaseFns.getBaseValue("factions");
  const baseEvents: Optional<Record<EventId, TIEvent>> =
    databaseFns.getBaseValue("events");

  function reset() {
    setFactions([...INITIAL_FACTIONS]);
    setOptions({
      ...INITIAL_OPTIONS,
      expansions: new Set(INITIAL_OPTIONS.expansions),
      events: new Set(),
      hide: new Set(INITIAL_OPTIONS.hide),
    });
    setSpeaker(0);
    setNumFactions(6);
  }

  function updatePlayerCount(count: number) {
    if (count === numFactions) {
      return;
    }

    setNumFactions(count);
    toggleOption("standard", "map-style");
    if (count % 2 !== 0) {
      toggleOption("normal", "game-variant");
    }
    toggleOption(
      processMapString(
        options["map-string"],
        "standard",
        count,
        options.expansions.has("THUNDERS EDGE"),
      ),
      "processed-map-string",
    );

    if (speaker > count) {
      setSpeaker(0);
    }
  }

  function getBestRemainingColor(
    factionId: FactionId,
    usedColors: Set<string>,
  ) {
    const color = (baseFactions ?? {})[factionId]?.color;
    if (color) {
      if (!usedColors.has(color)) {
        return color;
      }
    }
    const colorList = (baseFactions ?? {})[factionId]?.colorList;
    if (!colorList) {
      return;
    }
    for (const color of colorList) {
      if (
        !options.expansions.has("POK") &&
        (color === "Magenta" || color === "Orange")
      ) {
        continue;
      }
      if (!usedColors.has(color)) {
        return color;
      }
    }
    return;
  }

  function updatePlayerFaction(index: number, factionId: Optional<FactionId>) {
    const usedColors = setupFactions.reduce((set, faction) => {
      if (faction.id === factionId) {
        return set;
      }
      if (faction.color) {
        set.add(faction.color);
      }
      return set;
    }, new Set<string>());
    setFactions(
      setupFactions.map((faction, i) => {
        if (index === i) {
          const color = factionId
            ? getBestRemainingColor(factionId, usedColors)
            : undefined;
          return {
            ...faction,
            name: factionId,
            id: factionId,
            color: !factionId ? undefined : (faction.color ?? color),
          };
        }
        if (factionId && faction.id === factionId) {
          return {
            ...faction,
            name: undefined,
            id: undefined,
            color: undefined,
          };
        }
        return faction;
      }),
    );
  }

  function updateAllPlayerFactions(factions: Record<number, FactionId>) {
    setFactions((prevFactions) => {
      const usedColors = new Set<string>();
      return prevFactions.map((faction, i) => {
        const newFaction = factions[i];
        if (!newFaction) {
          return faction;
        }
        const color = getBestRemainingColor(newFaction, usedColors);
        if (color) {
          usedColors.add(color);
        }
        return {
          ...faction,
          name: newFaction,
          id: newFaction,
          color: faction.color ?? color,
        };
      });
    });
  }

  function updatePlayerColor(index: number, color: Optional<FactionColor>) {
    const faction = setupFactions[index];
    if (!faction) {
      return;
    }
    const prevValue = faction.color;
    setFactions(
      setupFactions.map((faction, i) => {
        if (index === i) {
          return { ...faction, color: color };
        }
        if (color && faction.color === color) {
          return { ...faction, color: prevValue };
        }
        return faction;
      }),
    );
  }

  function updatePlayerName(index: number, playerName: string) {
    setFactions(
      setupFactions.map((faction, i) => {
        if (index === i) {
          return { ...faction, playerName: playerName };
        }
        return faction;
      }),
    );
  }

  function updateAlliancePartner(
    index: number,
    alliancePartner: Optional<number>,
  ) {
    setFactions(
      setupFactions.map((faction, i) => {
        if (index === i) {
          return { ...faction, alliancePartner };
        }
        if (alliancePartner === i) {
          return { ...faction, alliancePartner: index };
        }
        if (
          faction.alliancePartner === index ||
          faction.alliancePartner === alliancePartner
        ) {
          return { ...faction, alliancePartner: undefined };
        }
        return faction;
      }),
    );
  }

  function randomSpeaker() {
    setSpeaker(Math.floor(Math.random() * numFactions));
  }

  function randomFactions() {
    const usedColors = new Set<FactionColor>();
    let selectedFactions: FactionId[] = [];
    let selectedColors: FactionColor[] = [];
    for (let index = 0; index < numFactions; index++) {
      const faction = setupFactions[index];
      if (!faction) {
        continue;
      }
      if (faction.id) {
        selectedFactions[index] = faction.id;
      }
      const color = faction.color;
      if (color) {
        usedColors.add(color);
        selectedColors[index] = color;
      }
    }
    const filteredFactions = Object.values(baseFactions ?? {}).filter(
      (faction) => {
        if (faction.locked) {
          return false;
        }
        if (faction.removedIn && options.expansions.has(faction.removedIn)) {
          return false;
        }
        if (faction.expansion === "BASE") {
          return true;
        }
        if (!options.expansions.has(faction.expansion)) {
          return false;
        }
        return true;
      },
    );
    const factionKeys = filteredFactions.map((faction) => faction.id);
    for (let index = 0; index < numFactions; index++) {
      const faction = setupFactions[index];
      if (!faction) {
        continue;
      }
      if (faction.id) {
        continue;
      }
      let selectedFaction: Optional<FactionId>;
      while (!selectedFaction || selectedFactions.includes(selectedFaction)) {
        let randomIndex = Math.floor(Math.random() * factionKeys.length);
        selectedFaction = factionKeys[randomIndex];
      }
      const color = getBestRemainingColor(selectedFaction, usedColors);
      if (color) {
        usedColors.add(color);
        selectedColors[index] = color;
      }
      selectedFactions[index] = selectedFaction;
    }
    setFactions(
      setupFactions.map((faction, index) => {
        const factionId: Optional<FactionId> = selectedFactions[index];
        if (!factionId) {
          if (faction.id && selectedFactions.includes(faction.id)) {
            return {
              ...faction,
              name: undefined,
              id: undefined,
              color: undefined,
            };
          }
          return { ...faction };
        }
        return {
          ...faction,
          name: factionId,
          id: factionId,
          color: selectedColors[index],
        };
      }),
    );
  }

  const activeFactions = [...setupFactions];
  activeFactions.splice(numFactions);

  async function startGame() {
    setCreatingGame(true);

    const passwordToSend = password === "" ? undefined : password;

    const expansions = Array.from(options.expansions);
    const events = Array.from(options.events);
    const hide = Array.from(options.hide);
    const optionsToSend: Options = {
      ...options,
      expansions,
      events,
      hide,
    };

    const res = await fetch("/api/create-game", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        factions: activeFactions,
        speaker: speaker,
        options: optionsToSend,
        password: passwordToSend,
      }),
    });
    const data = await res.json();
    router.push(`/game/${data.gameid}`);
  }

  function disableRandomizeFactionButton() {
    if (!baseFactions || Object.keys(baseFactions).length < numFactions) {
      return true;
    }
    for (let i = 0; i < numFactions; i++) {
      const faction = setupFactions[i];
      if (!faction?.id) {
        return false;
      }
    }
    return true;
  }

  function disableNextButton() {
    if (creatingGame) {
      return true;
    }
    if (speaker === -1) {
      return true;
    }
    for (let i = 0; i < numFactions; i++) {
      const faction = setupFactions[i];
      if (!faction?.color || !faction?.id) {
        return true;
      }
      if (
        options["game-variant"].startsWith("alliance") &&
        faction?.alliancePartner == undefined
      ) {
        return true;
      }
    }

    return false;
  }

  function toggleOption(value: any, option: string) {
    setOptions((currentOptions) => {
      const localOptions = { ...currentOptions };
      localOptions[option] = value;
      return localOptions;
    });
  }

  function toggleEvent(value: boolean, event: EventId) {
    const currentOptions = { ...options };
    if (value) {
      currentOptions.events.add(event);
    } else {
      currentOptions.events.delete(event);
    }
    setOptions(currentOptions);
  }

  function toggleHide(value: boolean, hide: AppSection) {
    const currentOptions = { ...options };
    if (value) {
      currentOptions.hide.add(hide);
    } else {
      currentOptions.hide.delete(hide);
    }
    setOptions(currentOptions);
  }

  function toggleExpansion(value: boolean, expansion: Expansion) {
    const currentOptions = { ...options };
    if (value) {
      currentOptions.expansions.add(expansion);

      // Add codices if using Thunder's Edge. Some components will not be usable otherwise.
      if (expansion === "THUNDERS EDGE") {
        currentOptions.expansions.add("CODEX ONE");
        currentOptions.expansions.add("CODEX TWO");
        currentOptions.expansions.add("CODEX THREE");
        currentOptions.expansions.add("CODEX FOUR");
      }
      // Clear events if using Twilight's Fall.
      if (expansion === "TWILIGHTS FALL") {
        currentOptions.events = new Set<EventId>();
      }
      setFactions(
        setupFactions.map((faction, _) => {
          const tempFaction: SetupFaction = { ...faction };
          const currFaction = tempFaction.id
            ? (baseFactions ?? {})[tempFaction.id]
            : undefined;
          if (!currFaction) {
            return tempFaction;
          }
          if (
            currFaction.removedIn &&
            currentOptions.expansions.has(currFaction.removedIn)
          ) {
            delete tempFaction.id;
            delete tempFaction.name;
            delete tempFaction.color;
          }
          if (!currentOptions.expansions.has(currFaction.expansion)) {
            delete tempFaction.id;
            delete tempFaction.name;
            delete tempFaction.color;
          }
          return tempFaction;
        }),
      );
    } else {
      currentOptions.expansions.delete(expansion);
      if (expansion === "THUNDERS EDGE") {
        // Cannot play Twilight's Fall without Thunder's Edge.
        currentOptions.expansions.delete("TWILIGHTS FALL");
      }
      setFactions(
        setupFactions.map((faction, _) => {
          const tempFaction: SetupFaction = { ...faction };
          if (
            !currentOptions.expansions.has("POK") &&
            (tempFaction.color === "Magenta" || tempFaction.color === "Orange")
          ) {
            delete tempFaction.color;
          }
          const currFaction = tempFaction.id
            ? (baseFactions ?? {})[tempFaction.id]
            : undefined;
          if (!currFaction) {
            return tempFaction;
          }
          if (
            currFaction.removedIn &&
            currentOptions.expansions.has(currFaction.removedIn)
          ) {
            delete tempFaction.id;
            delete tempFaction.name;
            delete tempFaction.color;
          }
          if (!currentOptions.expansions.has(currFaction.expansion)) {
            delete tempFaction.id;
            delete tempFaction.name;
            delete tempFaction.color;
          }
          return tempFaction;
        }),
      );
      if (!currentOptions.expansions.has("POK")) {
        if (numFactions > 6) {
          updatePlayerCount(6);
        }
      }
    }
    setOptions(currentOptions);
  }

  const maxFactions = options.expansions.has("POK") ? 8 : 6;

  const optionProps = {
    updatePlayerCount,
    toggleOption,
    toggleExpansion,
    toggleEvent,
    options,
    numFactions,
    maxFactions,
    events: baseEvents,
  };
  const seatProps = {
    factions: setupFactions,
    numFactions,
    speaker,
    setFaction: updatePlayerFaction,
    setColor: updatePlayerColor,
    setSpeaker,
    setPlayerName: updatePlayerName,
    setAlliancePartner: updateAlliancePartner,
    options,
  };
  const startProps = {
    creatingGame,
    disabled: disableNextButton(),
    alliance: options["game-variant"].startsWith("alliance"),
    password,
    setPassword,
    startGame,
  };
  const gameLabel = (
    <FormattedMessage
      id="0ZdpT4"
      description="Label for the section of the new game setup page with the game settings."
      defaultMessage="Game"
    />
  );
  const playersLabel = (
    <FormattedMessage
      id="HQmf72"
      description="Label for the section of the new game setup page with the list of players."
      defaultMessage="Players"
    />
  );
  const trackLabel = (
    <FormattedMessage
      id="PXA3op"
      description="Label for a section where users can decide what information to track."
      defaultMessage="Track"
    />
  );
  const title = (
    <h1 className={styles.Title}>
      <FormattedMessage
        id="UjIySb"
        description="Title at the top of the new game setup page."
        defaultMessage="New Game"
      />
    </h1>
  );

  return (
    <>
      {/* Large Screen */}
      <div className={styles.SetupGrid}>
        <div className={styles.Side}>
          <div className={styles.SideTop}>
            {title}
            <LabeledDiv label={gameLabel}>
              <GameOptions {...optionProps} />
            </LabeledDiv>
          </div>
          <div className={`${styles.SeatColumn} ${styles.SeatLeft}`}>
            <FactionSelect {...seatProps} position={7} />
            {numFactions > 3 &&
            !(numFactions === 4 && options["map-style"] === "standard") ? (
              <FactionSelect {...seatProps} position={6} />
            ) : null}
            {numFactions > 6 ? (
              <FactionSelect {...seatProps} position={5} />
            ) : null}
          </div>
          <div className={styles.SideBottom}>
          <LabeledDiv
            label={
              <FormattedMessage
                id="uZ6UKw"
                description="Label for the section of the new game setup page with the map options."
                defaultMessage="Map"
              />
            }
          >
            <MapOptions
              toggleOption={toggleOption}
              options={options}
              numFactions={numFactions}
              updateAllPlayerFactions={updateAllPlayerFactions}
            />
          </LabeledDiv>
          </div>
        </div>
        <div className={styles.Board}>
          <div
            className={styles.SeatTop}
            style={{
              visibility:
                numFactions > 3 &&
                !(numFactions === 4 && options["map-style"] !== "standard") &&
                !(numFactions === 5 && options["map-style"] !== "warp")
                  ? undefined
                  : "hidden",
            }}
          >
            <FactionSelect {...seatProps} position={0} />
          </div>
          <div className={styles.MapBox}>
            <GameMap
              mapStyle={options["map-style"]}
              mapString={options["processed-map-string"] ?? ""}
              wormholeNexus={options["expansions"].has("POK") ? "A" : undefined}
              factions={activeFactions}
              hideLegend
              hideFracture
              expansions={Array.from(options.expansions)}
            />
          </div>
          <div
            className={styles.SeatBottom}
            style={{
              visibility:
                !(numFactions === 4 && options["map-style"] !== "standard") &&
                !(numFactions === 5 && options["map-style"] === "warp") &&
                !(numFactions === 7 && options["map-style"] !== "warp")
                  ? undefined
                  : "hidden",
            }}
          >
            <FactionSelect {...seatProps} position={4} />
          </div>
        </div>
        <div className={styles.Side}>
          <div className={styles.SideTop}>
          <LabeledDiv label={playersLabel}>
            <PlayerActions
              split
              randomSpeaker={randomSpeaker}
              randomFactions={randomFactions}
              disableRandomizeFactions={disableRandomizeFactionButton()}
              reset={reset}
            />
          </LabeledDiv>
          <LabeledDiv label={trackLabel}>
            <TrackOptions options={options} toggleHide={toggleHide} />
          </LabeledDiv>
          </div>
          <div className={`${styles.SeatColumn} ${styles.SeatRight}`}>
            <FactionSelect {...seatProps} position={1} />
            {numFactions > 3 &&
            !(numFactions === 4 && options["map-style"] === "standard") ? (
              <FactionSelect {...seatProps} position={2} />
            ) : null}
            {(numFactions > 6 && options["map-style"] === "standard") ||
            numFactions > 7 ? (
              <FactionSelect {...seatProps} position={3} />
            ) : null}
          </div>
          <div className={styles.SideBottom}>
          <div className={styles.StartSection}>
            <StartSection {...startProps} />
          </div>
          </div>
        </div>
      </div>
      {/* Mobile Screen */}
      <div className={`mobileOnly ${styles.Phone}`}>
        {title}
        <div className={styles.Panels}>
          <LabeledDiv label={gameLabel}>
            <GameOptions
              {...optionProps}
              mapOptions={{
                toggleOption,
                options,
                numFactions,
              }}
            />
          </LabeledDiv>
          <LabeledDiv label={playersLabel}>
            <div className={styles.Players}>
              {setupFactions.map((_, index) => {
                if (index >= numFactions) {
                  return null;
                }
                return (
                  <FactionSelect
                    key={index}
                    {...seatProps}
                    position={index}
                    mobile={true}
                  />
                );
              })}
            </div>
            <PlayerActions
              randomSpeaker={randomSpeaker}
              randomFactions={randomFactions}
              disableRandomizeFactions={disableRandomizeFactionButton()}
              reset={reset}
            />
          </LabeledDiv>
          <LabeledDiv label={trackLabel}>
            <TrackOptions options={options} toggleHide={toggleHide} />
          </LabeledDiv>
        </div>
        <div className={styles.Foot}>
          <StartSection {...startProps} compact />
        </div>
      </div>
    </>
  );
}

function CommandTokenDisclaimer() {
  return (
    <>
      Only the total number of command tokens is tracked.
      <br />
      <br />
      Tokens will be automatically added/removed:
      <ul style={{ textAlign: "left", margin: 0, fontSize: rem(24) }}>
        <li>When playing Leadership/Lux (+3).</li>
        <li>When spending influence on Leadership/Lux (+X).</li>
        <li>When taking a Tactical Action (-1).</li>
        <li>When marking a secondary as completed (-1).</li>
        <li>When advancing to Status Phase (+2/3/4).</li>
        <li>
          When scoring Lead from the Front (-3) and Galvanize the People (-6).
        </li>
      </ul>
      All other token changes will need to be manually entered.
    </>
  );
}
