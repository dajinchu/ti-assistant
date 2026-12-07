import Cookies from "js-cookie";
import { useContext, useState } from "react";
import { usePhoneWidth } from "../../util/install";
import { FormattedMessage } from "react-intl";
import ColorPicker from "../../../app/[locale]/setup/components/ColorPicker";
import PlayerNameInput from "../../../app/[locale]/setup/components/PlayerNameInput";
import { SettingsContext } from "../../context/contexts";
import { useGameId, useOptions, useViewOnly } from "../../context/dataHooks";
import { useFactions } from "../../context/factionDataHooks";
import { useOrderedFactionIds } from "../../context/gameDataHooks";
import DummyFactionSummary, {
  DummySummaryLabel,
} from "../../InnerFactionSummary";
import { useChangeOption } from "../../util/api/changeOption";
import { useUpdateFaction } from "../../util/api/updateFaction";
import { getSettings } from "../../util/client";
import { convertToFactionBorder } from "../../util/factions";
import { Settings } from "../../util/settings";
import { rem } from "../../util/util";
import Chip from "../Chip/Chip";
import ChipGroup from "../Chip/ChipGroup";
import FactionComponents from "../FactionComponents/FactionComponents";
import LabeledDiv from "../LabeledDiv/LabeledDiv";
import NumberInput from "../NumberInput/NumberInput";
import TechIcon from "../TechIcon/TechIcon";
import AppPreferences from "./AppPreferences";
import TurnAlertSettings from "./TurnAlertSettings";
import { DummyTechTree } from "../TechTree/TechTree";

export default function SettingsModal() {
  return (
    <div
      className="flexColumn"
      style={{
        justifyContent: "flex-start",
        maxHeight: `calc(100dvh - ${rem(24)})`,
      }}
    >
      <div className="flexRow centered extraLargeFont">
        <div
          style={{
            backgroundColor: "var(--panel-2, var(--background-color))",
            borderBottom: "3px solid var(--ivory, var(--hidden-border))",
            padding: `${rem(4)} ${rem(24)}`,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            fontWeight: 800,
            width: "min-content",
          }}
        >
          <FormattedMessage
            id="iL4f7y"
            description="Title for a section about changing settings."
            defaultMessage="Settings"
          />
        </div>
      </div>
      <div
        className="flexColumn largeFont"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: `clamp(80vw, 70rem, calc(100vw - 1.5rem))`,
          justifyContent: "flex-start",
        }}
      >
        <SettingsModalContent />
      </div>
    </div>
  );
}

type SettingsTab = "DISPLAY SETTINGS" | "TIMER SETTINGS" | "GAME SETTINGS";

function SettingsModalContent() {
  const gameId = useGameId();
  const viewOnly = useViewOnly();
  let { settings, updateSetting } = useContext(SettingsContext);
  const [localSettings, updateLocalSettings] = useState(getSettings());

  const updateLocalSetting = <T extends keyof Settings>(
    setting: T,
    value: Settings[T],
  ) => {
    updateSetting(setting, value);
    const newSettings: Settings = {
      ...settings,
      [setting]: value,
    };
    Cookies.set("settings", JSON.stringify(newSettings));
    updateLocalSettings(newSettings);
  };

  const techSummarySetting = localSettings["fs-tech-summary-display"];

  const [selectedTab, setSelectedTab] =
    useState<SettingsTab>("DISPLAY SETTINGS");
  // Display settings lay out the main screen's faction rows, and turn alert
  // sounds only play on the main screen, so phones get just the game options.
  const phone = usePhoneWidth();

  if (phone) {
    return (
      <>
        <AppPreferences />
        {gameId && !viewOnly ? (
          <div
            className="flexColumn"
            style={{
              width: "100%",
              backgroundColor: "var(--background-color)",
              borderRadius: rem(4),
              border: `${rem(1)} solid var(--hidden-border)`,
              padding: rem(8),
              boxSizing: "border-box",
            }}
          >
            <GameSettings gameId={gameId} />
          </div>
        ) : null}
      </>
    );
  }

  return (
    <>
      <AppPreferences />
      <ChipGroup style={{ fontSize: rem(24), width: "min-content" }}>
        <Chip
          toggleFn={() => setSelectedTab("DISPLAY SETTINGS")}
          selected={selectedTab === "DISPLAY SETTINGS"}
          style={{ fontSize: rem(16) }}
        >
          Display Settings
        </Chip>
        <Chip
          toggleFn={() => setSelectedTab("TIMER SETTINGS")}
          selected={selectedTab === "TIMER SETTINGS"}
          style={{ fontSize: rem(16) }}
        >
          Timer Settings
        </Chip>
        {gameId && !viewOnly ? (
          <Chip
            toggleFn={() => setSelectedTab("GAME SETTINGS")}
            selected={selectedTab === "GAME SETTINGS"}
            style={{ fontSize: rem(16) }}
          >
            <FormattedMessage
              id="+XKsgE"
              description="Text used to identify the current game."
              defaultMessage="Game"
            />
            : {gameId}
          </Chip>
        ) : null}
      </ChipGroup>

      <div
        className="flexColumn"
        style={{
          zIndex: 1,
          width: "fit-content",
          backgroundColor: "var(--background-color)",
          borderRadius: rem(4),
          border: `${rem(1)} solid var(--hidden-border)`,
          padding: rem(8),
        }}
      >
        {selectedTab === "DISPLAY SETTINGS" ? (
          <>
            Display Settings
            <div style={{ width: "fit-content", scale: 1 }}>
              <DummyFactionSummary settings={localSettings} />
            </div>
            <div style={{ width: "fit-content" }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: rem(4),
                  padding: rem(8),
                  backgroundColor: "var(--panel-2)",
                  borderRadius: rem(3),
                }}
              >
                <div
                  style={{
                    fontFamily: "var(--main-font)",
                    fontWeight: 800,
                    fontSize: rem(11),
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "var(--muted-text)",
                  }}
                >
                  Tech Summary
                </div>
                <ChipGroup>
                  <Chip
                    toggleFn={() =>
                      updateLocalSetting(
                        "fs-tech-summary-display",
                        "NUMBER+ICON+TREE",
                      )
                    }
                    selected={techSummarySetting === "NUMBER+ICON+TREE"}
                    style={{ height: rem(32) }}
                  >
                    <div
                      className="flexRow"
                      style={{
                        gap: rem(4),
                        fontFamily: "var(--main-font)",
                      }}
                    >
                      2<TechIcon type="GREEN" size={16} />
                      <DummyTechTree />
                    </div>
                  </Chip>
                  <Chip
                    toggleFn={() =>
                      updateLocalSetting(
                        "fs-tech-summary-display",
                        "NUMBER+ICON",
                      )
                    }
                    selected={techSummarySetting === "NUMBER+ICON"}
                    style={{ height: rem(32) }}
                  >
                    <div
                      className="flexRow"
                      style={{
                        gap: rem(4),
                        fontFamily: "var(--main-font)",
                      }}
                    >
                      2<TechIcon type="GREEN" size={16} />
                    </div>
                  </Chip>
                  <Chip
                    toggleFn={() =>
                      updateLocalSetting("fs-tech-summary-display", "ICON+TREE")
                    }
                    selected={techSummarySetting === "ICON+TREE"}
                    style={{ height: rem(32) }}
                  >
                    <div
                      className="flexRow"
                      style={{
                        gap: rem(4),
                        fontFamily: "var(--main-font)",
                      }}
                    >
                      <TechIcon type="GREEN" size={16} />
                      <DummyTechTree />
                    </div>
                  </Chip>
                  <Chip
                    toggleFn={() =>
                      updateLocalSetting(
                        "fs-tech-summary-display",
                        "NUMBER+TREE",
                      )
                    }
                    selected={techSummarySetting === "NUMBER+TREE"}
                    style={{ height: rem(32) }}
                  >
                    <div
                      className="flexRow"
                      style={{
                        gap: rem(4),
                        fontFamily: "var(--main-font)",
                      }}
                    >
                      2
                      <DummyTechTree />
                    </div>
                  </Chip>
                  <Chip
                    toggleFn={() =>
                      updateLocalSetting("fs-tech-summary-display", "TREE")
                    }
                    selected={techSummarySetting === "TREE"}
                    style={{ height: rem(32) }}
                  >
                    <div
                      className="flexRow"
                      style={{
                        gap: rem(4),
                        fontFamily: "var(--main-font)",
                      }}
                    >
                      <DummyTechTree />
                    </div>
                  </Chip>
                </ChipGroup>
              </div>
            </div>
            <div className="flexRow">
              <div>
                Left:
                <ChipGroup
                  style={{
                    flexDirection: "column",
                    borderRadius: "0.6em",
                    gap: "0.125em",
                  }}
                >
                  <Chip
                    selected={localSettings["fs-left"] === "NONE"}
                    toggleFn={() => updateLocalSetting("fs-left", "NONE")}
                  >
                    None
                  </Chip>
                  <Chip
                    selected={localSettings["fs-left"] === "TECHS"}
                    toggleFn={() => updateLocalSetting("fs-left", "TECHS")}
                  >
                    Techs
                  </Chip>
                  <Chip
                    selected={localSettings["fs-left"] === "OBJECTIVES"}
                    toggleFn={() => updateLocalSetting("fs-left", "OBJECTIVES")}
                  >
                    Objectives
                  </Chip>
                  <Chip
                    selected={localSettings["fs-left"] === "PLANETS"}
                    toggleFn={() => updateLocalSetting("fs-left", "PLANETS")}
                  >
                    Planets
                  </Chip>
                  <Chip
                    selected={localSettings["fs-left"] === "TIMER"}
                    toggleFn={() => updateLocalSetting("fs-left", "TIMER")}
                  >
                    Timer
                  </Chip>
                </ChipGroup>
              </div>
              <div>
                Center:
                <ChipGroup
                  style={{
                    flexDirection: "column",
                    borderRadius: "0.6em",
                    gap: "0.125em",
                  }}
                >
                  <Chip
                    selected={localSettings["fs-center"] === "NONE"}
                    toggleFn={() => updateLocalSetting("fs-center", "NONE")}
                  >
                    None
                  </Chip>
                  <Chip
                    selected={localSettings["fs-center"] === "TECHS"}
                    toggleFn={() => updateLocalSetting("fs-center", "TECHS")}
                  >
                    Techs
                  </Chip>
                  <Chip
                    selected={localSettings["fs-center"] === "OBJECTIVES"}
                    toggleFn={() =>
                      updateLocalSetting("fs-center", "OBJECTIVES")
                    }
                  >
                    Objectives
                  </Chip>
                  <Chip
                    selected={localSettings["fs-center"] === "PLANETS"}
                    toggleFn={() => updateLocalSetting("fs-center", "PLANETS")}
                  >
                    Planets
                  </Chip>
                  <Chip
                    selected={localSettings["fs-center"] === "TIMER"}
                    toggleFn={() => updateLocalSetting("fs-center", "TIMER")}
                  >
                    Timer
                  </Chip>
                </ChipGroup>
              </div>
              <div>
                Right:
                <ChipGroup
                  style={{
                    flexDirection: "column",
                    borderRadius: "0.6em",
                    gap: "0.125em",
                  }}
                >
                  <Chip
                    selected={localSettings["fs-right"] === "NONE"}
                    toggleFn={() => updateLocalSetting("fs-right", "NONE")}
                  >
                    None
                  </Chip>
                  <Chip
                    selected={localSettings["fs-right"] === "TECHS"}
                    toggleFn={() => updateLocalSetting("fs-right", "TECHS")}
                  >
                    Techs
                  </Chip>
                  <Chip
                    selected={localSettings["fs-right"] === "OBJECTIVES"}
                    toggleFn={() =>
                      updateLocalSetting("fs-right", "OBJECTIVES")
                    }
                  >
                    Objectives
                  </Chip>
                  <Chip
                    selected={localSettings["fs-right"] === "PLANETS"}
                    toggleFn={() => updateLocalSetting("fs-right", "PLANETS")}
                  >
                    Planets
                  </Chip>
                  <Chip
                    selected={localSettings["fs-right"] === "TIMER"}
                    toggleFn={() => updateLocalSetting("fs-right", "TIMER")}
                  >
                    Timer
                  </Chip>
                </ChipGroup>
              </div>
              <div>
                Left Label:
                <ChipGroup
                  style={{
                    flexDirection: "column",
                    borderRadius: "0.6em",
                    gap: "0.125em",
                  }}
                >
                  <Chip
                    selected={localSettings["fs-left-label"] === "NONE"}
                    toggleFn={() => updateLocalSetting("fs-left-label", "NONE")}
                  >
                    None
                  </Chip>
                  <Chip
                    selected={localSettings["fs-left-label"] === "NAME"}
                    toggleFn={() => updateLocalSetting("fs-left-label", "NAME")}
                  >
                    Name
                  </Chip>
                  <Chip
                    selected={localSettings["fs-left-label"] === "TIMER"}
                    toggleFn={() =>
                      updateLocalSetting("fs-left-label", "TIMER")
                    }
                  >
                    Timer
                  </Chip>
                  <Chip
                    selected={localSettings["fs-left-label"] === "VPS"}
                    toggleFn={() => updateLocalSetting("fs-left-label", "VPS")}
                  >
                    VPs
                  </Chip>
                </ChipGroup>
              </div>
              <div>
                Right Label:{" "}
                <ChipGroup
                  style={{
                    flexDirection: "column",
                    borderRadius: "0.6em",
                    gap: "0.125em",
                  }}
                >
                  <Chip
                    selected={localSettings["fs-right-label"] === "NONE"}
                    toggleFn={() =>
                      updateLocalSetting("fs-right-label", "NONE")
                    }
                  >
                    None
                  </Chip>
                  <Chip
                    selected={localSettings["fs-right-label"] === "NAME"}
                    toggleFn={() =>
                      updateLocalSetting("fs-right-label", "NAME")
                    }
                  >
                    Name
                  </Chip>
                  <Chip
                    selected={localSettings["fs-right-label"] === "TIMER"}
                    toggleFn={() =>
                      updateLocalSetting("fs-right-label", "TIMER")
                    }
                  >
                    Timer
                  </Chip>
                  <Chip
                    selected={localSettings["fs-right-label"] === "VPS"}
                    toggleFn={() => updateLocalSetting("fs-right-label", "VPS")}
                  >
                    VPs
                  </Chip>
                </ChipGroup>
              </div>
            </div>
          </>
        ) : null}
        {selectedTab === "TIMER SETTINGS" ? (
          <TurnAlertSettings
            settings={localSettings}
            updateSetting={updateLocalSetting}
          />
        ) : null}
        {selectedTab === "GAME SETTINGS" ? (
          <>
            <GameSettings gameId={gameId} />
          </>
        ) : null}
      </div>
    </>
  );
}

function GameSettings({ gameId }: { gameId: string }) {
  const changeOption = useChangeOption();
  const orderedFactionIds = useOrderedFactionIds("MAP");
  const factions = useFactions();
  const options = useOptions();
  const updateFaction = useUpdateFaction();

  const selectedColors = Object.values(factions).map(
    (faction) => faction.color,
  );

  return (
    <>
      <div className="flexRow">
        <FormattedMessage
          id="R06tnh"
          description="A label for a selector specifying the number of victory points required."
          defaultMessage="Victory Points"
        />
        :
        <NumberInput
          value={options["victory-points"]}
          onChange={(newVal) => changeOption(gameId, "victory-points", newVal)}
          minValue={0}
        />
      </div>
      <LabeledDiv
        label={
          <FormattedMessage
            id="r2htpd"
            description="Text on a button that will randomize factions."
            defaultMessage="Factions"
          />
        }
        style={{
          width: "fit-content",
        }}
      >
        {orderedFactionIds.map((factionId, index) => {
          const faction = factions[factionId];
          if (!faction) {
            return null;
          }
          return (
            <div key={faction.id} className="flexRow">
              <div
                style={{
                  borderRadius: "100%",
                  border: `2px solid ${convertToFactionBorder(faction.color)}`,
                  padding: rem(2),
                }}
              >
                <FactionComponents.Icon factionId={faction.id} size={36} />
              </div>
              <PlayerNameInput
                color={convertToFactionBorder(faction.color)}
                playerName={faction.playerName}
                updatePlayerName={(name) =>
                  updateFaction(gameId, factionId, { playerName: name })
                }
                tabIndex={index + 1}
              />
              <ColorPicker
                pickedColor={faction.color}
                selectedColors={selectedColors}
                updateColor={(color) => {
                  updateFaction(gameId, factionId, { color });
                }}
              />
            </div>
          );
        })}
      </LabeledDiv>
    </>
  );
}
