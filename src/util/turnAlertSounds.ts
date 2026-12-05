// Small Web Audio synthesizer for turn alerts. Everything is generated in the
// browser, so no audio files need to be shipped.

let audioCtx: AudioContext | null = null;
let unlockListenersAdded = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) {
      return null;
    }
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Browsers only allow audio to start after a user gesture. Players click
// around the app constantly, so resume the audio context on the first one.
export function enableTurnAlertAudio() {
  if (typeof window === "undefined" || unlockListenersAdded) {
    return;
  }
  unlockListenersAdded = true;
  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === "running") {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchend", unlock);
    }
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  window.addEventListener("touchend", unlock);
}

function masterGain(ctx: AudioContext, volume: number) {
  const gain = ctx.createGain();
  // Perceived loudness is roughly logarithmic, so square the 0-1 value.
  const v = Math.max(0, Math.min(volume, 100)) / 100;
  gain.gain.value = v * v;
  gain.connect(ctx.destination);
  return gain;
}

function bell(
  ctx: AudioContext,
  out: AudioNode,
  freq: number,
  start: number,
  duration: number,
  level: number,
) {
  // A fundamental plus a couple of soft overtones gives a bell/chime timbre.
  const partials: [number, number][] = [
    [1, 1],
    [2, 0.35],
    [3.01, 0.12],
  ];
  for (const [ratio, partialLevel] of partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * ratio;
    const peak = level * partialLevel;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      start + duration / ratio ** 0.5,
    );
    osc.connect(gain);
    gain.connect(out);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }
}

let noiseBuffer: AudioBuffer | null = null;
function getNoiseBuffer(ctx: AudioContext) {
  if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
    const length = Math.floor(ctx.sampleRate * 0.1);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  return noiseBuffer;
}

/** A gentle ascending three-note chime. */
export function playChime(volume: number) {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  const out = masterGain(ctx, volume);
  const now = ctx.currentTime + 0.02;
  // E5, G#5, B5 - an E major arpeggio.
  const notes = [659.25, 830.61, 987.77];
  notes.forEach((freq, index) => {
    bell(ctx, out, freq, now + index * 0.18, 1.8, 0.35);
  });
}

/**
 * A single mechanical clock tick. Alternates between "tick" and "tock", and
 * gets sharper when `urgent` is set.
 */
export function playTick(volume: number, tock: boolean, urgent: boolean) {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  const out = masterGain(ctx, volume);
  const now = ctx.currentTime + 0.01;

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = (tock ? 2200 : 3200) * (urgent ? 1.3 : 1);
  // A wide band keeps most of the noise energy; a narrow one sounds thin.
  filter.Q.value = 1.5;
  const noiseGain = ctx.createGain();
  const level = urgent ? 2.4 : 1.8;
  noiseGain.gain.setValueAtTime(level, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(out);
  noise.start(now);
  noise.stop(now + 0.06);

  // A short low "knock" gives the tick some body.
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = tock ? 700 : 950;
  oscGain.gain.setValueAtTime(level * 0.3, now);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
  osc.connect(oscGain);
  oscGain.connect(out);
  osc.start(now);
  osc.stop(now + 0.05);
}

/** Played when the countdown reaches zero. */
export function playTimeUp(volume: number) {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  const out = masterGain(ctx, volume);
  const now = ctx.currentTime + 0.02;
  for (let i = 0; i < 3; i++) {
    bell(ctx, out, 1046.5, now + i * 0.3, 0.9, 0.45);
    bell(ctx, out, 1318.5, now + i * 0.3, 0.9, 0.25);
  }
}
