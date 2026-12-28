// Pure rules for Rush Runner's 3D city (no React, no Three.js) — see rushLogic.test.ts.
// Three lanes; the runner's place along the street is `dist` in metres and everything else sits at
// an absolute distance `at`. One update = one 60 Hz tick.
import { createRng } from '../../games/engine/rng';

export const TICK_HZ = 60;
export const HEARTS = 3;
/** How far ahead the street is laid out, and how far behind things are forgotten (metres). */
export const AHEAD = 130;
const BEHIND = 12;

export const SPEED_START = 11;
export const SPEED_MAX = 23;
/** Seconds from the start speed to the top speed. */
const SPEED_RAMP_S = 130;

const GRAVITY = 26;      // m/s²
const JUMP_V = 9.4;      // m/s → about 0.72 s in the air, 1.7 m high
const FAST_FALL = 24;
export const ROLL_TICKS = 38;
const LANE_PER_TICK = 0.115;
/** A swipe up this many ticks before landing still jumps. */
const JUMP_BUFFER = 9;
export const SAFE_TICKS = 100;
const NEAR_TICKS = 20;
export const NEAR_POINTS = 20;
export const COIN_POINTS = 10;

export type Lane = -1 | 0 | 1;
export const LANES: Lane[] = [-1, 0, 1];
export type Power = 'magnet' | 'double' | 'shield' | 'heart';
export const POWER_TICKS: Record<'magnet' | 'double', number> = { magnet: 8 * TICK_HZ, double: 10 * TICK_HZ };

/** car = go round it · low = jump (or go round) · high = roll (or go round). */
export type BlockKind = 'car' | 'low' | 'high';
export interface Block { id: number; kind: BlockKind; lane: Lane; at: number; /** Which car model. */ look: number; done?: boolean; bonked?: boolean }
export interface Coin { id: number; lane: Lane; at: number; y: number; taken?: boolean }
export interface Pickup { id: number; kind: Power; lane: Lane; at: number; taken?: boolean }

/** Half-lengths along the street. */
export const HALF: Record<BlockKind, number> = { car: 2.1, low: 0.3, high: 0.3 };
/** Feet must be above this to clear a low barrier. */
export const LOW_CLEAR = 0.7;

export type RushEvent =
  | { type: 'coin'; id: number; lane: Lane; y: number; at: number }
  | { type: 'power'; kind: Power }
  | { type: 'hit'; kind: BlockKind; shielded: boolean }
  | { type: 'near' } | { type: 'jump' } | { type: 'land' } | { type: 'roll' } | { type: 'lane'; dir: -1 | 1 }
  | { type: 'over' };

export interface RushWorld {
  tick: number;
  dist: number;
  speed: number;
  lane: Lane;
  /** Where the runner is between the lanes, −1…1. */
  x: number;
  y: number;
  vy: number;
  roll: number;
  jumpWish: number;
  /** Tick of the last lane change and the lane it left — for "Close one!". */
  leftLane: Lane | null;
  leftAt: number;
  hearts: number;
  safe: number;
  magnet: number;
  double: number;
  shield: boolean;
  coins: number;
  bonus: number;
  nearMisses: number;
  over: boolean;
  blocks: Block[];
  street: Coin[];
  pickups: Pickup[];
  /** Laid out up to here. */
  builtTo: number;
  nextPickup: number;
  nextId: number;
  guided: boolean;
  events: RushEvent[];
  rng: () => number;
}

export const scoreOf = (w: Pick<RushWorld, 'dist' | 'bonus'>) => Math.floor(w.dist) + w.bonus;

export function createRush(seed: number, guided = false): RushWorld {
  const w: RushWorld = {
    tick: 0, dist: 0, speed: SPEED_START, lane: 0, x: 0, y: 0, vy: 0, roll: 0, jumpWish: 0,
    leftLane: null, leftAt: -999, hearts: HEARTS, safe: 0, magnet: 0, double: 0, shield: false,
    coins: 0, bonus: 0, nearMisses: 0, over: false, blocks: [], street: [], pickups: [],
    builtTo: 34, nextPickup: 150, nextId: 1, guided, events: [], rng: createRng(seed),
  };
  if (guided) layGuide(w);
  layStreet(w);
  return w;
}

/** The first round ever starts with one of each: go round a car, jump, roll. Far apart, nothing else about. */
function layGuide(w: RushWorld) {
  const put = (kind: BlockKind, lane: Lane, at: number) => w.blocks.push({ id: w.nextId++, kind, lane, at, look: 0 });
  put('car', 0, 40);
  coinLine(w, 1, 34, 5);
  for (const l of LANES) put('low', l, 72);
  coinArc(w, 1, 72);
  for (const l of LANES) put('high', l, 104);
  w.builtTo = 128;
}
export const GUIDE = [
  { from: 0, to: 40, text: 'Swipe ← or → to change lane' },
  { from: 44, to: 72, text: 'Swipe ↑ to jump' },
  { from: 76, to: 104, text: 'Swipe ↓ to roll' },
];

function coinLine(w: RushWorld, lane: Lane, from: number, n: number) {
  for (let i = 0; i < n; i++) w.street.push({ id: w.nextId++, lane, at: from + i * 1.7, y: 0.9 });
}
function coinArc(w: RushWorld, lane: Lane, over: number) {
  for (let i = -2; i <= 2; i++) w.street.push({ id: w.nextId++, lane, at: over + i * 1.8, y: 2.3 - Math.abs(i) * 0.42 });
}

/** Seconds between rows: gentle at first, never tighter than a fair reaction time. */
export function rowGapSeconds(dist: number) {
  return Math.max(0.92, 1.5 - dist / 3200);
}
export function speedAt(seconds: number) {
  return SPEED_START + (SPEED_MAX - SPEED_START) * Math.min(1, seconds / SPEED_RAMP_S);
}

/** Lays rows of blocks and coins up to AHEAD. A row always leaves a way through (rowIsFair). */
function layStreet(w: RushWorld) {
  const r = w.rng;
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  while (w.builtTo < w.dist + AHEAD) {
    const at = w.builtTo;
    const hard = Math.min(1, at / 1800);
    const roll = r();
    const free = pick(LANES);
    const row: Block[] = [];
    const add = (kind: BlockKind, lane: Lane) => row.push({ id: w.nextId++, kind, lane, at, look: Math.floor(r() * 4) });
    if (roll < 0.34 - hard * 0.16) {
      // One thing in the way.
      add(pick(['car', 'low', 'high'] as const), free);
    } else if (roll < 0.72) {
      // Two cars (or a car and a barrier): one clear lane.
      for (const l of LANES) if (l !== free) add(r() < 0.65 ? 'car' : pick(['low', 'high'] as const), l);
    } else if (roll < 0.88) {
      // The whole street: jump it or roll under it.
      const kind = r() < 0.5 ? 'low' : 'high';
      for (const l of LANES) add(kind, l);
    } else {
      // Cars both sides and a barrier in the gap.
      for (const l of LANES) add(l === free ? pick(['low', 'high'] as const) : 'car', l);
    }
    w.blocks.push(...row);
    const gap = rowGapSeconds(at) * speedAt(at / 16);
    // Coins lead towards the way through.
    const open = LANES.filter(l => !row.some(b => b.lane === l));
    const low = row.find(b => b.kind === 'low');
    if (r() < 0.75) {
      if (low && (open.length === 0 || r() < 0.5)) coinArc(w, low.lane, at);
      else coinLine(w, open.length ? pick(open) : free, at + HALF.car + 2.5, Math.max(3, Math.min(6, Math.floor((gap - 9) / 1.7))));
    }
    if (at >= w.nextPickup) {
      const kinds: Power[] = w.hearts < HEARTS ? ['magnet', 'double', 'shield', 'heart', 'heart'] : ['magnet', 'double', 'shield'];
      w.pickups.push({ id: w.nextId++, kind: pick(kinds), lane: pick(LANES), at: at + gap / 2 });
      w.nextPickup = at + 150 + r() * 90;
    }
    w.builtTo += gap;
  }
}

/** Every row must have a lane you can stand, jump or roll through. */
export const rowIsFair = (row: Block[]) => LANES.some(l => !row.some(b => b.lane === l && b.kind === 'car'));

export type Move = 'left' | 'right' | 'up' | 'down';
export function press(w: RushWorld, m: Move) {
  if (w.over) return;
  if (m === 'left' || m === 'right') {
    const dir = m === 'left' ? -1 : 1;
    const to = Math.max(-1, Math.min(1, w.lane + dir)) as Lane;
    if (to === w.lane) return;
    w.leftLane = w.lane; w.leftAt = w.tick; w.lane = to;
    w.events.push({ type: 'lane', dir });
  } else if (m === 'up') {
    w.jumpWish = JUMP_BUFFER;
  } else {
    // In the air: come down fast and roll on landing.
    if (w.y > 0) w.vy = Math.min(w.vy, -FAST_FALL * 0.6);
    w.roll = ROLL_TICKS + (w.y > 0 ? 8 : 0);
    w.jumpWish = 0;
    w.events.push({ type: 'roll' });
  }
}

export function stepRush(w: RushWorld) {
  if (w.over) return;
  const dt = 1 / TICK_HZ;
  w.tick++;
  // A bonk slows her down for a moment; the speed then climbs back.
  const target = speedAt(w.tick * dt);
  w.speed += (target - w.speed) * (w.speed < target ? 0.018 : 1);
  w.dist += w.speed * dt;

  w.x += Math.max(-LANE_PER_TICK, Math.min(LANE_PER_TICK, w.lane - w.x));

  if (w.jumpWish > 0) {
    if (w.y === 0) { w.vy = JUMP_V; w.y = 0.0001; w.roll = 0; w.jumpWish = 0; w.events.push({ type: 'jump' }); }
    else w.jumpWish--;
  }
  if (w.y > 0) {
    w.vy -= GRAVITY * dt;
    w.y += w.vy * dt;
    if (w.y <= 0) { w.y = 0; w.vy = 0; w.events.push({ type: 'land' }); }
  }
  if (w.roll > 0) w.roll--;
  if (w.safe > 0) w.safe--;
  if (w.magnet > 0) w.magnet--;
  if (w.double > 0) w.double--;

  for (const c of w.street) {
    if (c.taken) continue;
    const dz = c.at - w.dist;
    if (dz > 7) continue;
    const near = Math.abs(dz) < 0.75 && Math.abs(w.x - c.lane) < 0.5 && Math.abs(w.y + 0.9 - c.y) < 1.25;
    const pulled = w.magnet > 0 && dz < 5 && dz > -1;
    if (!near && !pulled) continue;
    c.taken = true;
    w.coins++;
    w.bonus += COIN_POINTS * (w.double > 0 ? 2 : 1);
    w.events.push({ type: 'coin', id: c.id, lane: c.lane, y: c.y, at: c.at });
  }
  for (const p of w.pickups) {
    if (p.taken || Math.abs(p.at - w.dist) > 0.9 || Math.abs(w.x - p.lane) > 0.55) continue;
    p.taken = true;
    if (p.kind === 'magnet' || p.kind === 'double') w[p.kind] = POWER_TICKS[p.kind];
    else if (p.kind === 'shield') w.shield = true;
    else w.hearts = Math.min(HEARTS, w.hearts + 1);
    w.events.push({ type: 'power', kind: p.kind });
  }
  for (const b of w.blocks) {
    if (b.done) continue;
    const dz = b.at - w.dist;
    if (dz > HALF[b.kind] + 0.35) continue;
    if (dz < -HALF[b.kind] - 0.35) {
      b.done = true;
      // Got out of its lane at the last moment.
      if (!b.bonked && w.leftLane === b.lane && w.tick - w.leftAt < NEAR_TICKS + (HALF[b.kind] * 2 / w.speed) * TICK_HZ) {
        w.nearMisses++; w.bonus += NEAR_POINTS; w.leftLane = null;
        w.events.push({ type: 'near' });
      }
      continue;
    }
    if (b.bonked || w.safe > 0 || Math.abs(w.x - b.lane) > 0.6) continue;
    if (b.kind === 'low' && w.y > LOW_CLEAR) continue;
    if (b.kind === 'high' && w.roll > 0 && w.y < 0.5) continue;
    b.bonked = true;
    const shielded = w.shield;
    if (shielded) w.shield = false; else w.hearts--;
    w.safe = SAFE_TICKS;
    w.speed *= shielded ? 0.85 : 0.6;
    w.events.push({ type: 'hit', kind: b.kind, shielded });
    if (w.hearts <= 0) { w.over = true; w.events.push({ type: 'over' }); return; }
  }

  if (w.tick % 30 === 0) {
    const old = w.dist - BEHIND;
    w.blocks = w.blocks.filter(b => b.at > old);
    w.street = w.street.filter(c => !c.taken && c.at > old);
    w.pickups = w.pickups.filter(p => !p.taken && p.at > old);
    layStreet(w);
  }
}

/** Takes the events since the last call (sounds, sparkles). */
export function takeEvents(w: RushWorld): RushEvent[] {
  if (w.events.length === 0) return w.events;
  const e = w.events;
  w.events = [];
  return e;
}

/**
 * A pretend player for tests, tuning and `?debug`: looks one row ahead and takes an open lane, or
 * jumps / rolls. `care` 0–1 is how often it reacts to a row at all.
 */
export function pilot(w: RushWorld, care = 1, seen = new Map<number, boolean>()) {
  const rowAt = Math.min(...w.blocks.filter(b => b.at + HALF[b.kind] > w.dist).map(b => b.at));
  if (!Number.isFinite(rowAt)) return;
  if (!seen.has(rowAt)) seen.set(rowAt, w.rng() < care);
  if (!seen.get(rowAt)) return;
  const row = w.blocks.filter(b => b.at === rowAt);
  const dz = rowAt - w.dist;
  const blockIn = (l: Lane) => row.find(b => b.lane === l);
  if (dz > w.speed * 0.95) return;
  if (dz > HALF.car + 0.5 && w.lane === Math.round(w.x)) {
    const cost = (l: Lane) => { const b = blockIn(l); return (b ? (b.kind === 'car' ? 100 : 3) : 0) + Math.abs(l - w.lane); };
    const best = [...LANES].sort((a, b) => cost(a) - cost(b))[0];
    if (best !== w.lane) { press(w, best < w.lane ? 'left' : 'right'); return; }
  }
  const mine = blockIn(w.lane);
  if (mine?.kind === 'low' && w.y === 0 && dz < w.speed * 0.36 && dz > 0) press(w, 'up');
  if (mine?.kind === 'high' && w.roll === 0 && dz < w.speed * 0.3 && dz > 0) press(w, 'down');
}
