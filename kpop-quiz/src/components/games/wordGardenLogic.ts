// Word Garden: join letters of the wheel to words and fill the little crossword. Pure rules.
// Levels: data/wordGarden.ts (48, in four gardens of twelve). No clock: stars only depend on the hints.
import { GARDEN_LEVELS } from '../../data/wordGarden';
import type { GardenLevel } from '../../data/wordGarden';
import { WORDS_3_4 } from '../../data/words34';
import { ANSWERS_5 } from '../../data/words5Answers';
import { ALLOWED_5 } from '../../data/words5Allowed';
import { GARDEN_WORDS } from '../../data/gardenWords';
import { isRude } from '../../online/rudeWords';

export const PER_GARDEN = 12;
export const GARDENS = [
  { name: 'Meadow', emoji: '🌻' }, { name: 'Berry Patch', emoji: '🍓' }, { name: 'Jungle', emoji: '🌴' }, { name: 'Moon Garden', emoji: '🌙' },
] as const;
/** Extra words (not in the crossword) that fill the seed jar; a full jar is one free hint. */
export const JAR = 5;

export interface Cell { x: number; y: number; letter: string; words: number[] }
export interface Garden { n: number; level: GardenLevel; cells: Map<string, Cell>; w: number; h: number; found: Set<number>; open: Set<string>; hints: number; extra: Set<string> }
export type Try = { kind: 'found'; index: number; also: number[] } | { kind: 'again'; index: number } | { kind: 'extra' } | { kind: 'extraAgain' } | { kind: 'short' } | { kind: 'no' };

const key = (x: number, y: number) => `${x},${y}`;
export function plant(n: number): Garden {
  const level = GARDEN_LEVELS[n - 1], cells = new Map<string, Cell>();
  level.words.forEach(([word, x, y, down], i) => [...word].forEach((letter, k) => { const cx = x + (down ? 0 : k), cy = y + (down ? k : 0), c = cells.get(key(cx, cy)); if (c) c.words.push(i); else cells.set(key(cx, cy), { x: cx, y: cy, letter, words: [i] }); }));
  const all = [...cells.values()];
  return { n, level, cells, w: Math.max(...all.map(c => c.x)) + 1, h: Math.max(...all.map(c => c.y)) + 1, found: new Set(), open: new Set(), hints: 0, extra: new Set() };
}
export const cellsOf = (g: Garden, i: number) => { const [word, x, y, down] = g.level.words[i]; return [...word].map((_, k) => key(x + (down ? 0 : k), y + (down ? k : 0))); };
export const isDone = (g: Garden) => g.found.size === g.level.words.length;

let known: Set<string> | null = null;
/** Every word the garden knows (for extra words). Word Guess's big list has some that aren't for us. */
export const isWord = (w: string) => !isRude(w) && (known ??= new Set([...WORDS_3_4, ...ANSWERS_5, ...ALLOWED_5.split(/\s+/), ...GARDEN_WORDS, ...GARDEN_LEVELS.map(l => l.wheel)])).has(w);

/** Words whose letters are all there now (through crossings or hints) count as found. */
function complete(g: Garden): number[] {
  const out: number[] = [];
  g.level.words.forEach((_, i) => { if (!g.found.has(i) && cellsOf(g, i).every(k => g.open.has(k))) { g.found.add(i); out.push(i); } });
  return out;
}
export function tryWord(g: Garden, word: string): Try {
  if (word.length < 3) return { kind: 'short' };
  const index = g.level.words.findIndex(w => w[0] === word);
  if (index >= 0) {
    if (g.found.has(index)) return { kind: 'again', index };
    g.found.add(index);
    for (const k of cellsOf(g, index)) g.open.add(k);
    return { kind: 'found', index, also: complete(g) };
  }
  if (g.extra.has(word)) return { kind: 'extraAgain' };
  if (!isWord(word)) return { kind: 'no' };
  g.extra.add(word);
  return { kind: 'extra' };
}
/** Opens the next letter of the shortest word she hasn't found. `free` hints (from the seed jar) don't cost a star. */
export function hint(g: Garden, free = false): { key: string; also: number[] } | null {
  const left = g.level.words.map((w, i) => ({ i, len: w[0].length })).filter(w => !g.found.has(w.i)).sort((a, b) => a.len - b.len);
  if (!left.length) return null;
  const k = cellsOf(g, left[0].i).find(c => !g.open.has(c))!;
  g.open.add(k);
  if (!free) g.hints++;
  return { key: k, also: complete(g) };
}

export const starsFor = (hints: number) => (hints === 0 ? 3 : hints <= 2 ? 2 : 1);
export const gardenOf = (n: number) => Math.floor((n - 1) / PER_GARDEN) + 1;
export const scoreFor = (n: number, stars: number) => gardenOf(n) * 100 * stars;
export const LEVELS = GARDEN_LEVELS.length;
/** Levels open one after another; the first of every garden opens when eight of the garden before are done. */
export function isOpen(n: number, stars: Record<string, number>): boolean {
  if (n === 1 || stars[n]) return true;
  if ((n - 1) % PER_GARDEN) return !!stars[n - 1];
  let done = 0;
  for (let k = n - PER_GARDEN; k < n; k++) if (stars[k]) done++;
  return done >= 8;
}
export const nextOpen = (stars: Record<string, number>) => { for (let n = 1; n <= LEVELS; n++) if (!stars[n] && isOpen(n, stars)) return n; return 1; };
