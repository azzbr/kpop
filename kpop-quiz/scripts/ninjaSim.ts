// A pretend player for Ninja Slice, to check that scores mean about what they did before Dec 2026.
//   npx tsx scripts/ninjaSim.ts
// `reach` = how much of the time the player notices a fruit, `pause` = ticks between two swipes,
// `slip` = chance of swiping although a bomb is in the way.
import { createSlice, stepSlice, swipe, viewFor, bladeHits } from '../src/components/games/ninjaSliceLogic';

const PLAYERS = {
  'first tries': { reach: 0.45, pause: 46, slip: 0.35 },
  casual: { reach: 0.65, pause: 32, slip: 0.18 },
  good: { reach: 0.85, pause: 22, slip: 0.07 },
  expert: { reach: 0.97, pause: 15, slip: 0.01 },
};
type Player = (typeof PLAYERS)[keyof typeof PLAYERS];

function play(seed: number, p: Player) {
  const w = createSlice(seed, viewFor(834, 1048));
  let wait = 30;
  while (!w.over) {
    stepSlice(w); w.events = [];
    if (--wait > 0) continue;
    const seen = w.items.filter(i => i.kind !== 'bomb' && i.y < w.view.h * 0.8 && Math.random() < p.reach);
    if (!seen.length) { wait = 4; continue; }
    // Swipe from the lowest-risk fruit through its nearest neighbour.
    const a = seen[Math.floor(Math.random() * seen.length)];
    const b = seen.filter(i => i !== a).sort((m, n) => Math.hypot(m.x - a.x, m.y - a.y) - Math.hypot(n.x - a.x, n.y - a.y))[0] ?? { x: a.x + 120, y: a.y - 60 };
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, out = 90;
    const ax = a.x - (dx / len) * out, ay = a.y - (dy / len) * out, bx = b.x + (dx / len) * out, by = b.y + (dy / len) * out;
    const risky = w.items.some(i => i.kind === 'bomb' && bladeHits(ax, ay, bx, by, i.x, i.y, i.r));
    if (risky && Math.random() > p.slip) { wait = 6; continue; }
    swipe(w, ax, ay, bx, by);
    wait = p.pause;
  }
  return { score: w.score, hearts: w.hearts, sliced: w.sliced, combo: w.bestCombo, many: w.bestMany, secs: w.tick / 60 };
}

/** The game before Dec 2026: random throws in an 800×460 window. */
function playOld(p: Player) {
  const OLD = [[10, 0.24], [15, 0.2], [8, 0.22], [6, 0.16], [30, 0.06], [20, 0.08], [7, 0.04]];
  let items: { x: number; y: number; vx: number; vy: number; pts: number; bomb: boolean }[] = [];
  let score = 0, combo = 0, left = 0, lives = 3, spawn = 40, wait = 30;
  for (let t = 0; t < 45 * 60 && lives > 0; t++) {
    const secs = 45 - Math.floor(t / 60);
    if (left > 0 && --left === 0) combo = 0;
    if (--spawn <= 0) {
      for (let k = 0; k < (secs < 20 ? 2 : 1); k++) {
        let r = Math.random(), pts = 10;
        for (const [v, pr] of OLD) { if (r < pr) { pts = v; break; } r -= pr; }
        items.push({ x: 80 + Math.random() * 640, y: 490, vx: Math.random() * 5 - 2.5, vy: -10 - Math.random() * 4, pts, bomb: Math.random() < 0.16 });
      }
      spawn = Math.max(18, 48 - Math.floor((45 - secs) * 0.6));
    }
    for (const i of items) { i.vy += 0.32; i.x += i.vx; i.y += i.vy; }
    items = items.filter(i => i.y < 520);
    if (--wait > 0) continue;
    const seen = items.filter(i => !i.bomb && i.y < 460 && Math.random() < p.reach);
    if (!seen.length) { wait = 4; continue; }
    const a = seen[Math.floor(Math.random() * seen.length)];
    const b = seen.find(i => i !== a) ?? { x: a.x + 60, y: a.y - 30 };
    const hit = items.filter(i => bladeHits(a.x, a.y, b.x, b.y, i.x, i.y, i.bomb ? 34 : 30));
    if (hit.some(i => i.bomb) && Math.random() > p.slip) { wait = 6; continue; }
    for (const i of hit) { if (i.bomb) { lives--; combo = 0; } else { combo++; left = 80; score += i.pts * (1 + Math.floor(combo / 4)); } }
    items = items.filter(i => !hit.includes(i));
    wait = p.pause;
  }
  return { score, out: lives <= 0 };
}

const mid = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const low = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 5)];
const high = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length * 0.8)];
for (const [name, p] of Object.entries(PLAYERS)) {
  const runs = Array.from({ length: 300 }, (_, i) => play(i + 1, p));
  const before = Array.from({ length: 300 }, () => playOld(p)), old = before.map(o => o.score);
  const s = runs.map(r => r.score);
  console.log(name.padEnd(12), `new ${low(s)} / ${mid(s)} / ${high(s)}`.padEnd(26), `old ${low(old)} / ${mid(old)} / ${high(old)}`.padEnd(26),
    `sliced ${mid(runs.map(r => r.sliced))} · combo ${mid(runs.map(r => r.combo))} · in one ${mid(runs.map(r => r.many))} · out early ${Math.round(runs.filter(r => r.hearts <= 0).length / 3)}% (old ${Math.round(before.filter(o => o.out).length / 3)}%) · ${mid(runs.map(r => r.secs)).toFixed(0)} s`);
}
