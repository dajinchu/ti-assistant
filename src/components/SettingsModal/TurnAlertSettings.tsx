import { useRef } from "react";
import { Settings } from "../../util/settings";
import { playChime, playTick, playTimeUp } from "../../util/turnAlertSounds";
import { rem } from "../../util/util";
import NumberInput from "../NumberInput/NumberInput";
import Toggle from "../Toggle/Toggle";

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

  const controlsStyle = {
    alignItems: "center",
    flexWrap: "wrap",
    gap: rem(6),
    justifyContent: "flex-start",
  } as const;
  const previewStyle = { fontSize: rem(12), padding: `${rem(2)} ${rem(6)}` };

  return (
    <>
      Turn Alerts
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "auto auto",
          alignItems: "center",
          columnGap: rem(12),
          rowGap: rem(8),
        }}
      >
        <Toggle
          selected={settings["turn-chime-enabled"]}
          style={{ fontSize: "inherit" }}
          toggleFn={(prev) => updateSetting("turn-chime-enabled", !prev)}
        >
          Chime
        </Toggle>
        <div className="flexRow" style={controlsStyle}>
          at
          <NumberInput
            value={settings["turn-chime-minutes"]}
            onChange={(value) => updateSetting("turn-chime-minutes", value)}
            minValue={1}
            maxValue={120}
          />
          min
          <button
            style={previewStyle}
            onClick={() => playChime(volume)}
            title="Preview"
          >
            ▶
          </button>
        </div>

        <Toggle
          selected={settings["turn-countdown-enabled"]}
          style={{ fontSize: "inherit" }}
          toggleFn={(prev) => updateSetting("turn-countdown-enabled", !prev)}
        >
          Countdown
        </Toggle>
        <div className="flexRow" style={controlsStyle}>
          last
          <NumberInput
            value={settings["turn-countdown-seconds"]}
            onChange={(value) => updateSetting("turn-countdown-seconds", value)}
            minValue={5}
            maxValue={600}
          />
          s before
          <NumberInput
            value={settings["turn-countdown-minutes"]}
            onChange={(value) => updateSetting("turn-countdown-minutes", value)}
            minValue={1}
            maxValue={120}
          />
          min
          <button
            style={previewStyle}
            onClick={previewCountdown}
            title="Preview"
          >
            ▶
          </button>
        </div>

        <div style={{ textAlign: "right" }}>Volume</div>
        <div className="flexRow" style={controlsStyle}>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={volume}
            onChange={(e) =>
              updateSetting("turn-alert-volume", parseInt(e.target.value))
            }
            style={{ width: rem(140) }}
          />
          {volume}%
        </div>
      </div>
      <div
        style={{
          fontSize: rem(12),
          color: "var(--muted-text)",
          maxWidth: rem(360),
        }}
      >
        This device only. Alerts play during Strategy and Action phase turns,
        but not while secondaries are resolved or the game is paused.
      </div>
    </>
  );
}
