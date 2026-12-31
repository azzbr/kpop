// ─── Audio Context ───────────────────────────────────────────────────────────

let _ctx: AudioContext | null = null;
/** Sound-effect volume 0–1 (Parent corner). Music has its own volume. */
let _sfxVolume = 1;
export function setSfxVolume(v: number): void { _sfxVolume = Math.max(0, Math.min(1, v)); }

/** Call this once a user gesture has occurred so the context is running. */
export function initAudio(): void {
  if (typeof window === 'undefined') return;
  try {
    if (!_ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      _ctx = new AC();
    }
    if (_ctx.state === 'suspended') {
      _ctx.resume().catch(() => {});
    }
  } catch {
    // silently ignore — audio is not critical
  }
}

// Auto-unlock on first user gesture (covers sounds triggered from useEffect)
if (typeof document !== 'undefined') {
  const _unlock = () => {
    initAudio();
    document.removeEventListener('click', _unlock, true);
    document.removeEventListener('keydown', _unlock, true);
    document.removeEventListener('touchstart', _unlock, true);
  };
  document.addEventListener('click', _unlock, true);
  document.addEventListener('keydown', _unlock, true);
  document.addEventListener('touchstart', _unlock, true);
}

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!_ctx) return null; // not yet unlocked; skip silently
  if (_ctx.state === 'suspended') {
    _ctx.resume().catch(() => {});
    return null; // skip this sound — will work on next call
  }
  return _ctx;
}

// ─── Core engine ─────────────────────────────────────────────────────────────

type OscType = OscillatorType;

interface Tone {
  freq: number;
  dur: number;
  type?: OscType;
  vol?: number;
}

function schedule(tones: Tone[], gapSec = 0.04): void {
  if (_sfxVolume <= 0) return;
  const ctx = ac();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01; // tiny safety buffer
  let offset = 0;

  for (const t of tones) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = t.type ?? 'sine';
    osc.frequency.value = t.freq;

    const v = (t.vol ?? 0.28) * _sfxVolume;
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.linearRampToValueAtTime(v, now + offset + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + t.dur);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + t.dur + 0.04);

    offset += t.dur + gapSec;
  }
}

// ─── Sound effects ────────────────────────────────────────────────────────────

/** Short click — button tap */
export const playClick = () =>
  schedule([{ freq: 720, dur: 0.06, type: 'square', vol: 0.12 }], 0);

/** Two-note rising chime — correct answer */
export const playCorrect = () =>
  schedule(
    [
      { freq: 660, dur: 0.12, type: 'triangle', vol: 0.28 },
      { freq: 990, dur: 0.18, type: 'triangle', vol: 0.28 },
    ],
    0.03
  );

/** Low buzzer — wrong answer */
export const playWrong = () =>
  schedule([{ freq: 160, dur: 0.28, type: 'sawtooth', vol: 0.22 }], 0);

/** 4-note ascending fanfare — win / game complete */
export const playWin = () =>
  schedule(
    [
      { freq: 523, dur: 0.13, type: 'triangle', vol: 0.30 },
      { freq: 659, dur: 0.13, type: 'triangle', vol: 0.30 },
      { freq: 784, dur: 0.13, type: 'triangle', vol: 0.30 },
      { freq: 1047, dur: 0.30, type: 'triangle', vol: 0.32 },
    ],
    0.04
  );

/** Pop — card flip, bubble pop, tile match */
export const playPop = () =>
  schedule([{ freq: 880, dur: 0.07, type: 'sine', vol: 0.24 }], 0);

/** Hit — rhythm game good tap */
export const playHit = () =>
  schedule([{ freq: 740, dur: 0.09, type: 'triangle', vol: 0.26 }], 0);

/** Perfect — rhythm game perfect tap (two-tone sparkle) */
export const playPerfect = () =>
  schedule(
    [
      { freq: 1046, dur: 0.07, type: 'triangle', vol: 0.28 },
      { freq: 1318, dur: 0.12, type: 'triangle', vol: 0.26 },
    ],
    0.02
  );

/** Power-up / unlock — easter egg revealed */
export const playUnlock = () =>
  schedule(
    [
      { freq: 440, dur: 0.10, type: 'sine', vol: 0.22 },
      { freq: 554, dur: 0.10, type: 'sine', vol: 0.22 },
      { freq: 659, dur: 0.10, type: 'sine', vol: 0.22 },
      { freq: 880, dur: 0.22, type: 'sine', vol: 0.26 },
    ],
    0.03
  );

/** Countdown tick */
export const playTick = () =>
  schedule([{ freq: 1100, dur: 0.06, type: 'square', vol: 0.16 }], 0);

/** Time-out warning buzz */
export const playTimeOut = () =>
  schedule(
    [
      { freq: 300, dur: 0.15, type: 'sawtooth', vol: 0.22 },
      { freq: 200, dur: 0.20, type: 'sawtooth', vol: 0.22 },
    ],
    0.02
  );

/** Coin / star collect */
export const playCoin = () =>
  schedule(
    [
      { freq: 987, dur: 0.08, type: 'triangle', vol: 0.25 },
      { freq: 1318, dur: 0.12, type: 'triangle', vol: 0.25 },
    ],
    0.02
  );

/**
 * Quiz "thinking" music: a soft looping bass + arpeggio while a question is open.
 * Returns a stop function. Gets faster for the last 5 seconds if `urgent()` returns true.
 */
export function startQuizMusic(urgent: () => boolean = () => false): () => void {
  const notes = [262, 330, 392, 330, 294, 349, 440, 349];
  let i = 0;
  let stopped = false;
  let timer: number | undefined;
  const tick = () => {
    if (stopped) return;
    const fast = urgent();
    const n = notes[i % notes.length];
    schedule([{ freq: n, dur: 0.12, type: 'triangle', vol: 0.09 }], 0);
    if (i % 4 === 0) schedule([{ freq: n / 2, dur: 0.22, type: 'sine', vol: 0.12 }], 0);
    i++;
    timer = window.setTimeout(tick, fast ? 140 : 250);
  };
  tick();
  return () => { stopped = true; window.clearTimeout(timer); };
}

/**
 * One synth note on the shared (already unlocked) audio context, scaled by the sound-effect
 * volume. For small local loops such as Star Grab's dance tune.
 */
export function playNote(freq: number, durSec: number, type: OscillatorType = 'triangle', vol = 0.1): void {
  schedule([{ freq, dur: durSec, type, vol }], 0);
}

let _hiss: AudioBuffer | null = null;

/** A short breath of filtered noise that slides from one pitch to another: swishes and splashes. */
function hiss(from: number, to: number, durSec: number, vol: number, q: number): void {
  if (_sfxVolume <= 0) return;
  const ctx = ac();
  if (!ctx) return;
  if (!_hiss) {
    _hiss = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate);
    const d = _hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const now = ctx.currentTime + 0.005;
  const src = ctx.createBufferSource();
  src.buffer = _hiss;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = q;
  band.frequency.setValueAtTime(from, now);
  band.frequency.exponentialRampToValueAtTime(to, now + durSec);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol * _sfxVolume, now + durSec * 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
  src.connect(band).connect(gain).connect(ctx.destination);
  src.start(now, Math.random() * 0.2);
  src.stop(now + durSec + 0.02);
}

/** A blade through the air. */
export const playSwish = () => hiss(900, 4200, 0.13, 0.16, 1.1);
/** Juicy: fruit cut, a splash. */
export const playSquish = () => hiss(1500, 320, 0.15, 0.5, 0.8);
/** A big wet splash (ink). */
export const playSplash = () => { hiss(700, 120, 0.42, 0.7, 0.6); schedule([{ freq: 130, dur: 0.22, type: 'sine', vol: 0.3 }], 0); };
/** Pool: two balls meet, a cushion, a ball drops into its pocket. `hard` is 0–1. */
export const playClack = (hard: number) => { hiss(6200, 2600, 0.026, 0.12 + hard * 0.75, 2.2); schedule([{ freq: 2350 + hard * 500, dur: 0.028, type: 'sine', vol: 0.03 + hard * 0.2 }], 0); };
export const playCushion = (hard: number) => { hiss(420, 160, 0.08, 0.1 + hard * 0.5, 0.9); schedule([{ freq: 118, dur: 0.07, type: 'sine', vol: 0.04 + hard * 0.16 }], 0); };
export const playPocket = () => { hiss(900, 200, 0.12, 0.35, 0.8); schedule([{ freq: 170, dur: 0.1, type: 'sine', vol: 0.22 }, { freq: 120, dur: 0.13, type: 'sine', vol: 0.18 }], 0.07); };
