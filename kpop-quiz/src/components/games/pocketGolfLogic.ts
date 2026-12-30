// Pocket Golf: mini golf seen from above. Pure rules, no React or canvas.
//
// A hole is drawn as rows of letters (data/golfHoles.ts). One letter = one square of 1 × 1 unit:
//   # or space  wall          .  grass             T  tee            H  the cup
//   s  sand (slows)           ~  water (back to where she hit from)  o  bumper (bounces hard)
//   ^ v < >  a slope that pushes that way          A → a  tunnel (goes in at A, comes out at a)
//   q e z c  a slanted corner: the wall fills the top left / top right / bottom left / bottom right half
//   w  a windmill turning round this square        m  a block sliding left and right through this square
//   n  a block sliding up and down
//
// She drags back and lets go; the ball rolls, bounces and slows down. Fewer hits = more points.

export const TICK_HZ = 60;
const SUB = 3;
const DT = 1 / TICK_HZ / SUB;
export const BALL_R = 0.2;
export const CUP_R = 0.32;
export const MAX_SPEED = 13;
/** After this many hits we move on, kindly. */
export const MAX_HITS = 8;
const ROLL = 2.4;
const SAND = 13;
const PUSH = 7.5;
const BOUNCE = 0.82;

export interface HoleDef { id: string; name: string; par: number; rows: string[] }
export interface Seg { ax: number; ay: number; bx: number; by: number }
export interface Mover { kind: 'mill' | 'slide' | 'lift'; x: number; y: number; phase: number }
export interface Hole {
  def: HoleDef; w: number; h: number; cells: string[];
  tee: { x: number; y: number }; cup: { x: number; y: number };
  segs: Seg[]; bumpers: { x: number; y: number }[]; movers: Mover[]; tunnel: { from: { x: number; y: number }; to: { x: number; y: number } } | null;
}
export type GolfEvent =
  | { type: 'wall'; x: number; y: number; speed: number }
  | { type: 'bump'; x: number; y: number }
  | { type: 'splash'; x: number; y: number }
  | { type: 'tunnel'; x: number; y: number; toX: number; toY: number }
  | { type: 'sunk'; hits: number; points: number; label: string }
  | { type: 'stop' }
  | { type: 'moveOn'; points: number };
export interface Ball { x: number; y: number; vx: number; vy: number }
export interface Round {
  holes: Hole[]; at: number; ball: Ball; from: { x: number; y: number };
  /** aim: waiting for her · roll: the ball is moving · done: this hole is finished · over: the whole course */
  phase: 'aim' | 'roll' | 'done' | 'over';
  hits: number; tick: number; points: number; card: { hits: number; points: number }[]; events: GolfEvent[];
  rolled: number; inTunnel: number;
}

const WALL = new Set(['#', ' ', undefined as unknown as string]);
/** Which sides of a square are wall: top, right, bottom, left. */
function sides(c: string | undefined): [boolean, boolean, boolean, boolean] {
  if (c === undefined || c === '#' || c === ' ') return [true, true, true, true];
  if (c === 'q') return [true, false, false, true];
  if (c === 'e') return [true, true, false, false];
  if (c === 'z') return [false, false, true, true];
  if (c === 'c') return [false, true, true, false];
  return [false, false, false, false];
}

export function parseHole(def: HoleDef): Hole {
  const h = def.rows.length, w = Math.max(...def.rows.map(r => r.length)), cells = def.rows.map(r => r.padEnd(w, '#')), at = (x: number, y: number) => cells[y]?.[x];
  const hole: Hole = { def, w, h, cells, tee: { x: 0, y: 0 }, cup: { x: 0, y: 0 }, segs: [], bumpers: [], movers: [], tunnel: null };
  let from: Hole['tee'] | null = null, to: Hole['tee'] | null = null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y)!, p = { x: x + 0.5, y: y + 0.5 };
    if (c === 'T') hole.tee = p; else if (c === 'H') hole.cup = p; else if (c === 'o') hole.bumpers.push(p); else if (c === 'A') from = p; else if (c === 'a') to = p;
    else if (c === 'w') hole.movers.push({ kind: 'mill', ...p, phase: x * 0.7 }); else if (c === 'm') hole.movers.push({ kind: 'slide', ...p, phase: y * 0.9 }); else if (c === 'n') hole.movers.push({ kind: 'lift', ...p, phase: x * 0.9 });
    if (c === 'q') hole.segs.push({ ax: x, ay: y + 1, bx: x + 1, by: y }); if (c === 'c') hole.segs.push({ ax: x, ay: y + 1, bx: x + 1, by: y });
    if (c === 'e') hole.segs.push({ ax: x, ay: y, bx: x + 1, by: y + 1 }); if (c === 'z') hole.segs.push({ ax: x, ay: y, bx: x + 1, by: y + 1 });
  }
  if (from && to) hole.tunnel = { from, to };
  // Edges between open and wall, joined into long straight pieces so the ball never catches on a seam.
  for (let y = 0; y <= h; y++) { let start = -1; for (let x = 0; x <= w; x++) { const edge = x < w && sides(at(x, y - 1))[2] !== sides(at(x, y))[0]; if (edge && start < 0) start = x; if (!edge && start >= 0) { hole.segs.push({ ax: start, ay: y, bx: x, by: y }); start = -1; } } }
  for (let x = 0; x <= w; x++) { let start = -1; for (let y = 0; y <= h; y++) { const edge = y < h && sides(at(x - 1, y))[1] !== sides(at(x, y))[3]; if (edge && start < 0) start = y; if (!edge && start >= 0) { hole.segs.push({ ax: x, ay: start, bx: x, by: y }); start = -1; } } }
  return hole;
}

export const isWall = (c: string | undefined) => WALL.has(c as string);
export const cellAt = (hole: Hole, x: number, y: number) => hole.cells[Math.floor(y)]?.[Math.floor(x)] ?? '#';

/** Where a moving block is at time `t` (seconds): a thick line from a to b with radius r. */
export function moverAt(m: Mover, t: number): Seg & { r: number } {
  if (m.kind === 'mill') { const a = t * 1.15 + m.phase, c = Math.cos(a) * 1.15, s = Math.sin(a) * 1.15; return { ax: m.x - c, ay: m.y - s, bx: m.x + c, by: m.y + s, r: 0.13 }; }
  const o = Math.sin(t * 1.5 + m.phase) * 1.15;
  return m.kind === 'slide' ? { ax: m.x + o - 0.3, ay: m.y, bx: m.x + o + 0.3, by: m.y, r: 0.24 } : { ax: m.x, ay: m.y + o - 0.3, bx: m.x, by: m.y + o + 0.3, r: 0.24 };
}

export const holePoints = (par: number, hits: number) => (hits === 1 ? 200 : Math.max(20, 100 + 50 * (par - hits)));
export const holeLabel = (par: number, hits: number) => (hits === 1 ? 'Hole in one!' : hits < par ? 'Brilliant!' : hits === par ? 'Well played!' : 'In it goes!');

export function createRound(defs: HoleDef[]): Round {
  const holes = defs.map(parseHole), t = holes[0].tee;
  return { holes, at: 0, ball: { ...t, vx: 0, vy: 0 }, from: { ...t }, phase: 'aim', hits: 0, tick: 0, points: 0, card: [], events: [], rolled: 0, inTunnel: 0 };
}
export const holeOf = (r: Round) => r.holes[r.at];

/** Hits the ball. `power` is 0–1. */
export function shoot(r: Round, angle: number, power: number): boolean {
  if (r.phase !== 'aim' || power <= 0.02) return false;
  const v = Math.min(1, power) * MAX_SPEED;
  r.from = { x: r.ball.x, y: r.ball.y };
  r.ball.vx = Math.cos(angle) * v; r.ball.vy = Math.sin(angle) * v;
  r.hits++; r.phase = 'roll'; r.rolled = 0; r.inTunnel = 0;
  return true;
}

export function nextHole(r: Round) {
  if (r.phase !== 'done') return;
  if (r.at + 1 >= r.holes.length) { r.phase = 'over'; return; }
  r.at++; const t = holeOf(r).tee;
  r.ball = { ...t, vx: 0, vy: 0 }; r.from = { ...t }; r.hits = 0; r.phase = 'aim';
}

/** Pushes the ball out of a thick line and bounces it. Returns how hard it hit. */
function hitSeg(b: Ball, s: Seg, r: number, mvx = 0, mvy = 0): number {
  const dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((b.x - s.ax) * dx + (b.y - s.ay) * dy) / l2)) : 0;
  const nx = b.x - (s.ax + dx * t), ny = b.y - (s.ay + dy * t), d = Math.hypot(nx, ny), reach = BALL_R + r;
  if (d >= reach || d === 0) return 0;
  const ux = nx / d, uy = ny / d;
  b.x += ux * (reach - d); b.y += uy * (reach - d);
  const vn = (b.vx - mvx) * ux + (b.vy - mvy) * uy;
  if (vn >= 0) return 0;
  b.vx -= (1 + BOUNCE) * vn * ux; b.vy -= (1 + BOUNCE) * vn * uy;
  return -vn;
}

/** One small step of the ball. Returns what happened. Also used to draw the aiming line. */
export function rollBall(hole: Hole, b: Ball, time: number, dt: number, events?: GolfEvent[], still = false): 'roll' | 'stop' | 'water' | 'cup' | 'tunnel' {
  const c = cellAt(hole, b.x, b.y), v = Math.hypot(b.vx, b.vy);
  const slope = c === '^' ? [0, -1] : c === 'v' ? [0, 1] : c === '<' ? [-1, 0] : c === '>' ? [1, 0] : null;
  if (slope) { b.vx += slope[0] * PUSH * dt; b.vy += slope[1] * PUSH * dt; }
  const slow = (c === 's' ? SAND : ROLL + v * 0.28) * dt;
  if (v <= slow && !slope) { b.vx = b.vy = 0; }
  else if (v > 0) { const k = Math.max(0, 1 - slow / v); b.vx *= k; b.vy *= k; }
  b.x += b.vx * dt; b.y += b.vy * dt;

  let hard = 0;
  for (const s of hole.segs) if (Math.min(s.ax, s.bx) - 1 < b.x && Math.max(s.ax, s.bx) + 1 > b.x && Math.min(s.ay, s.by) - 1 < b.y && Math.max(s.ay, s.by) + 1 > b.y) hard = Math.max(hard, hitSeg(b, s, 0));
  if (hard > 0.8) events?.push({ type: 'wall', x: b.x, y: b.y, speed: hard });
  for (const o of hole.bumpers) {
    const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 0.01, reach = BALL_R + 0.36;
    if (d < reach) { const ux = dx / d, uy = dy / d, out = Math.max(6, Math.abs(b.vx * ux + b.vy * uy) * 1.05), vt = b.vx * -uy + b.vy * ux; b.x = o.x + ux * reach; b.y = o.y + uy * reach; b.vx = ux * out - uy * vt; b.vy = uy * out + ux * vt; events?.push({ type: 'bump', x: o.x, y: o.y }); }
  }
  if (!still) for (const m of hole.movers) {
    const s = moverAt(m, time), q = moverAt(m, time - dt);
    // How fast the block moves where it touches the ball.
    const f = Math.hypot(b.x - s.ax, b.y - s.ay) < Math.hypot(b.x - s.bx, b.y - s.by) ? [s.ax - q.ax, s.ay - q.ay] : [s.bx - q.bx, s.by - q.by], k = Math.hypot(b.x - m.x, b.y - m.y) / 1.15;
    const mv = m.kind === 'mill' ? Math.min(1, k) : 1, h = hitSeg(b, s, s.r, (f[0] / dt) * mv, (f[1] / dt) * mv);
    if (h > 0.8) events?.push({ type: 'wall', x: b.x, y: b.y, speed: h });
  }

  const here = cellAt(hole, b.x, b.y), now = Math.hypot(b.vx, b.vy);
  if (here === '~') return 'water';
  if (hole.tunnel && Math.hypot(b.x - hole.tunnel.from.x, b.y - hole.tunnel.from.y) < 0.36) return 'tunnel';
  const cx = hole.cup.x - b.x, cy = hole.cup.y - b.y, d = Math.hypot(cx, cy);
  if (d < CUP_R && now < 7.5) return 'cup';
  // The rim pulls a slow ball in, and a fast one gets a little nudge.
  if (d < CUP_R * 1.7 && d > 0) { b.vx += (cx / d) * 16 * dt; b.vy += (cy / d) * 16 * dt; }
  if (now < 0.06 && !slope) { b.vx = b.vy = 0; return 'stop'; }
  return 'roll';
}

export function step(r: Round) {
  r.events = []; r.tick++;
  if (r.phase !== 'roll') return;
  const hole = holeOf(r), b = r.ball;
  r.rolled++;
  if (r.inTunnel > 0) { // half a second out of sight
    if (--r.inTunnel === 0) { b.x = hole.tunnel!.to.x; b.y = hole.tunnel!.to.y; }
    return;
  }
  for (let i = 0; i < SUB; i++) {
    const res = rollBall(hole, b, r.tick / TICK_HZ + i * DT, DT, r.events);
    if (res === 'roll') continue;
    if (res === 'tunnel') { r.inTunnel = 24; const v = Math.max(3, Math.hypot(b.vx, b.vy) * 0.8), k = v / (Math.hypot(b.vx, b.vy) || 1); b.vx *= k; b.vy *= k; r.events.push({ type: 'tunnel', x: b.x, y: b.y, toX: hole.tunnel!.to.x, toY: hole.tunnel!.to.y }); return; }
    if (res === 'cup') { const points = holePoints(hole.def.par, r.hits); finish(r, points); b.x = hole.cup.x; b.y = hole.cup.y; r.events.push({ type: 'sunk', hits: r.hits, points, label: holeLabel(hole.def.par, r.hits) }); return; }
    if (res === 'water') { r.events.push({ type: 'splash', x: b.x, y: b.y }); b.x = r.from.x; b.y = r.from.y; }
    b.vx = b.vy = 0;
    rest(r);
    return;
  }
  // Nothing rolls for ever (a slope into a wall can keep a ball trembling).
  if (r.rolled > TICK_HZ * 14) { b.vx = b.vy = 0; rest(r); }
}
function rest(r: Round) {
  if (r.hits >= MAX_HITS) { finish(r, 10); r.events.push({ type: 'moveOn', points: 10 }); } else { r.phase = 'aim'; r.events.push({ type: 'stop' }); }
}
function finish(r: Round, points: number) { r.points += points; r.card.push({ hits: r.hits, points }); r.phase = 'done'; r.ball.vx = r.ball.vy = 0; }

/** The dotted line while aiming: where the ball would roll in its first few units (moving blocks not counted). */
export function aimLine(r: Round, angle: number, power: number, length = 5): { x: number; y: number }[] {
  const hole = holeOf(r), v = Math.min(1, power) * MAX_SPEED, b: Ball = { x: r.ball.x, y: r.ball.y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v }, out: { x: number; y: number }[] = [];
  let gone = 0, last = 0;
  for (let i = 0; i < 900 && gone < length; i++) {
    const x = b.x, y = b.y, res = rollBall(hole, b, 0, DT, undefined, true);
    gone += Math.hypot(b.x - x, b.y - y);
    if (gone - last > 0.34) { out.push({ x: b.x, y: b.y }); last = gone; }
    if (res !== 'roll') break;
  }
  return out;
}

// ── a pretend player, to prove that every hole can be done in par (tests, scripts/golfSim.ts) ──

/** Steps from every square to the cup, going round walls and water. */
export function distances(hole: Hole): number[][] {
  const d = hole.cells.map(r => [...r].map(() => Infinity)), q: [number, number][] = [[Math.floor(hole.cup.x), Math.floor(hole.cup.y)]];
  d[q[0][1]][q[0][0]] = 0;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i], from = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]);
    if (hole.tunnel && x === Math.floor(hole.tunnel.to.x) && y === Math.floor(hole.tunnel.to.y)) from.push([Math.floor(hole.tunnel.from.x), Math.floor(hole.tunnel.from.y)]);
    for (const [nx, ny] of from) if (!isWall(hole.cells[ny]?.[nx]) && hole.cells[ny][nx] !== '~' && d[ny][nx] > d[y][x] + 1) { d[ny][nx] = d[y][x] + 1; q.push([nx, ny]); }
  }
  return d;
}
/** Fewest hits a careful player needs, trying many directions and keeping the best places (up to `max`). */
export function fewestHits(def: HoleDef, max = 5, o = { angles: 72, powers: [0.25, 0.4, 0.55, 0.7, 0.85, 1], keep: 10 }): number {
  const hole = parseHole(def), dist = distances(hole);
  let spots: { x: number; y: number; tick: number }[] = [{ ...hole.tee, tick: 0 }];
  for (let hits = 1; hits <= max; hits++) {
    const ends: { x: number; y: number; tick: number; d: number }[] = [];
    for (const s of spots) for (let a = 0; a < o.angles; a++) for (const p of o.powers) {
      const r = createRound([def]); r.ball = { x: s.x, y: s.y, vx: 0, vy: 0 }; r.tick = s.tick;
      shoot(r, (a / o.angles) * Math.PI * 2, p);
      while (r.phase === 'roll') step(r);
      if (r.phase === 'done') return hits;
      if (r.events.some(e => e.type === 'splash')) continue;
      const away = Math.hypot(r.ball.x - hole.cup.x, r.ball.y - hole.cup.y);
      ends.push({ x: r.ball.x, y: r.ball.y, tick: r.tick, d: (dist[Math.floor(r.ball.y)]?.[Math.floor(r.ball.x)] ?? 99) + away * 0.05 });
    }
    ends.sort((m, n) => m.d - n.d);
    spots = [];
    for (const e of ends) { if (spots.length >= o.keep) break; if (!spots.some(s => Math.hypot(s.x - e.x, s.y - e.y) < 0.35)) spots.push(e); }
  }
  return Infinity;
}
