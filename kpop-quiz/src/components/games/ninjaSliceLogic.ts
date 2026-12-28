// Ninja Slice rules — pure (no React, no canvas). Pictures: slice/sliceScene.ts.
//
// The world is measured in units, not pixels: viewFor() gives every screen at least 760 units on its
// short side, so a fruit is the same size on the glass whatever the shape of the screen, and gravity
// is tied to the height so everything stays in the air equally long on a phone and an iPad.
import { createRng } from '../../games/engine/rng';
import type { Rng } from '../../games/engine/rng';

export const TICK_HZ = 60;
export const GAME_SECONDS = 45;
export const HEARTS = 3;
export const CLOCK_SECONDS = 3;
export const STORM_TICKS = 4 * TICK_HZ;
/** Ticks the combo survives without a new slice. */
export const COMBO_TICKS = 80;
/** Slices this close together count as one swipe ("3 in one!"). */
const ONE_SWIPE_TICKS = 10;
/** After an ink bomb nothing else can cost a heart for this long, so one swipe costs one heart. */
const SAFE_TICKS = 45;
const SHORT_SIDE = 760;
/** Gravity per tick, as a part of the height: up and down again takes about two seconds. */
const GRAVITY = 0.000428;

export type FruitId = 'watermelon' | 'strawberry' | 'apple' | 'orange' | 'pineapple' | 'coconut' | 'kiwi';
export interface Fruit { id: FruitId; pts: number; prob: number; r: number }

/** Fruit odds add up to exactly 1. Golden ones (20+ points) are rare. */
export const FRUITS: Fruit[] = [
  { id: 'watermelon', pts: 10, prob: 0.24, r: 74 },
  { id: 'strawberry', pts: 15, prob: 0.20, r: 50 },
  { id: 'apple', pts: 8, prob: 0.22, r: 58 },
  { id: 'orange', pts: 6, prob: 0.16, r: 56 },
  { id: 'pineapple', pts: 30, prob: 0.06, r: 70 },
  { id: 'coconut', pts: 20, prob: 0.08, r: 60 },
  { id: 'kiwi', pts: 7, prob: 0.04, r: 50 },
];

/** Pick a fruit (its place in FRUITS) from a 0–1 roll. */
export function pickFruit(roll: number): number {
  let cum = 0;
  for (let i = 0; i < FRUITS.length; i++) { cum += FRUITS[i].prob; if (roll < cum) return i; }
  return 0;
}

export const MAX_MULT = 10;
/** Combo multiplier: ×2 from the 4th fruit in a row, ×3 from the 8th… up to ×10. */
export const comboMult = (combo: number) => Math.min(MAX_MULT, 1 + Math.floor(combo / 4));

/**
 * Did the blade move from a to b pass through the circle? Checking the whole segment (not just
 * the finger's latest point) means a fast swipe can't jump over a fruit between two frames.
 */
export function bladeHits(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, r: number): boolean {
  return bladeAt(ax, ay, bx, by, cx, cy, r) !== null;
}

/** Where along the blade (0–1) the closest point to the circle's middle is, or null for a miss. */
function bladeAt(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, r: number): number | null {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const u = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / len2));
  const px = ax + u * dx - cx, py = ay + u * dy - cy;
  return px * px + py * py < r * r ? u : null;
}

export interface View { w: number; h: number; /** CSS pixels in one unit */ scale: number }
export function viewFor(cssW: number, cssH: number): View {
  const scale = Math.max(0.05, Math.min(cssW, cssH) / SHORT_SIDE);
  return { w: cssW / scale, h: cssH / scale, scale };
}

export type Kind = 'fruit' | 'bomb' | 'clock' | 'storm';
export interface Item {
  id: number; kind: Kind; /** place in FRUITS (fruit only) */ fruit: number;
  x: number; y: number; vx: number; vy: number; r: number;
  angle: number; spin: number;
}
interface Launch { at: number; kind: Kind; fruit: number; from: number; to: number; up: number }

export type SliceEvent =
  | { type: 'launch'; kind: Kind }
  | { type: 'slice'; item: Item; cut: number; points: number; mult: number; combo: number }
  | { type: 'bomb'; item: Item }
  | { type: 'clock'; item: Item }
  | { type: 'storm'; item: Item }
  | { type: 'poof'; item: Item }
  | { type: 'many'; n: number; bonus: number; x: number; y: number }
  | { type: 'comboEnd'; combo: number }
  | { type: 'second'; left: number }
  | { type: 'over'; why: 'time' | 'hearts' };

export interface SliceWorld {
  rng: Rng; view: { w: number; h: number };
  tick: number; left: number; items: Item[]; queue: Launch[]; nextWave: number; waves: number;
  score: number; combo: number; comboLeft: number; bestCombo: number; sliced: number; bestMany: number;
  hearts: number; safe: number; storm: number; over: boolean;
  clockAt: number[]; stormAt: number; guided: boolean;
  run: { n: number; last: number; x: number; y: number };
  events: SliceEvent[]; nextId: number;
}

/** The first round ever starts with three calm waves and a line of help for each. */
export const GUIDE = [
  { wave: 1, text: 'Swipe across the fruit!' },
  { wave: 2, text: 'Slice them all in one swipe!' },
  { wave: 3, text: "Don't touch the ink bomb!" },
];

export function createSlice(seed: number, view: { w: number; h: number }, firstEver = false): SliceWorld {
  const rng = createRng(seed);
  const s = (from: number, to: number) => Math.round((from + rng() * (to - from)) * TICK_HZ);
  return {
    rng, view: { w: view.w, h: view.h },
    tick: 0, left: GAME_SECONDS * TICK_HZ, items: [], queue: [], nextWave: 30, waves: 0,
    score: 0, combo: 0, comboLeft: 0, bestCombo: 0, sliced: 0, bestMany: 0,
    hearts: HEARTS, safe: 0, storm: 0, over: false,
    clockAt: [s(11, 15), s(30, 34)], stormAt: s(19, 25), guided: firstEver,
    run: { n: 0, last: -99, x: 0, y: 0 }, events: [], nextId: 1,
  };
}

export const takeEvents = (w: SliceWorld): SliceEvent[] => { const e = w.events; w.events = []; return e; };
export const secondsLeft = (w: SliceWorld) => Math.ceil(w.left / TICK_HZ);
export const gravityOf = (w: { view: { h: number } }) => w.view.h * GRAVITY;

/** The screen was turned: everything keeps its place on it. */
export function setView(w: SliceWorld, view: { w: number; h: number }) {
  const kx = view.w / w.view.w, ky = view.h / w.view.h;
  for (const i of w.items) { i.x *= kx; i.vx *= kx; i.y *= ky; i.vy *= ky; }
  w.view = { w: view.w, h: view.h };
}

const pick = <T,>(rng: Rng, list: readonly T[]) => list[Math.floor(rng() * list.length)];
const between = (rng: Rng, a: number, b: number) => a + rng() * (b - a);

/**
 * Plans the next throw. Places are parts of the width (0–1), `up` a part of the height.
 * `row` and `arch` put the fruit in one line, so a single swipe can take them all, and never have a
 * bomb among them.
 */
function planWave(w: SliceWorld) {
  const { rng } = w;
  w.waves++;
  const t = Math.min(1, w.tick / (GAME_SECONDS * TICK_HZ));
  const add = (delay: number, kind: Kind, from: number, to: number, up: number) =>
    w.queue.push({ at: w.tick + delay, kind, fruit: kind === 'fruit' ? pickFruit(rng()) : -1, from, to, up });
  let last = 0;

  if (w.guided && w.waves <= 3) {
    if (w.waves === 1) add(0, 'fruit', 0.5, 0.5, 0.62);
    else if (w.waves === 2) for (const x of [0.28, 0.5, 0.72]) add(0, 'fruit', x, x, 0.6);
    else { add(0, 'bomb', 0.72, 0.72, 0.6); add(0, 'fruit', 0.28, 0.28, 0.62); }
    if (w.waves === 1) w.queue[w.queue.length - 1].fruit = 0;
    w.nextWave = w.tick + 135;
    return;
  }

  if (w.storm > 0) {
    // Fruit storm: a fountain from both sides, no bombs.
    for (let i = 0; i < 6; i++) {
      const left = i % 2 === 0;
      add(i * 8, 'fruit', left ? 0.06 : 0.94, left ? between(rng, 0.45, 0.8) : between(rng, 0.2, 0.55), between(rng, 0.5, 0.82));
    }
    w.nextWave = w.tick + 46;
    return;
  }

  const n = Math.min(5, 1 + Math.floor(between(rng, 0.4, 2 + t * 2.6)));
  const shape = n === 1 ? 'toss' : pick(rng, w.waves < 3 ? ['toss', 'row'] as const : ['toss', 'toss', 'row', 'arch', 'cross', 'fan'] as const);
  if (shape === 'row' || shape === 'arch') {
    const m = Math.max(3, n), up = between(rng, 0.5, 0.72);
    for (let i = 0; i < m; i++) {
      const x = 0.16 + (0.68 * i) / (m - 1);
      add(0, 'fruit', x, x, shape === 'arch' ? up + 0.1 * Math.sin((Math.PI * i) / (m - 1)) : up);
    }
  } else if (shape === 'cross') {
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0;
      last = i * 9;
      add(last, 'fruit', left ? 0.08 : 0.92, left ? 0.82 : 0.18, between(rng, 0.52, 0.76));
    }
  } else if (shape === 'fan') {
    for (let i = 0; i < n; i++) add(0, 'fruit', 0.5 + (i - (n - 1) / 2) * 0.05, 0.5 + (i - (n - 1) / 2) * 0.24, between(rng, 0.55, 0.8));
  } else {
    for (let i = 0; i < n; i++) {
      last = i * Math.round(between(rng, 7, 15));
      const x = between(rng, 0.14, 0.86);
      add(last, 'fruit', x, Math.max(0.1, Math.min(0.9, x + between(rng, -0.25, 0.25))), between(rng, 0.5, 0.84));
    }
  }

  // Ink bombs: none in the first two waves, then more often. In a row they rise well below the line.
  if (w.waves > 2 && rng() < 0.24 + t * 0.3) {
    const x = between(rng, 0.14, 0.86);
    if (shape === 'row' || shape === 'arch') add(6, 'bomb', x, x, 0.3);
    else { add(Math.round(between(rng, 0, last + 10)), 'bomb', x, 1 - x, between(rng, 0.45, 0.75)); if (t > 0.6 && rng() < 0.25) add(last + 14, 'bomb', 1 - x, x, between(rng, 0.45, 0.7)); }
  }
  if (w.clockAt.length && w.tick >= w.clockAt[0]) { w.clockAt.shift(); add(last + 12, 'clock', 0.25, 0.75, 0.74); }
  if (w.stormAt && w.tick >= w.stormAt) { w.stormAt = 0; add(last + 12, 'storm', 0.7, 0.35, 0.78); }
  w.nextWave = w.tick + last + Math.round(66 - 26 * t);
}

const RADIUS: Record<Exclude<Kind, 'fruit'>, number> = { bomb: 58, clock: 56, storm: 60 };

function launch(w: SliceWorld, l: Launch) {
  const { w: vw, h: vh } = w.view;
  const g = gravityOf(w);
  const r = l.kind === 'fruit' ? FRUITS[l.fruit].r : RADIUS[l.kind];
  const vy = -Math.sqrt(2 * g * (vh * l.up + r));
  const air = (-2 * vy) / g;
  w.items.push({
    id: w.nextId++, kind: l.kind, fruit: l.fruit, r,
    x: l.from * vw, y: vh + r, vx: ((l.to - l.from) * vw) / air, vy,
    angle: between(w.rng, -0.5, 0.5), spin: between(w.rng, -0.045, 0.045),
  });
  w.events.push({ type: 'launch', kind: l.kind });
}

function finishRun(w: SliceWorld) {
  const { n, x, y } = w.run;
  w.run.n = 0;
  w.bestMany = Math.max(w.bestMany, n);
  if (n < 3) return;
  const bonus = n * 5;
  w.score += bonus;
  w.events.push({ type: 'many', n, bonus, x, y });
}

/** One tick (1/60 s). */
export function stepSlice(w: SliceWorld) {
  if (w.over) return;
  w.tick++;
  if (w.safe > 0) w.safe--;
  if (w.storm > 0 && --w.storm === 0) w.nextWave = Math.max(w.nextWave, w.tick + 30);
  if (w.comboLeft > 0 && --w.comboLeft === 0) {
    if (w.combo >= 4) w.events.push({ type: 'comboEnd', combo: w.combo });
    w.combo = 0;
  }
  if (w.run.n && w.tick - w.run.last > ONE_SWIPE_TICKS) finishRun(w);

  if (w.tick >= w.nextWave && w.queue.length === 0) planWave(w);
  if (w.queue.length) {
    const due = w.queue.filter(l => l.at <= w.tick);
    if (due.length) { w.queue = w.queue.filter(l => l.at > w.tick); for (const l of due) launch(w, l); }
  }

  const g = gravityOf(w);
  for (const i of w.items) { i.vy += g; i.x += i.vx; i.y += i.vy; i.angle += i.spin; }
  w.items = w.items.filter(i => i.y < w.view.h + i.r * 1.6 || i.vy < 0);

  w.left--;
  if (w.left > 0 && w.left % TICK_HZ === 0 && w.left <= 5 * TICK_HZ) w.events.push({ type: 'second', left: w.left / TICK_HZ });
  if (w.left <= 0) { finishRun(w); w.over = true; w.events.push({ type: 'over', why: 'time' }); }
}

/** The finger moved from a to b (world units). A tap is a move of no length. */
export function swipe(w: SliceWorld, ax: number, ay: number, bx: number, by: number) {
  if (w.over) return;
  const hits: { item: Item; u: number }[] = [];
  for (const item of w.items) {
    // Kind to fingers: fruit is a little bigger than it looks, a bomb a good deal smaller.
    const u = bladeAt(ax, ay, bx, by, item.x, item.y, item.r * (item.kind === 'bomb' ? 0.72 : 1.08));
    if (u !== null) hits.push({ item, u });
  }
  if (!hits.length) return;
  hits.sort((p, q) => p.u - q.u);
  const cut = Math.atan2(by - ay, bx - ax);
  for (const { item } of hits) {
    if (item.kind === 'bomb') {
      if (w.safe > 0 || w.storm > 0) continue;
      drop(w, item);
      w.hearts--;
      w.safe = SAFE_TICKS;
      w.combo = 0; w.comboLeft = 0; w.run.n = 0;
      w.events.push({ type: 'bomb', item });
      if (w.hearts <= 0) { w.over = true; w.events.push({ type: 'over', why: 'hearts' }); return; }
      continue;
    }
    drop(w, item);
    if (item.kind === 'clock') { w.left += CLOCK_SECONDS * TICK_HZ; w.events.push({ type: 'clock', item }); continue; }
    if (item.kind === 'storm') {
      w.storm = STORM_TICKS;
      w.queue = [];
      w.nextWave = w.tick + 20;
      for (const b of w.items.filter(i => i.kind === 'bomb')) { drop(w, b); w.events.push({ type: 'poof', item: b }); }
      w.events.push({ type: 'storm', item });
      continue;
    }
    w.combo++;
    w.sliced++;
    w.bestCombo = Math.max(w.bestCombo, w.combo);
    w.comboLeft = COMBO_TICKS;
    const mult = comboMult(w.combo), points = FRUITS[item.fruit].pts * mult;
    w.score += points;
    w.run = { n: w.run.n + 1, last: w.tick, x: item.x, y: item.y };
    w.events.push({ type: 'slice', item, cut, points, mult, combo: w.combo });
  }
}
const drop = (w: SliceWorld, item: Item) => { w.items = w.items.filter(i => i !== item); };
