import { useRef } from "react";
import { Settings } from "../../util/settings";
import { playChime, playTick, playTimeUp } from "../../util/turnAlertSounds";
import { rem } from "../../util/util";
import Chip from "../Chip/Chip";
import LabeledDiv from "../LabeledDiv/LabeledDiv";
import NumberInput from "../NumberInput/NumberInput";

type UpdateSetting = <T extends keyof Settings>(
  setting: T,
  value: Settings[T],
) => void;

const PREVIEW_TICKS = 6;

export default function TurnAlertSettings({
  settings,
  updateSetting,
}: {
  settings: Settings;
  updateSetting: UpdateSetting;
}) {
  const previewTimeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const volume = settings["turn-alert-volume"];

  function previewCountdown() {
    for (const timeout of previewTimeouts.current) {
      clearTimeout(timeout);
    }
    previewTimeouts.current = [];
    for (let i = 0; i < PREVIEW_TICKS; i++) {
      previewTimeouts.current.push(
        setTimeout(
          () => playTick(volume, i % 2 === 1, PREVIEW_TICKS - i <= 3),
          i * 1000,
        ),
      );
    }
    previewTimeouts.current.push(
      setTimeout(() => playTimeUp(volume), PREVIEW_TICKS * 1000),
    );
  }

  const rowStyle = {
    alignItems: "center",
    flexWrap: "wrap",
    gap: rem(8),
  } as const;

  return (
    <div style={{ width: "fit-content" }}>
      <LabeledDiv
        label="Turn Alerts (this device only)"
        innerStyle={{ gap: rem(12), alignItems: "flex-start" }}
      >
        <div className="flexRow" style={rowStyle}>
          <Chip
            selected={settings["turn-chime-enabled"]}
            toggleFn={(prev) => updateSetting("turn-chime-enabled", !prev)}
          >
            Chime
          </Chip>
          play a chime once a turn reaches
          <NumberInput
            value={settings["turn-chime-minutes"]}
            onChange={(value) => updateSetting("turn-chime-minutes", value)}
            minValue={1}
            maxValue={120}
          />
          minutes
          <button onClick={() => playChime(volume)}>Test</button>
        </div>
        <div className="flexRow" style={rowStyle}>
          <Chip
            selected={settings["turn-countdown-enabled"]}
            toggleFn={(prev) => updateSetting("turn-countdown-enabled", !prev)}
          >
            Countdown
          </Chip>
          tick for the last
          <NumberInput
            value={settings["turn-countdown-seconds"]}
            onChange={(value) => updateSetting("turn-countdown-seconds", value)}
            minValue={5}
            maxValue={600}
          />
          seconds before a turn reaches
          <NumberInput
            value={settings["turn-countdown-minutes"]}
            onChange={(value) => updateSetting("turn-countdown-minutes", value)}
            minValue={1}
            maxValue={120}
          />
          minutes
          <button onClick={previewCountdown}>Test</button>
        </div>
        <div className="flexRow" style={rowStyle}>
          Volume
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={volume}
            onChange={(e) =>
              updateSetting("turn-alert-volume", parseInt(e.target.value))
            }
            style={{ width: rem(160) }}
          />
          {volume}%
        </div>
        <div style={{ fontSize: rem(12), color: "var(--muted-text)" }}>
          Alerts play during Strategy and Action phase turns, and stop while the
          game is paused. Turn this on for the device at the table.
        </div>
      </LabeledDiv>
    </div>
  );
}
