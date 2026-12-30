// Makes Word Garden's levels: a wheel of letters and a small crossword of words made from them.
//   npx tsx scripts/buildWordGarden.ts   (writes src/data/wordGarden.ts; read the words before shipping them)
// Only change the list by adding wheels at the end: level numbers are saved with the stars.
import { writeFileSync } from 'node:fs';
import { WORDS_3_4 } from '../src/data/words34';
import { ANSWERS_5 } from '../src/data/words5Answers';
import { GARDEN_WORDS } from '../src/data/gardenWords';
import { createRng } from '../src/games/engine/rng';

const WHEELS = [
  // 🌻 Meadow: five letters
  'heart', 'plate', 'peach', 'stone', 'tiger', 'bread', 'water', 'lemon', 'smile', 'train', 'pearl', 'store',
  // 🍓 Berry patch: five and six letters
  'ocean', 'skate', 'earth', 'garden', 'flower', 'planet', 'castle', 'winter', 'orange', 'basket', 'forest', 'pirate',
  // 🌴 Jungle: six letters
  'stream', 'listen', 'dragon', 'candle', 'poster', 'island', 'friend', 'travel', 'teapot', 'magnet', 'parrot', 'spider',
  // 🌙 Moon garden: six letters, more words
  'saturn', 'comets', 'planes', 'aliens', 'create', 'praise', 'paints', 'throne', 'spring', 'cradle', 'breath', 'stable',
];
/** How many words the crossword gets, level by level. */
const want = (n: number) => (n <= 3 ? 4 : n <= 8 ? 5 : n <= 12 ? 6 : n <= 18 ? 6 : n <= 24 ? 7 : n <= 36 ? 8 : 9);
/** Words that are fine in Word Chain but too odd, dull or grown-up for a puzzle answer. */
const SKIP = new Set(['eve', 'ewe', 'era', 'hob', 'cob', 'cog', 'elm', 'dye', 'ale', 'rot', 'die', 'dead', 'sin', 'gin', 'rum', 'hate', 'liar', 'lie', 'lied', 'rat', 'rats', 'tar', 'mean', 'sore', 'ode', 'nit', 'nits', 'pest', 'oat', 'ore', 'lair', 'dent', 'lest', 'dire', 'dale', 'teal', 'lard', 'earl', 'ream', 'roe', 'mare', 'seam', 'peat', 'nape', 'sear', 'aloe', 'tier', 'lobe', 'cane', 'gale', 'pert', 'toil', 'soil', 'lane', 'pare', 'reap', 'rend', 'gore', 'alas', 'hue', 'heath', 'rite', 'trait', 'cast', 'lisp', 'slid', 'lid', 'raid', 'thorn', 'liver', 'alter', 'steal', 'rob', 'sew', 'hearth', 'gras', 'garb', 'wart', 'war', 'writ', 'wit', 'eon', 'ado', 'caste', 'cleat', 'bleat', 'brat', 'breast', 'sane', 'insane', 'pries', 'pros', 'ken', 'mad', 'fat', 'slim', 'wine', 'hell', 'nap', 'rein', 'ware', 'arc', 'male', 'pope', 'pore', 'spit', 'smoke', 'thee', 'erase', 'smear', 'dean', 'riot', 'splat', 'stale', 'snare', 'prose', 'visa', 'visor', 'ears', 'pant', 'tart', 'wed', 'pro', 'role', 'loan', 'boar', 'linear', 'ram', 'rap', 'ape', 'apes', 'fowl', 'foe', 'moan', 'moor', 'groan', 'crest', 'scar', 'lance', 'caned', 'idle', 'rod', 'tore', 'tor', 'toss', 'trial', 'bare', 'lore', 'tapir', 'inlet', 'dine', 'trek', 'rote', 'valet', 'omen', 'spied', 'laced', 'solar', 'sari', 'plat', 'pert', 'cedar', 'satin', 'stein', 'poser', 'rust', 'rut', 'ruts', 'stun', 'runt', 'nets', 'rusts', 'slap', 'alms', 'silt', 'lit', 'nil', 'lens', 'dinar', 'dial', 'tern', 'hater', 'aster', 'crate', 'crates', 'sake']);
const DICT = [...new Set([...WORDS_3_4, ...ANSWERS_5, ...GARDEN_WORDS, ...WHEELS])].filter(w => !SKIP.has(w));
const count = (w: string) => { const m: Record<string, number> = {}; for (const c of w) m[c] = (m[c] ?? 0) + 1; return m; };
const fits = (w: string, wheel: string) => { const have = count(wheel); return Object.entries(count(w)).every(([c, n]) => (have[c] ?? 0) >= n); };

interface Put { word: string; x: number; y: number; down: boolean }
const MAX_W = 9, MAX_H = 9;

function layout(words: string[], n: number, rng: () => number): Put[] | null {
  const grid = new Map<string, string>(), at = (x: number, y: number) => grid.get(`${x},${y}`), put: Put[] = [], way = new Set<string>();
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  const lay = (p: Put) => { [...p.word].forEach((c, i) => { const x = p.x + (p.down ? 0 : i), y = p.y + (p.down ? i : 0); grid.set(`${x},${y}`, c); way.add(`${x},${y},${p.down}`); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); put.push(p); };
  const ok = (p: Put) => {
    let cross = 0; const dx = p.down ? 0 : 1, dy = p.down ? 1 : 0, L = p.word.length;
    if (at(p.x - dx, p.y - dy) || at(p.x + dx * L, p.y + dy * L)) return 0;
    const ex = p.x + dx * (L - 1), ey = p.y + dy * (L - 1);
    if (Math.max(x1, ex) - Math.min(x0, p.x) >= MAX_W || Math.max(y1, ey) - Math.min(y0, p.y) >= MAX_H) return 0;
    for (let i = 0; i < L; i++) { const x = p.x + dx * i, y = p.y + dy * i, c = at(x, y); if (c) { if (c !== p.word[i] || way.has(`${x},${y},${p.down}`)) return 0; cross++; } else if (at(x + dy, y + dx) || at(x - dy, y - dx)) return 0; }
    return cross;
  };
  lay({ word: words[0], x: 0, y: 0, down: false });
  for (const word of words.slice(1)) {
    if (put.length >= n) break;
    const options: { p: Put; s: number }[] = [];
    for (const [key, c] of grid) { const [gx, gy] = key.split(',').map(Number); for (let i = 0; i < word.length; i++) if (word[i] === c) for (const down of [true, false]) { const p = { word, x: gx - (down ? 0 : i), y: gy - (down ? i : 0), down }, k = ok(p); if (k) options.push({ p, s: k * 3 + rng() * 2 - (Math.abs(p.x) + Math.abs(p.y)) * 0.15 }); } }
    options.sort((a, b) => b.s - a.s);
    if (options.length) lay(options[0].p);
  }
  return put.length >= n ? put.map(p => ({ ...p, x: p.x - x0, y: p.y - y0 })) : null;
}

const out: string[] = [];
WHEELS.forEach((wheel, i) => {
  const n = want(i + 1), all = DICT.filter(w => w !== wheel && fits(w, wheel)), rng = createRng(1000 + i);
  let best: Put[] | null = null, bestScore = -Infinity;
  for (let t = 0; t < 1500; t++) {
    const mix = [...all].sort(() => rng() - 0.5).sort((a, b) => b.length - a.length + (rng() - 0.5) * 2.4), p = layout([wheel, ...mix], n, rng);
    if (!p) continue;
    const w = Math.max(...p.map(q => q.x + (q.down ? 1 : q.word.length))), h = Math.max(...p.map(q => q.y + (q.down ? q.word.length : 1)));
    const score = -Math.max(w, h) * 2 - w * h * 0.12 + p.reduce((s, q) => s + q.word.length, 0) * 0.5 - p.filter(q => q.word.length === 3).length * 0.8;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  if (!best) throw new Error(`${wheel}: only ${all.length} words: ${all.join(' ')}`);
  best.sort((a, b) => a.word.length - b.word.length || a.word.localeCompare(b.word));
  out.push(`  { wheel: '${wheel}', words: [${best.map(p => `['${p.word}', ${p.x}, ${p.y}, ${p.down ? 1 : 0}]`).join(', ')}] },`);
  console.log(String(i + 1).padStart(2), wheel.padEnd(7), best.map(p => p.word).join(' '), ' | also', all.filter(w => !best!.some(p => p.word === w)).length);
});
writeFileSync('src/data/wordGarden.ts', `// Word Garden's 48 levels, made by scripts/buildWordGarden.ts and read through by hand.
// A word is [word, column, row, 1 = down]. Level numbers are saved with the stars: only add levels at the end.
export interface GardenLevel { wheel: string; words: readonly (readonly [string, number, number, 0 | 1])[] }

export const GARDEN_LEVELS: GardenLevel[] = [
${out.join('\n')}
];
`);
