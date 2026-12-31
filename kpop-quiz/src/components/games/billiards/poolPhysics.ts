// How balls move on a pool table: they slide, then roll, carry spin, meet each other exactly where they
// touch, and come back from the cushions. No React, no drawing. A ball's radius is 1; x is across the
// table (−15…15), y along it (−30…30). The same shot always gives the same result.
export const HALF_W = 15, HALF_L = 30, SPOT = -15, BAULK = 15;
export const STEP_HZ = 60;
export interface Ball { /** 0 is the white one, 8 the black one, 1–7 full, 9–15 striped. */ n: number; x: number; y: number; vx: number; vy: number; /** Spin round x, y and the upright. */ wx: number; wy: number; wz: number; /** In a pocket. */ down: boolean }
export type PoolEvent = { type: 'hit'; a: number; b: number; speed: number; x: number; y: number } | { type: 'wall'; n: number; speed: number; x: number; y: number } | { type: 'pot'; n: number; pocket: number; speed: number };
/** Where the white one is struck: side −1…1, height −1 (back) … 1 (top). */
export interface Spin { side: number; top: number }

const { abs, ceil, cos, hypot, max, min, sin, sqrt } = Math;
const SLIDE = 46, ROLL = 8, TWIST = 26, BOUNCE = 0.95;
/** How fast the white one leaves at full power. */
export const TOP_SPEED = 250;
export const speedOf = (power: number) => 9 + (TOP_SPEED - 9) * max(0, min(1, power)) ** 1.8;

// ── the table ──
const CORNER = 3.15, SIDE = 2.4;
export interface Pocket { x: number; y: number; r: number; /** Where to aim: the middle of its mouth. */ mx: number; my: number; corner: boolean }
export const POCKETS: Pocket[] = [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]].map(([a, b]) => (b ? { x: a * (HALF_W + 1.45), y: b * (HALF_L + 1.45), r: 2.3, mx: a * (HALF_W - 0.75), my: b * (HALF_L - 0.75), corner: true } : { x: a * (HALF_W + 1.9), y: 0, r: 1.95, mx: a * (HALF_W - 0.1), my: 0, corner: false }));
export type Wall = [number, number, number, number];
/** The edges a ball can touch: six cushions and the short sides that lead into the pockets. */
export const WALLS: Wall[] = (() => {
  const w: Wall[] = [];
  for (const s of [-1, 1]) {
    const x = s * HALF_W, y = s * HALF_L;
    for (const t of [-1, 1]) { w.push([x, t * SIDE, x, t * (HALF_L - CORNER)], [x, t * (HALF_L - CORNER), x + s * 2.3, t * (HALF_L - CORNER + 2.7)], [x, t * SIDE, x + s * 2, t * (SIDE - 0.4)]); w.push([t * (HALF_W - CORNER), y, t * (HALF_W - CORNER + 2.7), y + s * 2.3]); }
    w.push([-(HALF_W - CORNER), y, HALF_W - CORNER, y]);
  }
  return w;
})();

export const makeBall = (n: number, x: number, y: number): Ball => ({ n, x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, down: false });
export const copyBalls = (b: readonly Ball[]): Ball[] => b.map(q => ({ ...q }));
export const still = (b: Ball) => b.down || (!b.vx && !b.vy && !b.wx && !b.wy && !b.wz);
export const resting = (balls: readonly Ball[]) => balls.every(still);

/** The cue meets the white ball. The angle is where it goes: 0 = +x, π/2 = +y. */
export function strike(b: Ball, angle: number, power: number, spin: Spin = { side: 0, top: 0 }) {
  const v = speedOf(power), c = cos(angle), s = sin(angle), t = max(-1, min(1, spin.top)) * 1.05; b.vx = v * c; b.vy = v * s;
  b.wx = -v * s * t; b.wy = v * c * t; b.wz = -max(-1, min(1, spin.side)) * v * 0.75; // struck on the right of the one who shoots, it leaves a cushion to the right
}

function rub(b: Ball, h: number) {
  // The point that touches the cloth moves with u. While it slips, the cloth pulls against it.
  const ux = b.vx - b.wy, uy = b.vy + b.wx, u = hypot(ux, uy);
  if (u > 3.5 * SLIDE * h) { const ax = (-SLIDE * h * ux) / u, ay = (-SLIDE * h * uy) / u; b.vx += ax; b.vy += ay; b.wy -= 2.5 * ax; b.wx += 2.5 * ay; }
  else { b.vx -= (ux * 2) / 7; b.vy -= (uy * 2) / 7; const v = hypot(b.vx, b.vy), k = v > ROLL * h ? 1 - (ROLL * h) / v : 0; b.vx *= k; b.vy *= k; b.wx = -b.vy; b.wy = b.vx; if (v < 0.35) { b.vx = b.vy = b.wx = b.wy = 0; if (abs(b.wz) < 6) b.wz = 0; } }
  b.wz = abs(b.wz) > TWIST * h ? b.wz - Math.sign(b.wz) * TWIST * h : 0;
}

/** Off a cushion, or the corner of a pocket: (nx, ny) points from it to the ball. */
function bounce(b: Ball, nx: number, ny: number): number {
  const vn = b.vx * nx + b.vy * ny; if (vn >= 0) return 0;
  const e = max(0.55, 0.82 - 0.0011 * -vn), tx = -ny, ty = nx, slip = b.vx * tx + b.vy * ty - b.wz, most = 0.2 * (1 + e) * -vn, d = max(-most, min(most, -slip / 3.5));
  b.vx += -(1 + e) * vn * nx + d * tx; b.vy += -(1 + e) * vn * ny + d * ty; b.wz -= 2.5 * d;
  const roll = b.wx * tx + b.wy * ty; b.wx -= 0.7 * roll * tx; b.wy -= 0.7 * roll * ty; return -vn;
}

/** One sixtieth of a second. What happens is added to `events`. */
export function stepBalls(balls: Ball[], events: PoolEvent[] = [], dt = 1 / STEP_HZ): void {
  let fast = 0; for (const b of balls) if (!b.down) fast = max(fast, hypot(b.vx, b.vy));
  const n = max(2, ceil((fast * dt) / 0.4)), h = dt / n;
  for (let k = 0; k < n; k++) {
    for (const b of balls) if (!still(b)) { b.x += b.vx * h; b.y += b.vy * h; rub(b, h); }
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]; if (a.down) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j]; if (b.down) continue; const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= 4) continue;
        const rx = b.vx - a.vx, ry = b.vy - a.vy, near = dx * rx + dy * ry;
        if (near < 0) {
          // Back to the moment they touched, so that the direction is exact.
          const q = rx * rx + ry * ry, back = min(h, (-near < 1e-9 ? 0 : (near + sqrt(max(0, near * near - q * (d2 - 4)))) / q)); a.x -= a.vx * back; a.y -= a.vy * back; b.x -= b.vx * back; b.y -= b.vy * back;
          const ex = b.x - a.x, ey = b.y - a.y, d = hypot(ex, ey) || 1, nx = ex / d, ny = ey / d, p = ((rx * nx + ry * ny) * (1 + BOUNCE)) / 2; a.vx += p * nx; a.vy += p * ny; b.vx -= p * nx; b.vy -= p * ny; a.x += a.vx * back; a.y += a.vy * back; b.x += b.vx * back; b.y += b.vy * back;
          events.push({ type: 'hit', a: a.n, b: b.n, speed: abs(p), x: a.x + nx, y: a.y + ny });
        }
        const gx = b.x - a.x, gy = b.y - a.y, g = hypot(gx, gy) || 1; if (g < 2) { const m = (2.0001 - g) / 2 / g; a.x -= gx * m; a.y -= gy * m; b.x += gx * m; b.y += gy * m; }
      }
    }
    for (const b of balls) {
      if (b.down || (abs(b.x) < HALF_W - 1 && abs(b.y) < HALF_L - 1)) continue;
      const hole = POCKETS.findIndex(p => hypot(b.x - p.x, b.y - p.y) < p.r);
      if (hole >= 0 || abs(b.x) > HALF_W + 3 || abs(b.y) > HALF_L + 3) { const speed = hypot(b.vx, b.vy); b.down = true; b.vx = b.vy = b.wx = b.wy = b.wz = 0; events.push({ type: 'pot', n: b.n, pocket: hole >= 0 ? hole : nearest(b.x, b.y), speed }); continue; }
      for (const [x1, y1, x2, y2] of WALLS) {
        const lx = x2 - x1, ly = y2 - y1, t = max(0, min(1, ((b.x - x1) * lx + (b.y - y1) * ly) / (lx * lx + ly * ly))), ox = b.x - (x1 + lx * t), oy = b.y - (y1 + ly * t), d = hypot(ox, oy); if (d >= 1 || d < 1e-6) continue;
        const nx = ox / d, ny = oy / d, v = bounce(b, nx, ny); b.x += nx * (1 - d); b.y += ny * (1 - d); if (v > 1) events.push({ type: 'wall', n: b.n, speed: v, x: b.x - nx, y: b.y - ny });
      }
    }
  }
}
const nearest = (x: number, y: number) => POCKETS.reduce((q, p, i) => (hypot(x - p.x, y - p.y) < hypot(x - POCKETS[q].x, y - POCKETS[q].y) ? i : q), 0);
/** Plays a shot to the end (never longer than 25 seconds). */
export function runOut(balls: Ball[]): PoolEvent[] { const e: PoolEvent[] = []; for (let i = 0; i < 25 * STEP_HZ && !resting(balls); i++) stepBalls(balls, e); for (const b of balls) b.vx = b.vy = b.wx = b.wy = b.wz = 0; return e; }

/** What the white ball meets first, for the line on the cloth: where it will be then, whom it touches, and where both go. */
export interface Sight { x: number; y: number; n: number | null; /** Where the other one goes. */ to: number; /** Where the white one goes on, and how much of its speed it keeps (0–1). */ on: number; keep: number; full: number }
export function sight(balls: readonly Ball[], white: { x: number; y: number }, angle: number): Sight {
  const c = cos(angle), s = sin(angle); let far = 200, n: number | null = null, to = 0, on = angle, keep = 1, full = 0;
  for (const b of balls) { if (b.down || b.n === 0) continue; const dx = b.x - white.x, dy = b.y - white.y, along = dx * c + dy * s, off = dx * s - dy * c; if (along <= 0 || abs(off) >= 2) continue; const t = along - sqrt(4 - off * off); if (t < far) { far = max(0, t); n = b.n; } }
  let wall = 200, nx = 0, ny = 0; if (c) { const t = ((c > 0 ? HALF_W - 1 : 1 - HALF_W) - white.x) / c; if (t < wall) { wall = t; nx = -Math.sign(c); ny = 0; } } if (s) { const t = ((s > 0 ? HALF_L - 1 : 1 - HALF_L) - white.y) / s; if (t < wall) { wall = t; nx = 0; ny = -Math.sign(s); } }
  if (wall < far) { const q = 2 * (c * nx + s * ny); return { x: white.x + c * wall, y: white.y + s * wall, n: null, to: 0, on: Math.atan2(s - q * ny, c - q * nx), keep: 0.8, full: 0 }; }
  const x = white.x + c * far, y = white.y + s * far, b = balls.find(q => q.n === n && !q.down);
  if (b) { to = Math.atan2(b.y - y, b.x - x); full = max(0, cos(to - angle)); const px = c - full * cos(to), py = s - full * sin(to); keep = hypot(px, py); on = keep > 0.02 ? Math.atan2(py, px) : angle; }
  return { x, y, n, to, on, keep, full };
}
