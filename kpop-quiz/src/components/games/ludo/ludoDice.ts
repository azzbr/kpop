// A throw of the dice as real physics: a solid cube that spins, hits the board with its corners, loses
// speed and comes to rest. The number is decided beforehand, so the throw is worked out first and the
// pips are then turned so the right one ends on top. Nobody can see that, and nothing has to be nudged.
import type { M3 } from './ludoArt';
import { faceUp, mul } from './ludoArt';

export interface Pose { x: number; y: number; z: number; /** Turned like the dice in ludoArt.ts: x right, y towards the eye's feet, z up. */ m: M3 }
export interface Throw { poses: Pose[]; hz: number; /** When it knocks on the board, and how hard (0–1). */ knocks: { at: number; hard: number }[] }

const HZ = 120, SUB = 3, G = 34, HALF = 0.5, BOUNCE = 0.36, RUB = 0.42;
type V = [number, number, number];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const CORNERS: V[] = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x * HALF, y * HALF, z * HALF] as V)));
const go = (m: M3, p: V): V => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
const ident: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** Turns the cube a little and keeps its sides square. */
function turnBy(m: M3, w: V, dt: number): M3 {
  const r = [0, 1, 2].map(k => { const c: V = [m[k], m[3 + k], m[6 + k]], d = cross(w, c); return [c[0] + d[0] * dt, c[1] + d[1] * dt, c[2] + d[2] * dt] as V; }), n = (v: V): V => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const a = n(r[0]), k = a[0] * r[1][0] + a[1] * r[1][1] + a[2] * r[1][2], b = n([r[1][0] - a[0] * k, r[1][1] - a[1] * k, r[1][2] - a[2] * k]), c = cross(a, b);
  return [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]];
}
/** The turn of the pips that brings side `n` to where the cube's own direction `d` points. */
function relabel(d: V, n: number): M3 {
  // faceUp(n) turns side n to +z; now turn +z to d (one of the six directions of the cube).
  const [x, y, z] = d.map(Math.round), t: M3 = z === 1 ? ident : z === -1 ? [1, 0, 0, 0, -1, 0, 0, 0, -1] : x ? [0, 0, x, 0, 1, 0, -x, 0, 0] : [1, 0, 0, 0, 0, y, 0, -y, 0];
  return mul(t, faceUp(n).map(Math.round));
}

/**
 * @param from where the hand lets go, in squares; it lands round `to` · `wild` 0–1 how hard it is thrown
 */
export function throwDice(value: number, from: [number, number], to: [number, number], wild: number, rng: () => number): Throw {
  for (let tries = 0; ; tries++) {
    const way = Math.atan2(to[1] - from[1], to[0] - from[0]), far = Math.hypot(to[0] - from[0], to[1] - from[1]), out = 2.6 + wild * 2.4, air = 0.34 + 0.05 * wild;
    let p: V = [0, 0, 0.9], v: V = [Math.cos(way) * out, Math.sin(way) * out, 3.6 + wild * 2 + rng() * 0.6], w: V = [-Math.sin(way) * (15 + wild * 14) + (rng() - 0.5) * 12, Math.cos(way) * (15 + wild * 14) + (rng() - 0.5) * 12, (rng() - 0.5) * 14];
    let m: M3 = ident; for (let i = 0; i < 4; i++) m = turnBy(m, [rng() * 9, rng() * 9, rng() * 9], 0.12);
    const poses: Pose[] = [], knocks: Throw['knocks'] = []; let rest = 0, last = -1;
    for (let f = 0; f < HZ * 2.4 && rest < 5; f++) {
      poses.push({ x: p[0], y: p[1], z: p[2], m });
      for (let s = 0; s < SUB; s++) {
        const dt = 1 / HZ / SUB; v[2] -= G * dt; p = [p[0] + v[0] * dt, p[1] + v[1] * dt, p[2] + v[2] * dt]; m = turnBy(m, w, dt);
        let deep = 0, hit = 0;
        for (const c of CORNERS) {
          const r = go(m, c), low = p[2] + r[2]; if (low >= 0) continue;
          deep = Math.min(deep, low);
          const wr = cross(w, r), vc: V = [v[0] + wr[0], v[1] + wr[1], v[2] + wr[2]]; if (vc[2] >= 0) continue;
          // A push at the corner; a cube is as heavy to turn round any axis (6 / side²).
          const I = 6, push = (n: V) => { const k = cross(r, n); return 1 + I * (k[0] * k[0] + k[1] * k[1] + k[2] * k[2]); }, soft = vc[2] < -1.2 ? BOUNCE : 0, jn = (-(1 + soft) * vc[2]) / push([0, 0, 1]);
          const slip = Math.hypot(vc[0], vc[1]), t: V = slip > 1e-4 ? [-vc[0] / slip, -vc[1] / slip, 0] : [0, 0, 0], jt = slip > 1e-4 ? Math.min(RUB * jn, slip / push(t)) : 0, j: V = [t[0] * jt, t[1] * jt, jn], k = cross(r, j);
          v = [v[0] + j[0], v[1] + j[1], v[2] + j[2]]; w = [w[0] + I * k[0], w[1] + I * k[1], w[2] + I * k[2]]; hit = Math.max(hit, -vc[2]);
        }
        if (deep < 0) { p[2] -= deep * 0.6; const calm = 1 - dt * 3.2; w = [w[0] * calm, w[1] * calm, w[2] * (1 - dt * 6)]; }
        if (hit > 1.1 && f - last > 5) { knocks.push({ at: f / HZ, hard: Math.min(1, hit / 9) }); last = f; }
      }
      rest = Math.hypot(...v) < 0.35 && Math.hypot(...w) < 0.9 ? rest + 1 : 0;
    }
    // Lying flat? Then the up direction is one of the cube's own. If it leans on an edge, throw again.
    const up: V = [m[6], m[7], m[8]], flat = Math.max(...up.map(Math.abs)); if ((rest < 5 || flat < 0.985) && tries < 24) continue;
    const top = up.map(a => (Math.abs(a) === flat ? Math.sign(a) : 0)) as V, pips = relabel(top, value), end = poses[poses.length - 1];
    // It rolls where it wants; the way there is bent in the air so that it stops in the middle.
    const n = poses.length, dx = to[0] - end.x, dy = to[1] - end.y, first = Math.max(8, Math.round((knocks[0]?.at ?? air) * HZ)); void far;
    return { hz: HZ, knocks, poses: poses.map((q, i) => { const s = Math.min(1, i / first), k = s, left = Math.min(1, (n - 1 - i) / 10); return { x: from[0] * (1 - k) + (q.x + dx) * k, y: from[1] * (1 - k) + (q.y + dy) * k, z: Math.max(q.z, HALF * (1 - left)) , m: mul(q.m, pips) }; }) };
  }
}
