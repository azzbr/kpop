// Round makers for Brain Blitz: nine quick games (they used to be nine separate Arena games) that
// come up mixed together. Pure — tested in brainBlitzRounds.test.ts.
import { makeBuzzerRounds } from '../../online/brainBuzzer';
import { pickScrambleWords, scramble } from '../../online/doodleWords';
import { pickEmojiPuzzles } from '../../online/emojiPuzzles';
import { pickOddSets } from '../../online/oddOneOut';
import { answerLength } from './raceLogic';

/** One tappable answer: a picture, words, or a colour swatch (its label only shows with the answer). */
export interface BlitzOption { emoji?: string; label: string; hex?: string }
interface TapRound<P, St = unknown> { prompt: P; options: BlitzOption[]; correctIndex: number; study?: St; studyMs?: number }
interface TypeRound<P, S = unknown> { prompt: P; answer: string; show?: S; showMs?: number; ms?: number }

type Rand = () => number;
const shuffle = <T,>(a: T[], rand: Rand) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const randInt = (lo: number, hi: number, rand: Rand) => Math.floor(rand() * (hi - lo + 1)) + lo;

// ---------- Memory Digits ----------

export const MEMORY_DIFF: Record<string, { start: number; perMs: number }> = {
  easy: { start: 3, perMs: 950 },
  medium: { start: 4, perMs: 800 },
  hard: { start: 5, perMs: 650 },
  expert: { start: 6, perMs: 520 },
};

/** One number per round, one digit longer each time; shown for len × perMs, then typed back. */
export function makeMemoryRounds(difficulty: string, total = 6, rand: Rand = Math.random): TypeRound<{ len: number }, number[]>[] {
  const diff = MEMORY_DIFF[difficulty] || MEMORY_DIFF.medium;
  return Array.from({ length: total }, (_, i) => {
    const len = diff.start + i;
    const seq = Array.from({ length: len }, () => Math.floor(rand() * 10));
    return { prompt: { len }, answer: seq.join(''), show: seq, showMs: len * diff.perMs, ms: 8000 + len * 900 };
  });
}

/** Remembering more digits is harder, so longer numbers score more. */
export const memoryPoints = (answer: string) => 100 + answer.length * 15;

// ---------- Colour Clash (Stroop) ----------

export interface Swatch { name: string; hex: string }
export const PALETTE: Swatch[] = [
  { name: 'RED', hex: '#ef4444' },
  { name: 'BLUE', hex: '#3b82f6' },
  { name: 'GREEN', hex: '#22c55e' },
  { name: 'YELLOW', hex: '#eab308' },
  { name: 'PURPLE', hex: '#a855f7' },
  { name: 'ORANGE', hex: '#f97316' },
  { name: 'PINK', hex: '#ec4899' },
  { name: 'CYAN', hex: '#06b6d4' },
];
export const COLOUR_DIFF: Record<string, { colors: number; ms: number; tricky: boolean }> = {
  easy: { colors: 4, ms: 5500, tricky: false },
  medium: { colors: 5, ms: 5000, tricky: false },
  hard: { colors: 6, ms: 4300, tricky: false },
  expert: { colors: 6, ms: 3600, tricky: true },
};

export interface ColourPrompt { word: string; inkHex: string }

/** A colour WORD printed in an ink colour; the right option is the INK. Tricky tiers sometimes match. */
export function makeColourRounds(difficulty: string, total = 14, rand: Rand = Math.random): TapRound<ColourPrompt>[] {
  const spec = COLOUR_DIFF[difficulty] || COLOUR_DIFF.medium;
  const palette = PALETTE.slice(0, spec.colors);
  return Array.from({ length: total }, () => {
    const opts = shuffle(palette, rand);
    const word = opts[randInt(0, opts.length - 1, rand)];
    let ink = opts[randInt(0, opts.length - 1, rand)];
    let guard = 0;
    while (ink.name === word.name && !(spec.tricky && rand() < 0.2) && guard < 20) {
      ink = opts[randInt(0, opts.length - 1, rand)];
      guard++;
    }
    const options: BlitzOption[] = opts.map(o => ({ label: o.name, hex: o.hex }));
    return { prompt: { word: word.name, inkHex: ink.hex }, options, correctIndex: opts.indexOf(ink) };
  });
}

// ---------- What's Missing? ----------

export interface TrayItem { emoji: string; label: string }
export const TRAY_POOL: TrayItem[] = [
  { emoji: '🍎', label: 'apple' }, { emoji: '🍌', label: 'banana' }, { emoji: '🍓', label: 'strawberry' },
  { emoji: '🍕', label: 'pizza' }, { emoji: '🍔', label: 'burger' }, { emoji: '🍩', label: 'donut' },
  { emoji: '🍦', label: 'ice cream' }, { emoji: '🎂', label: 'cake' }, { emoji: '🥕', label: 'carrot' },
  { emoji: '🌽', label: 'corn' }, { emoji: '🐶', label: 'dog' }, { emoji: '🐱', label: 'cat' },
  { emoji: '🦁', label: 'lion' }, { emoji: '🐯', label: 'tiger' }, { emoji: '🐸', label: 'frog' },
  { emoji: '🐢', label: 'turtle' }, { emoji: '🐧', label: 'penguin' }, { emoji: '🦋', label: 'butterfly' },
  { emoji: '🐝', label: 'bee' }, { emoji: '🐙', label: 'octopus' }, { emoji: '🦄', label: 'unicorn' },
  { emoji: '🚗', label: 'car' }, { emoji: '🚌', label: 'bus' }, { emoji: '🚀', label: 'rocket' },
  { emoji: '✈️', label: 'plane' }, { emoji: '⛵', label: 'boat' }, { emoji: '🚲', label: 'bicycle' },
  { emoji: '⚽', label: 'ball' }, { emoji: '🏀', label: 'basketball' }, { emoji: '🎸', label: 'guitar' },
  { emoji: '🥁', label: 'drum' }, { emoji: '🎹', label: 'piano' }, { emoji: '🎈', label: 'balloon' },
  { emoji: '🎁', label: 'present' }, { emoji: '👑', label: 'crown' }, { emoji: '💎', label: 'diamond' },
  { emoji: '🔑', label: 'key' }, { emoji: '🌈', label: 'rainbow' }, { emoji: '⭐', label: 'star' },
  { emoji: '🌙', label: 'moon' }, { emoji: '☀️', label: 'sun' }, { emoji: '🌳', label: 'tree' },
  { emoji: '🌸', label: 'flower' }, { emoji: '🍄', label: 'mushroom' }, { emoji: '🌵', label: 'cactus' },
  { emoji: '🔥', label: 'fire' }, { emoji: '❄️', label: 'snowflake' }, { emoji: '🏰', label: 'castle' },
  { emoji: '🤖', label: 'robot' }, { emoji: '👻', label: 'ghost' }, { emoji: '🐉', label: 'dragon' },
  { emoji: '🦖', label: 'dinosaur' }, { emoji: '🧸', label: 'teddy' }, { emoji: '👟', label: 'shoe' },
  { emoji: '👒', label: 'hat' }, { emoji: '🧦', label: 'sock' }, { emoji: '✏️', label: 'pencil' },
  { emoji: '📚', label: 'books' }, { emoji: '✂️', label: 'scissors' }, { emoji: '🕯️', label: 'candle' },
];
export const MISSING_DIFF: Record<string, { count: number; viewMs: number }> = {
  easy: { count: 5, viewMs: 5000 },
  medium: { count: 7, viewMs: 6000 },
  hard: { count: 9, viewMs: 7500 },
  expert: { count: 11, viewMs: 8000 },
};

/** Study the full tray, then it comes back with one spot blank (null); pick the vanished item from 4. */
export function makeMissingRounds(difficulty: string, total = 6, rand: Rand = Math.random): TapRound<(TrayItem | null)[], TrayItem[]>[] {
  const diff = MISSING_DIFF[difficulty] || MISSING_DIFF.medium;
  return Array.from({ length: total }, () => {
    const tray = shuffle(TRAY_POOL, rand).slice(0, diff.count);
    const removeIdx = Math.floor(rand() * tray.length);
    const missing = tray[removeIdx];
    const decoys = shuffle(TRAY_POOL.filter(x => !tray.includes(x)), rand).slice(0, 3);
    const options = shuffle([missing, ...decoys], rand);
    return {
      prompt: tray.map((t, i) => (i === removeIdx ? null : t)),
      options,
      correctIndex: options.indexOf(missing),
      study: tray,
      studyMs: diff.viewMs,
    };
  });
}

// ---------- Sums ----------

const LEVELS = ['easy', 'medium', 'hard', 'expert'] as const;
export type BlitzLevel = typeof LEVELS[number];
export const levelOf = (v: string | undefined): BlitzLevel => LEVELS.find(l => l === v) ?? 'medium';

/** [lowest, highest] for a + b, a − b, a × b and the two sides of a ÷ b. */
const SUMS: Record<BlitzLevel, { add: [number, number]; times: [number, number]; divide: [number, number] | null }> = {
  easy: { add: [2, 20], times: [2, 5], divide: null },
  medium: { add: [10, 100], times: [2, 12], divide: [2, 10] },
  hard: { add: [25, 500], times: [6, 12], divide: [3, 12] },
  expert: { add: [100, 1500], times: [8, 20], divide: [6, 15] },
};
export function makeSum(level: BlitzLevel, rand: Rand = Math.random): { prompt: string; answer: string } {
  const d = SUMS[level];
  const n = ([lo, hi]: [number, number]) => randInt(lo, hi, rand);
  const op = randInt(0, d.divide ? 3 : 2, rand);
  if (op === 0) { const a = n(d.add), b = n(d.add); return { prompt: `${a} + ${b}`, answer: String(a + b) }; }
  if (op === 1) { const x = n(d.add), y = n(d.add); return { prompt: `${Math.max(x, y)} − ${Math.min(x, y)}`, answer: String(Math.abs(x - y)) }; }
  if (op === 2) { const a = n(d.times), b = n(d.times); return { prompt: `${a} × ${b}`, answer: String(a * b) }; }
  const b = n(d.divide!), c = n(d.divide!);
  return { prompt: `${b * c} ÷ ${b}`, answer: String(c) };
}

// ---------- What comes next? ----------

const six = (f: (i: number) => number) => Array.from({ length: 6 }, (_, i) => f(i));
const chain = (first: number[], next: (t: number[]) => number) => { const t = [...first]; while (t.length < 6) t.push(next(t)); return t; };
const steps = (a: number, d: number) => six(i => a + d * i);
const doubling = (a: number, r: number) => six(i => a * r ** i);
const adding = (a: number, b: number) => chain([a, b], t => t[t.length - 1] + t[t.length - 2]);

const PATTERNS: Record<BlitzLevel, ((r: (lo: number, hi: number) => number) => number[])[]> = {
  easy: [r => steps(r(1, 9), r(1, 5)), r => doubling(r(1, 4), 2), r => steps(r(1, 4) * 10, 10)],
  medium: [r => steps(r(2, 15), r(3, 12)), r => steps(r(60, 80), -r(3, 9)), r => doubling(r(1, 3), 3), () => adding(1, 2)],
  hard: [r => { const k = r(1, 4); return six(i => (k + i) ** 2); }, r => adding(r(1, 3), r(2, 4)), r => { const k = r(1, 3); return six(i => ((k + i) * (k + i + 1)) / 2); }, r => { const c = r(1, 3); return chain([r(1, 4)], t => t[t.length - 1] * 2 + c); }],
  expert: [r => { const k = r(1, 3); return six(i => (k + i) ** 3); }, r => adding(r(3, 6), r(5, 9)), r => { const a = r(1, 9), b = r(30, 45), p = r(1, 6), q = r(1, 6); return six(i => (i % 2 ? b - q * ((i - 1) / 2) : a + p * (i / 2))); }, r => chain([r(3, 6)], t => t[t.length - 1] * 2 - 1)],
};
export function makePattern(level: BlitzLevel, rand: Rand = Math.random): { prompt: string; answer: string } {
  const list = PATTERNS[level];
  const t = list[randInt(0, list.length - 1, rand)]((lo, hi) => randInt(lo, hi, rand));
  return { prompt: t.slice(0, 5).join(', '), answer: String(t[5]) };
}

// ---------- The mix ----------

export type BlitzGame = 'emoji' | 'scramble' | 'sum' | 'pattern' | 'digits' | 'odd' | 'missing' | 'truth' | 'colour';
export const BLITZ_GAMES: Record<BlitzGame, { icon: string; title: string; how: string }> = {
  emoji: { icon: '🕵️', title: 'Emoji Detective', how: 'What do the emojis mean? Type it!' },
  scramble: { icon: '🔤', title: 'Scramble', how: 'Unscramble the letters!' },
  sum: { icon: '➗', title: 'Math Sprint', how: 'Solve the sum!' },
  pattern: { icon: '📈', title: 'Pattern Quest', how: 'Which number comes next?' },
  digits: { icon: '💭', title: 'Memory Digits', how: 'Remember the number. One try!' },
  odd: { icon: '🔎', title: 'Odd One Out', how: "Tap the one that doesn't belong!" },
  missing: { icon: '👀', title: "What's Missing?", how: 'Remember the tray, then spot what vanished!' },
  truth: { icon: '✅', title: 'True or False', how: 'Is it true? Tap fast!' },
  colour: { icon: '🌈', title: 'Colour Clash', how: 'Tap the colour of the ink, not the word!' },
};
/** What the host can pick in the lobby. */
export const BLITZ_MIXES: Record<string, BlitzGame[]> = {
  all: ['odd', 'sum', 'emoji', 'truth', 'missing', 'scramble', 'colour', 'pattern', 'digits'],
  words: ['emoji', 'scramble', 'odd', 'truth'],
  numbers: ['sum', 'pattern', 'digits'],
  eyes: ['colour', 'missing', 'odd', 'truth'],
};

export type BlitzPrompt =
  | { kind: 'text'; text: string }
  | { kind: 'letters'; text: string }
  | { kind: 'ink'; word: string; hex: string }
  | { kind: 'tray'; tray: (BlitzOption | null)[] }
  | { kind: 'recall'; len: number };

/** One round. `answer` / `alts` / `correctIndex` stay on the host until the round is over. */
export interface BlitzRound {
  game: BlitzGame;
  prompt: BlitzPrompt;
  ms: number;
  /** Shown first, then taken away (Memory Digits, What's Missing?). */
  study?: { digits?: string; tray?: BlitzOption[] };
  studyMs?: number;
  hint?: string;
  /** Tap one of these… */
  options?: BlitzOption[];
  correctIndex?: number;
  /** …or type this. */
  type?: 'words' | 'digits';
  answer?: string;
  alts?: string[];
  /** Forgive one small typo. */
  fuzzy?: boolean;
  /** One guess only. */
  oneTry?: boolean;
}

const plainLabel = (s: string) => s.replace(/\s*\(.*\)$/, '');

export function makeRound(game: BlitzGame, level: BlitzLevel, rand: Rand = Math.random): BlitzRound {
  switch (game) {
    case 'emoji': {
      const p = pickEmojiPuzzles(1)[0];
      return { game, prompt: { kind: 'text', text: p.emoji }, ms: 25000, type: 'words', answer: p.answer, alts: p.alt, fuzzy: true, hint: `${p.hint ? `${p.hint} · ` : ''}${answerLength(p.answer)} letters` };
    }
    case 'scramble': {
      const w = pickScrambleWords(1)[0];
      return { game, prompt: { kind: 'letters', text: scramble(w.word) }, ms: 25000, type: 'words', answer: w.word, hint: w.category };
    }
    case 'sum': {
      const p = makeSum(level, rand);
      return { game, prompt: { kind: 'text', text: `${p.prompt} = ?` }, ms: 20000, type: 'digits', answer: p.answer };
    }
    case 'pattern': {
      const p = makePattern(level, rand);
      return { game, prompt: { kind: 'text', text: `${p.prompt}, ?` }, ms: 22000, type: 'digits', answer: p.answer };
    }
    case 'digits': {
      const r = makeMemoryRounds(level, 3, rand)[randInt(0, 2, rand)];
      return { game, prompt: { kind: 'recall', len: r.answer.length }, study: { digits: r.answer }, studyMs: r.showMs, ms: r.ms!, type: 'digits', answer: r.answer, oneTry: true };
    }
    case 'odd': {
      const set = pickOddSets(level === 'easy' ? 'easy' : level === 'expert' ? 'expert' : 'hard', 1)[0];
      // Some odd ones carry a note, "apple (floats)", that would give the answer away.
      const items = shuffle([...set.sames.map(o => ({ o, odd: false })), { o: set.odd, odd: true }], rand);
      return { game, prompt: { kind: 'text', text: "Which one doesn't belong?" }, ms: 14000, options: items.map(i => ({ emoji: i.o.emoji, label: plainLabel(i.o.label) })), correctIndex: items.findIndex(i => i.odd), hint: undefined };
    }
    case 'missing': {
      const r = makeMissingRounds(level, 1, rand)[0];
      return { game, prompt: { kind: 'tray', tray: r.prompt }, study: { tray: r.study }, studyMs: r.studyMs, ms: 13000, options: r.options, correctIndex: r.correctIndex };
    }
    case 'truth': {
      const b = makeBuzzerRounds(level, 1)[0];
      return { game, prompt: { kind: 'text', text: b.prompt }, ms: 10000, options: [{ emoji: '✅', label: 'TRUE' }, { emoji: '❌', label: 'FALSE' }], correctIndex: b.isTrue ? 0 : 1 };
    }
    case 'colour': {
      const r = makeColourRounds(level, 1, rand)[0];
      return { game, prompt: { kind: 'ink', word: r.prompt.word, hex: r.prompt.inkHex }, ms: COLOUR_DIFF[level].ms + 1500, options: r.options, correctIndex: r.correctIndex };
    }
  }
}

/** `n` rounds from the mix: every game once before any comes back, never the same one twice in a row, no repeated question. */
export function makeBlitz(mix: string | undefined, level: BlitzLevel, n: number, rand: Rand = Math.random): BlitzRound[] {
  const games = BLITZ_MIXES[mix ?? 'all'] ?? BLITZ_MIXES.all;
  const out: BlitzRound[] = [];
  const seen = new Set<string>();
  let bag: BlitzGame[] = [];
  while (out.length < n) {
    if (bag.length === 0) {
      bag = shuffle(games, rand);
      if (bag.length > 1 && bag[0] === out[out.length - 1]?.game) bag.push(bag.shift()!);
    }
    const game = bag.shift()!;
    let r = makeRound(game, level, rand);
    const key = (x: BlitzRound) => `${x.game}|${x.answer ?? ''}|${JSON.stringify(x.prompt)}|${game === 'odd' ? x.options!.map(o => o.label).sort().join() : ''}`;
    for (let tries = 0; seen.has(key(r)) && tries < 20; tries++) r = makeRound(game, level, rand);
    seen.add(key(r));
    out.push(r);
  }
  return out;
}
