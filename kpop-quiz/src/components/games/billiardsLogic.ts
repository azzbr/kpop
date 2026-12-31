// The rules of 8-ball as this family plays it, and the computer that plays along. No React, no drawing.
// Kinder than the book in one thing: nobody loses the whole game by accident. A black ball that drops too
// early (or together with the white one) comes back to the table, and that counts as a foul.
import { BAULK, HALF_L, HALF_W, POCKETS, SPOT, TOP_SPEED, copyBalls, makeBall, runOut, sight, strike } from './billiards/poolPhysics';
import type { Ball, PoolEvent, Spin } from './billiards/poolPhysics';

export type Group = 'full' | 'half';
export type Level = 'easy' | 'medium' | 'hard';
export type Foul = 'white' | 'nothing' | 'wrong' | 'black';
export interface Match {
  balls: Ball[]; /** Balls of each kind: 3 in a quick game, 7 in a full one. */ each: 3 | 7;
  turn: 0 | 1; /** Which kind the first player has; null = still open. */ first: Group | null;
  phase: 'place' | 'aim' | 'roll' | 'over'; /** The first shot of the game. */ opening: boolean; shots: [number, number]; fouls: [number, number]; winner: 0 | 1 | null;
}
export interface Verdict { by: 0 | 1; pots: number[]; foul: Foul | null; /** The kinds have just been given out: what the player who shot has. */ claimed: Group | null; again: boolean; won: boolean; blackBack: boolean }

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;
export const FULLS = (each: 3 | 7) => [1, 2, 3, 4, 5, 6, 7].slice(0, each);
/** In a quick game the striped ones have other colours than the full ones. */
export const HALVES = (each: 3 | 7) => (each === 3 ? [12, 13, 14] : [9, 10, 11, 12, 13, 14, 15]);
export const kindOf = (n: number): Group | null => (n >= 1 && n <= 7 ? 'full' : n >= 9 ? 'half' : null);
const other = (g: Group): Group => (g === 'full' ? 'half' : 'full');
export const groupOf = (m: Match, p: 0 | 1): Group | null => (m.first === null ? null : p === 0 ? m.first : other(m.first));
export const numbersOf = (m: Match, g: Group) => (g === 'full' ? FULLS(m.each) : HALVES(m.each));
const ballOf = (m: Match, n: number) => m.balls.find(b => b.n === n)!;
export const white = (m: Match) => ballOf(m, 0);
/** What this player still has to pot (the black one when nothing else is left). */
export function wanted(m: Match, p: 0 | 1): number[] {
  const g = groupOf(m, p), up = (l: number[]) => l.filter(n => !ballOf(m, n).down); if (!g) return up([...FULLS(m.each), ...HALVES(m.each)]);
  const mine = up(numbersOf(m, g)); return mine.length ? mine : [8];
}
export const potted = (m: Match, p: 0 | 1) => { const g = groupOf(m, p); return g ? numbersOf(m, g).filter(n => ballOf(m, n).down).length : 0; };

export function newMatch(each: 3 | 7, rng: () => number, turn: 0 | 1 = 0): Match {
  const mix = <T,>(l: T[]) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, gap = () => 0.004 + rng() * 0.012, balls: Ball[] = [makeBall(0, 0, BAULK)];
  const put = (n: number, row: number, k: number, y0: number, width: number) => balls.push(makeBall(n, (k - (width - 1) / 2) * 2.02 + (rng() - 0.5) * gap(), y0 - row * 1.752));
  if (each === 3) { // Like a flower, the black one in the middle, the two kinds in turn.
    const a = mix(FULLS(3)), b = mix(HALVES(3)), ring = [a[0], b[0], a[1], b[1], a[2], b[2]], turn0 = rng() * 0.02 + PI / 6; balls.push(makeBall(8, 0, SPOT)); ring.forEach((n, i) => balls.push(makeBall(n, cos(turn0 + (i * PI) / 3) * (2.015 + gap()), SPOT + sin(turn0 + (i * PI) / 3) * (2.015 + gap()))));
  } else { // The triangle: the black one in its middle, one of each kind in the corners at the back.
    const a = mix(FULLS(7)), b = mix(HALVES(7)), back = rng() < 0.5, corner = [back ? a.pop()! : b.pop()!, back ? b.pop()! : a.pop()!], rest = mix([...a, ...b]);
    for (let r = 0; r < 5; r++) for (let k = 0; k <= r; k++) put(r === 2 && k === 1 ? 8 : r === 4 && k === 0 ? corner[0] : r === 4 && k === 4 ? corner[1] : rest.pop()!, r, k, SPOT + 1, r + 1);
  }
  return { balls, each, turn, first: null, phase: 'place', opening: true, shots: [0, 0], fouls: [0, 0], winner: null };
}

/** Is there room for the white ball here? At the start only behind the line. */
export function canPlace(m: Match, x: number, y: number): boolean {
  if (abs(x) > HALF_W - 1.02 || abs(y) > HALF_L - 1.02 || (m.opening && y < BAULK)) return false;
  return m.balls.every(b => b.n === 0 || b.down || hypot(b.x - x, b.y - y) > 2.03);
}
/** Puts the white ball there, or as close to it as there is room. */
export function place(m: Match, x: number, y: number): boolean {
  if (m.phase !== 'place') return false; const w = white(m), lo = m.opening ? BAULK : 1.03 - HALF_L, X = max(1.03 - HALF_W, min(HALF_W - 1.03, x)), Y = max(lo, min(HALF_L - 1.03, y));
  for (let r = 0; r < 14; r += 0.25) for (let i = 0; i < (r ? 24 : 1); i++) { const a = (i / 24) * 2 * PI, px = X + cos(a) * r, py = Y + sin(a) * r; if (canPlace(m, px, py)) { Object.assign(w, makeBall(0, px, py)); return true; } } return false;
}
export function shoot(m: Match, angle: number, power: number, spin?: Spin): boolean {
  if (m.phase !== 'aim' && m.phase !== 'place') return false; if (white(m).down) return false;
  strike(white(m), angle, power, spin); m.phase = 'roll'; m.shots[m.turn]++; return true;
}
/** Back to its spot, or right behind it if somebody is lying there. */
function spotBlack(m: Match) { const b = ballOf(m, 8); for (let k = 0; k < 40; k++) { const y = SPOT - k * 0.35; if (y < 1.05 - HALF_L) break; if (m.balls.every(q => q.n === 8 || q.down || hypot(q.x, q.y - y) > 2.02)) { Object.assign(b, makeBall(8, 0, y)); return; } } for (let k = 0; k < 90; k++) { const y = SPOT + k * 0.5; if (m.balls.every(q => q.n === 8 || q.down || hypot(q.x, q.y - y) > 2.02)) { Object.assign(b, makeBall(8, 0, y)); return; } } }

/** All balls lie still: what did that shot mean? */
export function judge(m: Match, events: readonly PoolEvent[]): Verdict {
  const by = m.turn, touch = events.find(e => e.type === 'hit' && (e.a === 0 || e.b === 0)) as Extract<PoolEvent, { type: 'hit' }> | undefined, met = touch ? touch.a || touch.b : null, pots = events.flatMap(e => (e.type === 'pot' ? [e.n] : []));
  // What was allowed to be touched first, before this shot.
  const g = groupOf(m, by), wasLeft = g ? numbersOf(m, g).filter(n => !ballOf(m, n).down || pots.includes(n)) : [], onBlack = !!g && !wasLeft.length, sunkWhite = pots.includes(0), sunkBlack = pots.includes(8);
  let foul: Foul | null = sunkWhite ? 'white' : met === null ? 'nothing' : null;
  if (!foul && met !== null && (g ? (onBlack ? met !== 8 : kindOf(met) !== g) : met === 8)) foul = 'wrong';
  let claimed: Group | null = null, won = false, blackBack = false;
  if (sunkBlack) { if (onBlack && !foul) won = true; else { blackBack = true; foul ??= 'black'; spotBlack(m); } }
  const mine = pots.filter(n => kindOf(n)); // Nobody gets a kind from the opening shot, or from a foul.
  if (!g && !foul && !m.opening && mine.length) { claimed = kindOf(mine[0])!; m.first = by === 0 ? claimed : other(claimed); }
  const now = groupOf(m, by), again = !won && !foul && (now ? mine.some(n => kindOf(n) === now) : mine.length > 0);
  m.opening = false; if (foul) m.fouls[by]++;
  if (won) { m.phase = 'over'; m.winner = by; }
  else { if (!again) m.turn = by === 0 ? 1 : 0; m.phase = foul ? 'place' : 'aim'; if (sunkWhite) { Object.assign(white(m), makeBall(0, 0, BAULK)); m.phase = 'place'; place(m, 0, BAULK); } }
  return { by, pots, foul, claimed, again, won, blackBack };
}

// ── the computer ──
export interface Plan { x: number; y: number; angle: number; power: number; spin: Spin }
const HAND: Record<Level, { /** How much its hand shakes, in radians. */ shake: number; /** How many shots it thinks through. */ looks: number; leave: number }> = { easy: { shake: 0.03, looks: 8, leave: 0 }, medium: { shake: 0.0105, looks: 18, leave: 0.4 }, hard: { shake: 0.0028, looks: 34, leave: 1 } };
/** Is the way free for a ball from here to there? */
const free = (balls: readonly Ball[], x1: number, y1: number, x2: number, y2: number, not: number[]) => balls.every(b => { if (b.down || not.includes(b.n)) return true; const lx = x2 - x1, ly = y2 - y1, t = max(0, min(1, ((b.x - x1) * lx + (b.y - y1) * ly) / (lx * lx + ly * ly || 1))); return hypot(b.x - x1 - lx * t, b.y - y1 - ly * t) > 1.98; });
/** As hard as it takes: the ball must roll `d` with a little left over, the white one has `a` to go first and hits it at an angle. */
const powerFor = (d: number, a: number, cut: number) => min(1, max(0.12, ((Math.sqrt(((Math.sqrt(31 * (d + 12)) / 0.975 / cut) ** 2) + 16 * a) / 0.74 - 9) / (TOP_SPEED - 9)) ** (1 / 1.8)));
/** Straight shots into a pocket from here, the easiest first (0–1). */
export function chances(balls: readonly Ball[], targets: readonly number[], x: number, y: number): { n: number; pocket: number; angle: number; power: number; ease: number }[] {
  const out: { n: number; pocket: number; angle: number; power: number; ease: number }[] = [];
  for (const n of targets) { const b = balls.find(q => q.n === n)!; if (b.down) continue;
    POCKETS.forEach((p, i) => { const px = p.mx - b.x, py = p.my - b.y, d = hypot(px, py); if (d < 0.01) return; const gx = b.x - (px / d) * 2, gy = b.y - (py / d) * 2, ax = gx - x, ay = gy - y, a = hypot(ax, ay), cut = (ax * px + ay * py) / (a * d || 1); if (cut < 0.24 || abs(gx) > HALF_W - 0.9 || abs(gy) > HALF_L - 0.9) return;
      if (!p.corner && abs(px) / d < 0.55) return; if (!free(balls, x, y, gx, gy, [0, n]) || !free(balls, b.x, b.y, p.mx, p.my, [0, n])) return;
      out.push({ n, pocket: i, angle: atan2(ay, ax), power: powerFor(d, a, cut), ease: cut * cut * max(0.12, 1 - d / 70) * max(0.15, 1 - a / 80) * (p.corner ? 1 : 0.85) }); }); }
  return out.sort((a, b) => b.ease - a.ease);
}
/** What a shot is worth, tried on a copy of the table. */
function value(m: Match, p: Plan, leave: number): number {
  const c: Match = { ...m, balls: copyBalls(m.balls), shots: [...m.shots], fouls: [...m.fouls] }; const w = white(c); w.x = p.x; w.y = p.y; w.down = false; c.phase = 'aim'; shoot(c, p.angle, p.power, p.spin); const v = judge(c, runOut(c.balls)); if (v.won) return 1000;
  let s = v.foul ? -140 : 0; const g = v.claimed ?? groupOf(m, m.turn); for (const n of v.pots) { const k = kindOf(n); if (k) s += !g || k === g ? 60 : -45; }
  if (leave && !v.foul) { const next = chances(c.balls, wanted(c, c.turn), w.x, w.y)[0]?.ease ?? 0; s += (v.again ? 40 : -28) * next * leave; } return s;
}
/** Thinks, one idea at a time (so that nothing stutters), and ends with a plan. */
export function* think(m: Match, level: Level, rng: () => number): Generator<undefined, Plan> {
  const H = HAND[level], none: Spin = { side: 0, top: 0 }, w = white(m), targets = wanted(m, m.turn), ideas: Plan[] = [];
  if (m.opening) { const x = (rng() - 0.5) * 8, a = atan2(SPOT + 1 - BAULK, -x) + (rng() - 0.5) * 0.02; for (let i = 0; i < 20; i++) yield; return { x, y: BAULK, angle: a, power: level === 'easy' ? 0.72 : 0.92, spin: none }; }
  const from: [number, number][] = [[w.x, w.y]];
  if (m.phase === 'place') { from.length = 0; const spots: { x: number; y: number; e: number }[] = []; for (const n of targets) { const b = m.balls.find(q => q.n === n)!; for (const p of POCKETS) { const d = hypot(p.mx - b.x, p.my - b.y) || 1; for (const far of [7, 12, 18]) { const x = b.x - ((p.mx - b.x) / d) * far, y = b.y - ((p.my - b.y) / d) * far; if (canPlace(m, x, y)) spots.push({ x, y, e: chances(m.balls, [n], x, y)[0]?.ease ?? 0 }); } } } spots.sort((a, b) => b.e - a.e); for (const s of spots.slice(0, 3)) from.push([s.x, s.y]); if (!from.length) { const c = { ...m, balls: copyBalls(m.balls) }; place(c, 0, 0); from.push([white(c).x, white(c).y]); } }
  for (const [x, y] of from) { const l = chances(m.balls, targets, x, y); for (const c of l.slice(0, level === 'easy' ? 3 : 6)) { ideas.push({ x, y, angle: c.angle, power: c.power, spin: none }); if (level !== 'easy') ideas.push({ x, y, angle: c.angle, power: min(1, c.power * 1.3), spin: none }, { x, y, angle: c.angle, power: c.power, spin: { side: 0, top: -0.8 } }); if (level === 'hard') ideas.push({ x, y, angle: c.angle, power: c.power, spin: { side: 0, top: 0.8 } }); } }
  // No straight way in: at least touch the right ball, also over a cushion.
  const [x0, y0] = from[0]; for (let i = 0; ideas.length < H.looks + 6 && i < 160; i++) { const b = m.balls.find(q => q.n === targets[i % targets.length])!, a = i < 40 ? atan2(b.y - y0, b.x - x0) + (rng() - 0.5) * (3.4 / max(3, hypot(b.x - x0, b.y - y0))) : rng() * 2 * PI, s = sight(m.balls, { x: x0, y: y0 }, a); if (i < 40 ? s.n === b.n : s.n === null) ideas.push({ x: x0, y: y0, angle: a, power: 0.3 + rng() * 0.4, spin: none }); }
  let best = ideas[0] ?? { x: x0, y: y0, angle: rng() * 2 * PI, power: 0.4, spin: none }, top = -Infinity; const looks = ideas.slice(0, H.looks + 6);
  for (const p of looks) { const v = value(m, p, H.leave) + (level === 'easy' ? rng() * 30 : rng() * 3); if (v > top) { top = v; best = p; } yield; }
  const bell = () => (rng() + rng() + rng() - 1.5) / 0.5; // about −3 … 3, mostly near 0
  return { ...best, angle: best.angle + bell() * H.shake, power: max(0.08, min(1, best.power * (1 + bell() * H.shake * 2))) };
}

/** Against the computer: what the round is worth. */
export const soloScore = (m: Match, level: Level) => Math.round((potted(m, 0) / m.each) * 140) + (m.winner === 0 ? { easy: 100, medium: 200, hard: 320 }[level] : 0);
/** Two people on one iPad: the same for everybody. */
export const FAMILY_SCORE = 150;

/** For keeping a game until she comes back. Anything broken gives null. */
export const pack = (m: Match) => JSON.stringify({ ...m, balls: m.balls.map(b => [b.n, +b.x.toFixed(3), +b.y.toFixed(3), b.down ? 1 : 0]) });
export function unpack(raw: string | null): Match | null {
  try {
    const m = JSON.parse(raw ?? '') as Match & { balls: unknown }, balls = (m.balls as unknown as [number, number, number, number][]).map(([n, x, y, d]) => ({ ...makeBall(n, x, y), down: !!d })), each = m.each === 7 ? 7 : 3, need = [0, 8, ...FULLS(each), ...HALVES(each)];
    if (balls.length !== need.length || need.some(n => !balls.some(b => b.n === n && Number.isFinite(b.x) && Number.isFinite(b.y))) || !['place', 'aim'].includes(m.phase) || balls.find(b => b.n === 0)!.down) return null;
    return { balls, each, turn: m.turn === 1 ? 1 : 0, first: m.first === 'full' || m.first === 'half' ? m.first : null, phase: m.phase, opening: !!m.opening, shots: [Number(m.shots?.[0]) || 0, Number(m.shots?.[1]) || 0], fouls: [Number(m.fouls?.[0]) || 0, Number(m.fouls?.[1]) || 0], winner: null };
  } catch { return null; }
}
