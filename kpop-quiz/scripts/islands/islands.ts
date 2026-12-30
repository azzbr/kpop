// The six islands of the "Islands" look, and what moves between them. y = 0 is the sea, +z is the front.
// Our own shapes, written as distance functions (scripts/ludo/sculpt.ts); nothing here ships to the browser.
import { any, ball, block, both, carve, clamp, cone, curve, egg, melt, move, patch, post, ring, rod, tilt, twin, vine } from '../ludo/sculpt';
import type { Part, Sdf, V } from '../ludo/sculpt';
import { blend, crystals, die, fence, flower, mushroom, palm, pine, put, rock, snowman, tree } from '../ludo/places';
import { ease, hills, noise } from '../../src/components/games/ludo/three/hills';
import { SPOT, reach } from '../../src/looks/islands/three/shore';
import type { Isle } from '../../src/looks/islands/three/shore';

const box = (lo: V, hi: V) => ({ lo, hi });
const { abs, atan2, cos, floor, hypot, max, min, sin, PI } = Math;
/** Around the upright axis: the shape n times. */
const around = (n: number, f: (i: number, a: number) => Sdf) => any(...Array.from({ length: n }, (_, i) => f(i, (i / n) * PI * 2)));

// ── the ground ──
interface Ground { /** The green (or snowy) land: how high it is above the beach. */ top: number; hill?: (x: number, z: number) => number; land: [string, string]; sand?: [string, string]; /** Where people walk: < 0 on the path. */ path?: Sdf; walk?: [string, string]; /** How much beach there is, 0–1. */ beach?: number; rough?: number }
function ground(isle: Isle, g: Ground): Part {
  const sand = g.sand ?? ['#e3b26a', '#f8d594'], walk = g.walk ?? ['#e6c08a', '#f7dcae'], beach = g.beach ?? 0.2;
  // 0 at the water's edge, 1 where the beach ends and the land begins.
  const part = (x: number, z: number) => { const t = hypot(x, z) / reach(isle, atan2(z, x)); return { t, k: ease(1 - beach + 0.03, 1 - beach - 0.03, t + 0.045 * (noise(x * 2.3 + 9, z * 2.3) - 0.5)) }; };
  const flat = (x: number, z: number) => 1 - ease(0.38, 0.75, hypot(x - SPOT[0], z - SPOT[1]));
  const H = (x: number, z: number) => {
    const { t, k } = part(x, z), shore = 0.2 - 0.62 * ease(0.72, 1.12, t), way = g.path ? ease(0.05, -0.05, g.path(x, 0, z)) : 0;
    const up = g.top * (1 - 0.35 * way) + (g.hill?.(x, z) ?? 0) * (1 - way) * (1 - flat(x, z)) + 0.05 * hills(x * 1.7, z * 1.7);
    return shore * (1 - k) + (0.14 + up) * k + 0.012 * sin((t * 40 + noise(x * 3, z * 3) * 5)) * (1 - k);
  };
  return {
    f: (x, y, z) => max((y - H(x, z)) * 0.62, -0.42 - y), color: g.land[0], rough: g.rough ?? 0.86, grain: 1, ...box([-3.1, -0.44, -3.1], [3.1, 1.5, 3.1]), cell: 0.046,
    paint: (x, y, z, n) => {
      const { t, k } = part(x, z), way = g.path ? g.path(x, 0, z) : 1, wet = ease(0.92, 1.0, t);
      if (k > 0.55 && n[1] > 0.55) { if (way < 0.02) return blend(walk[0], walk[1], clamp(hills(x * 7, z * 7) * 1.1)); return blend(g.land[0], g.land[1], clamp(hills(x * 3.1 + 2, z * 3.1) * 1.35 - 0.2)); }
      if (k > 0.12 && n[1] <= 0.75) return blend('#b98a55', '#d8a970', clamp(noise(x * 9, y * 22 + z * 9))); // the earth under the grass
      return blend(blend(sand[0], sand[1], clamp(hills(x * 6, z * 6) * 1.1)), '#c99b63', wet * 0.75);
    },
  };
}
const disc = (x0: number, z0: number, r: number): Sdf => (x, _y, z) => hypot(x - x0, z - z0) - r + 0.05 * (noise(x * 4, z * 4) - 0.5);
const lane = (pts: [number, number][], w: number): Sdf => { const v = vine(pts.map(([x, z]) => [x, 0, z] as V), w); return (x, _y, z) => v(x, 0, z) + 0.05 * (noise(x * 4 + 3, z * 4) - 0.5); };

/** Trees whose leaves have any colour. */
const bush = (dark: string, light: string): Part[] => [
  { f: melt(0.05, rod([0, -0.1, 0], [0.02, 0.55, 0], 0.1, 0.065), rod([0, 0.36, 0], [0.16, 0.62, 0.04], 0.045, 0.03)), color: '#8a5a36', rough: 0.88, grain: 1, ...box([-0.14, -0.12, -0.14], [0.24, 0.7, 0.14]) },
  { f: (x, y, z) => (melt(0.07, ball(0, 0.94, 0, 0.35), ball(-0.27, 0.8, 0.05, 0.24), ball(0.29, 0.8, 0.02, 0.23), ball(0.02, 0.8, 0.24, 0.23), ball(0.08, 1.17, -0.02, 0.22))(x, y, z) - 0.05 * (noise(x * 13 + 7, z * 13 + y * 11) - 0.5) - 0.03 * (noise(x * 26, y * 26 + z * 22) - 0.5)) * 0.72, color: light, paint: (x, y, z) => blend(dark, light, clamp(noise(x * 13 + 7, z * 13 + y * 11) * 0.75 + (y - 0.6) * 0.55)), rough: 0.85, grain: 1, ...box([-0.58, 0.5, -0.42], [0.6, 1.46, 0.56]), cell: 0.026 },
];

/** Cuts a part into two along stripes, so the line between the colours is sharp. `edge` < 0 where the first colour is. */
const striped = (p: Part, edge: Sdf, a: string, b: string): Part[] => [{ ...p, color: a, paint: undefined, f: (x, y, z) => max(p.f(x, y, z), edge(x, y, z)) }, { ...p, color: b, paint: undefined, f: (x, y, z) => max(p.f(x, y, z), -edge(x, y, z)) }];
/** Stripes round the upright axis, n of each colour. */
const wedges = (n: number, turn = 0): Sdf => (x, _y, z) => sin(atan2(z, x) * n + turn) * hypot(x, z) * 0.9 / n;
const bands = (from: number, wide: number): Sdf => (_x, y) => { const q = ((y - from) / wide / 2) % 1, t = q < 0 ? q + 1 : q; return (abs(t - 0.5) - 0.25) * wide * 2; };

// ── Arcade Harbour ──
const lighthouse: Part[] = [
  ...striped({ f: cone(0, 0, 0, 1.5, 0.36, 0.21, 0.02), color: '#ffffff', rough: 0.22, grain: 0.2, ...box([-0.42, -0.05, -0.42], [0.42, 1.54, 0.42]) }, bands(0.0, 0.3), '#ff4038', '#fffaf2'),
  { f: any(post(0, 1.54, 0, 0.32, 0.035, 0.015), post(0, 0.03, 0, 0.44, 0.07, 0.03)), color: '#26436b', rough: 0.35, ...box([-0.48, -0.06, -0.48], [0.48, 1.6, 0.48]) },
  { f: any(around(10, (_i, a) => rod([cos(a) * 0.285, 1.56, sin(a) * 0.285], [cos(a) * 0.285, 1.7, sin(a) * 0.285], 0.011)), ring(0, 1.7, 0, 0.285, 0.015)), color: '#ffcf4a', rough: 0.25, metal: 0.8, ...box([-0.32, 1.54, -0.32], [0.32, 1.73, 0.32]), cell: 0.013 },
  { f: post(0, 1.72, 0, 0.17, 0.16, 0.02), color: '#fff0b0', rough: 0.2, glow: 0.85, ...box([-0.2, 1.54, -0.2], [0.2, 1.9, 0.2]) },
  { f: any(around(6, (_i, a) => rod([cos(a) * 0.175, 1.56, sin(a) * 0.175], [cos(a) * 0.175, 1.9, sin(a) * 0.175], 0.014))), color: '#26436b', rough: 0.3, ...box([-0.2, 1.54, -0.2], [0.2, 1.92, 0.2]), cell: 0.013 },
  { f: any(cone(0, 1.88, 0, 2.14, 0.24, 0.03, 0.015), ball(0, 2.18, 0, 0.045)), color: '#ff4b43', rough: 0.22, ...box([-0.28, 1.84, -0.28], [0.28, 2.24, 0.28]) },
  { f: any(both(block(0, 0.24, 0.33, 0.1, 0.18, 0.06, 0.04)), block(0, 0.86, 0.26, 0.055, 0.075, 0.05, 0.03)), color: '#26436b', rough: 0.4, ...box([-0.12, 0.04, 0.2], [0.12, 0.96, 0.42]), cell: 0.014 },
];
const joystick: Part[] = [
  { f: (x, y, z) => tilt(block(0, 0.2, 0, 0.62, 0.17, 0.44, 0.07), [0, 0.2, 0], 0.16, 0)(x, y, z), color: '#3d46d8', rough: 0.16, grain: 0.1, ...box([-0.68, -0.08, -0.55], [0.68, 0.52, 0.55]) },
  { f: (x, y, z) => patch(tilt(block(0, 0.2, 0, 0.62, 0.17, 0.44, 0.07), [0, 0.2, 0], 0.16, 0), (a, b, c) => abs(block(0, 0.2, 0, 0.5, 0.6, 0.33, 0.06)(a, b, c)) - 0.014, 0.008)(x, y, z), color: '#ffcf4a', rough: 0.25, metal: 0.7, ...box([-0.58, 0.2, -0.46], [0.58, 0.52, 0.46]), cell: 0.013 },
  { f: any(post(-0.22, 0.4, -0.04, 0.16, 0.035, 0.02), rod([-0.22, 0.38, -0.04], [-0.3, 0.78, 0.0], 0.038)), color: '#e9edf7', rough: 0.2, metal: 0.6, ...box([-0.42, 0.32, -0.24], [-0.02, 0.84, 0.16]), cell: 0.016 },
  { f: ball(-0.31, 0.86, 0.0, 0.155), color: '#ff3b3b', rough: 0.08, ...box([-0.48, 0.68, -0.17], [-0.14, 1.04, 0.17]), cell: 0.016 },
  ...([[0.1, 0.08, '#ffc31f'], [0.34, 0.02, '#36c46a'], [0.14, -0.18, '#ff5fa8'], [0.38, -0.22, '#35b5ff']] as [number, number, string][]).map(([x, z, c]): Part => ({ f: egg(x, 0.385 - z * 0.16, z, 0.088, 0.055, 0.088), color: c, rough: 0.1, glow: 0.12, ...box([x - 0.1, 0.3, z - 0.1], [x + 0.1, 0.5, z + 0.1]), cell: 0.013 })),
];
const planks = (len: number): Part[] => [
  { f: (x, y, z) => { const i = Math.round(z / 0.2), q = z - i * 0.2, s = noise(i * 3.7, 1); return max(block(0.03 * (s - 0.5), 0.3 + 0.012 * (s - 0.5), 0, 0.44 + 0.03 * s, 0.03, 0.086, 0.012)(x, y, q), z - len, -z - 0.1); }, color: '#c98a4e', paint: (x, y, z) => blend('#a8693a', '#e0a76a', clamp(noise(Math.round(z / 0.2) * 3.3, 4) * 0.8 + noise(x * 3, z * 40) * 0.35)), rough: 0.72, grain: 1, ...box([-0.5, 0.24, -0.12], [0.5, 0.36, len + 0.02]), cell: 0.018 },
  { f: any(...Array.from({ length: Math.ceil(len / 0.62) }, (_, i) => twin(rod([0.44, -0.4, 0.2 + i * 0.62], [0.44, 0.52, 0.2 + i * 0.62], 0.055)))), color: '#8a5733', rough: 0.8, grain: 1, ...box([-0.52, -0.42, 0.1], [0.52, 0.58, len + 0.1]), cell: 0.02 },
  { f: any(...Array.from({ length: Math.ceil(len / 0.62) }, (_, i) => twin(ball(0.44, 0.545, 0.2 + i * 0.62, 0.064)))), color: '#fff5e4', rough: 0.4, ...box([-0.52, 0.46, 0.1], [0.52, 0.62, len + 0.1]), cell: 0.018 },
];
/** The feet the big wheel stands on; the wheel itself turns and is a model of its own. */
const wheelFeet: Part[] = [
  { f: twin(any(...[-0.17, 0.17].map(z => rod([0.52, -0.1, z * 1.5], [0.03, 1.28, z], 0.045, 0.038)), rod([0.3, 0.52, -0.23], [0.3, 0.52, 0.23], 0.026))), color: '#fffaf0', rough: 0.2, ...box([-0.6, -0.12, -0.34], [0.6, 1.36, 0.34]) },
  { f: any(rod([0, 1.28, -0.26], [0, 1.28, 0.26], 0.07), block(0, 0.02, 0, 0.72, 0.09, 0.42, 0.04)), color: '#ffb21f', rough: 0.25, ...box([-0.76, -0.1, -0.46], [0.76, 1.38, 0.46]) },
];
const kiosk: Part[] = [
  { f: block(0, 0.24, 0, 0.32, 0.3, 0.24, 0.03), color: '#fff3dc', rough: 0.35, ...box([-0.36, -0.08, -0.28], [0.36, 0.56, 0.28]) },
  { f: block(0, 0.32, 0.25, 0.23, 0.13, 0.03, 0.01), color: '#ffdf8a', rough: 0.2, glow: 0.5, ...box([-0.26, 0.16, 0.2], [0.26, 0.48, 0.3]), cell: 0.014 },
  ...striped({ f: tilt(block(0, 0.6, 0.06, 0.42, 0.035, 0.38, 0.015), [0, 0.6, 0], 0.32, 0), color: '#ff5f9e', rough: 0.4, ...box([-0.46, 0.4, -0.36], [0.46, 0.78, 0.5]), cell: 0.018 }, x => sin(x * PI / 0.12) * 0.03, '#ff5f9e', '#ffffff'),
];

// ── Puzzle Peak ──
const PEAK: V = [-0.42, 0.1, -0.72];
const mountain = (): Part[] => {
  const rockOf: Sdf = (x, y, z) => { const a = atan2(z, x), r = hypot(x, z), h = 2.15, t = clamp(y / h), R = 1.42 * (1 - t) ** 1.25 + 0.06, edges = 0.11 * abs(sin(a * 2.5 + 0.7 * sin(y * 2.4))) + 0.05 * abs(sin(a * 6 + y * 3)) + 0.05 * (noise(a * 3 + 7, y * 5) - 0.5); return max((r - R + edges * (1 - t * 0.6)) * 0.55, y - h, -y - 0.2); };
  const side: Sdf = (x, y, z) => { const a = atan2(z, x), r = hypot(x - 1.0, z - 0.05), h = 1.12, t = clamp(y / h), R = 0.72 * (1 - t) ** 1.2 + 0.05; return max((r - R + 0.09 * abs(sin(a * 5 + y * 3))) * 0.55, y - h, -y - 0.2); };
  const all = melt(0.14, rockOf, side), cave = any(rod([-0.05, 0.12, 0.7], [-0.05, 0.12, 2], 0.3), ball(-0.05, 0.2, 0.72, 0.34)), f = carve(all, cave, 0.05);
  const snowLine = (x: number, z: number) => 1.08 + 0.16 * sin(atan2(z, x) * 5) + 0.12 * (noise(x * 5, z * 5) - 0.5), low = (x: number) => 0.78 + 0.06 * sin(x * 20);
  return [
    { f, color: '#7f8fb8', paint: (x, y, z, n) => blend(blend('#56679a', '#9fb0d6', clamp(noise(x * 5 + 3, y * 7 + z * 4) * 0.8 + n[1] * 0.35)), '#c8d5f2', clamp(y - 1) * 0.4), rough: 0.88, grain: 1, ...box([-1.55, -0.15, -1.5], [1.75, 2.2, 1.5]), cell: 0.034 },
    { f: (x, y, z) => max(all(x, y, z) - 0.05 - 0.02 * noise(x * 6, z * 6), hypot(x - 1, z) < 0.6 ? low(x) - y : snowLine(x, z) - y) * 0.8, color: '#ffffff', rough: 0.5, grain: 0.7, ...box([-0.95, 0.7, -0.95], [1.5, 2.26, 0.95]), cell: 0.03 },
    { f: both(cave, (x, y, z) => all(x, y, z) + 0.34), color: '#2c2f6b', rough: 0.9, glow: 0.05, ...box([-0.5, -0.1, 0.2], [0.4, 0.62, 1.2]) },
  ];
};
/** A piece of a jigsaw, standing up: knobs on two sides, a hollow in the others. */
const jigsaw = (color: string): Part => ({
  f: (x, y, z) => { const d2 = (a: number, b: number) => { const q = [abs(a) - 0.3, abs(b) - 0.3], sq = hypot(max(q[0], 0), max(q[1], 0)) + min(max(q[0], q[1]), 0) - 0.05, knob = min(hypot(a, b - 0.44) - 0.125, hypot(a - 0.44, b) - 0.125), hole = min(hypot(a, b + 0.27) - 0.125, hypot(a + 0.27, b) - 0.125); const s = max(min(sq, knob) - 0.02 * 0, -hole); return s; }; const e = max(d2(x, y - 0.36) + 0.04, 0), w = max(abs(z) - 0.1 + 0.04, 0), inn = min(max(d2(x, y - 0.36) + 0.04, abs(z) - 0.06), 0); return (hypot(e, w) + inn - 0.04) * 0.9; },
  color, rough: 0.13, grain: 0.12, ...box([-0.42, -0.06, -0.14], [0.64, 0.98, 0.14]), cell: 0.017,
});

// ── Quiz Observatory ──
const observatory: Part[] = [
  { f: any(post(0, 0.38, 0, 0.88, 0.46, 0.04), around(12, (_i, a) => post(cos(a) * 0.88, 0.38, sin(a) * 0.88, 0.06, 0.44, 0.02))), color: '#fff4e2', rough: 0.4, grain: 0.3, ...box([-0.98, -0.1, -0.98], [0.98, 0.86, 0.98]), cell: 0.026 },
  { f: any(post(0, 0.86, 0, 0.98, 0.05, 0.02), post(0, 0.0, 0, 1.06, 0.08, 0.03)), color: '#ffc64a', rough: 0.22, metal: 0.85, ...box([-1.1, -0.1, -1.1], [1.1, 0.93, 1.1]), cell: 0.026 },
  { f: (x, y, z) => { const a = atan2(z, x), r = hypot(x, y - 0.88, z), slit = max(abs(x * 0.94 - z * 0.34) - 0.17, -(z * 0.94 + x * 0.34) - 0.1, 0.94 - y); return max(r - 0.88 - 0.012 * ease(0.93, 1, abs(cos(a * 6))), 0.88 - y, -(r - 0.82), -slit) * 0.8; }, color: '#6a4bff', paint: (x, y, z) => blend('#5232e0', '#8f78ff', clamp(0.25 + 0.5 * (y - 0.88) + 0.35 * noise(x * 3, z * 3))), rough: 0.16, grain: 0.1, ...box([-0.92, 0.85, -0.92], [0.92, 1.82, 0.92]), cell: 0.026 },
  { f: any(rod([0.1, 1.2, 0.2], [0.42, 1.88, 0.96], 0.15, 0.19), rod([0.42, 1.88, 0.96], [0.45, 1.945, 1.03], 0.225, 0.225)), color: '#fff8ea', rough: 0.18, ...box([-0.1, 1.0, 0], [0.72, 2.2, 1.3]), cell: 0.024 },
  { f: any(rod([0.33, 1.7, 0.745], [0.35, 1.74, 0.79], 0.192, 0.192), rod([0.2, 1.42, 0.44], [0.22, 1.46, 0.49], 0.172, 0.172)), color: '#ffc64a', rough: 0.2, metal: 0.9, ...box([0, 1.2, 0.2], [0.6, 1.98, 1.02]), cell: 0.018 },
  { f: any(block(0, 0.26, 0.86, 0.17, 0.3, 0.1, 0.04), rod([0, 0.52, 0.84], [0, 0.52, 0.97], 0.17)), color: '#4a34a8', rough: 0.35, ...box([-0.22, -0.06, 0.7], [0.22, 0.74, 1.0]), cell: 0.02 },
  { f: around(5, i => { const a = [0.55, 1.05, 2.1, 2.6, 3.6][i]; return any(block(0, 0, 0, 0, 0, 0), (x: number, y: number, z: number) => { const u = x * cos(a) + z * sin(a), w = -x * sin(a) + z * cos(a); return max(hypot(max(abs(w) - 0.05, 0), max(abs(y - 0.5) - 0.12, 0)) - 0.05, abs(u - 0.885) - 0.02); }); }), color: '#ffe38a', rough: 0.2, glow: 0.7, ...box([-0.96, 0.26, -0.96], [0.96, 0.74, 0.96]), cell: 0.02 },
];
const question: Part[] = [
  { f: any(vine([...curve([-0.24, 0.98, 0], [-0.24, 1.32, 0], [0.04, 1.3, 0]), ...curve([0.04, 1.3, 0], [0.36, 1.26, 0], [0.25, 0.94, 0]), ...curve([0.25, 0.94, 0], [0.16, 0.8, 0], [0.03, 0.72, 0]), [0.02, 0.56, 0]], 0.095, 0.09), ball(0.02, 0.33, 0, 0.115)), color: '#ffbe2e', rough: 0.15, metal: 0.75, ...box([-0.38, 0.18, -0.15], [0.42, 1.44, 0.15]), cell: 0.018 },
  { f: any(post(0.02, 0.08, 0, 0.27, 0.13, 0.03), post(0.02, 0.0, 0, 0.36, 0.07, 0.03)), color: '#7b5cff', rough: 0.25, ...box([-0.38, -0.1, -0.4], [0.42, 0.24, 0.4]), cell: 0.02 },
];
const books: Part[] = ([['#ff5b4d', 0.08, 0.1, 0.36], ['#2fb765', 0.24, -0.25, 0.32], ['#3d8bff', 0.4, 0.3, 0.29]] as [string, number, number, number][]).flatMap(([c, y, ry, w]) => {
  const hard: Sdf = (x, a, z) => max(block(0, 0, 0, w, 0.08, w * 0.74, 0.02)(x, a, z), -block(0.03, 0, 0, w, 0.056, w * 0.8, 0)(x, a, z));
  return [{ f: move(hard, 0, y, 0, 1, ry), color: c, rough: 0.3, ...box([-0.48, y - 0.1, -0.48], [0.48, y + 0.1, 0.48]), cell: 0.014 }, { f: move((x, a, z) => block(0.01, 0, 0, w - 0.03, 0.054, w * 0.7, 0.005)(x, a, z) + 0.004 * abs(sin(a * 160)), 0, y, 0, 1, ry), color: '#fff6e2', rough: 0.85, ...box([-0.46, y - 0.07, -0.46], [0.46, y + 0.07, 0.46]), cell: 0.013 }] as Part[];
});

// ── Party Square ──
const tent = (color: string, other: string): Part[] => {
  const folds = (a: number) => 0.035 * abs(cos(a * 8)), roof: Sdf = (x, y, z) => { const a = atan2(z, x), r = hypot(x, z), t = clamp((y - 0.72) / 0.82), R = 1.06 * (1 - t) ** 1.45 + 0.02; return max((r - R + folds(a) * (1 - t)) * 0.6, 0.7 - y, y - 1.56); }, wall: Sdf = (x, y, z) => { const a = atan2(z, x), r = hypot(x, z); return max((r - 0.9 + folds(a)) * 0.85, abs(y - 0.34) - 0.42); };
  const door: Sdf = (x, y, z) => { const w = 0.27 * (1 - clamp(y / 0.72)) + 0.02; return max(abs(x) - w, -z, y - 0.7); }, stripe = wedges(8);
  return [
    ...striped({ f: roof, color, rough: 0.45, grain: 0.35, ...box([-1.1, 0.68, -1.1], [1.1, 1.6, 1.1]), cell: 0.026 }, stripe, color, other),
    ...striped({ f: carve(wall, door, 0.02), color: other, rough: 0.5, grain: 0.35, ...box([-0.94, -0.1, -0.94], [0.94, 0.78, 0.94]), cell: 0.026 }, stripe, color, other),
    { f: both(wall, (x, y, z) => door(x, y, z) - 0.05, (x, y, z) => hypot(x, z) - 0.72), color: '#4b1746', rough: 0.95, ...box([-0.4, -0.08, 0.1], [0.4, 0.78, 0.8]) },
    { f: (x, y, z) => { const a = atan2(z, x), r = hypot(x, z), R = 1.06, d = 0.075 * abs(sin(a * 8)); return max(abs(r - R + 0.02) - 0.02, abs(y - 0.7 + d * 0.5) - 0.05 - d * 0.6) * 0.7; }, color: '#ffc64a', rough: 0.35, ...box([-1.1, 0.55, -1.1], [1.1, 0.8, 1.1]), cell: 0.022 },
    { f: any(rod([0, 1.5, 0], [0, 1.96, 0], 0.02), ball(0, 1.98, 0, 0.045)), color: '#ffc64a', rough: 0.2, metal: 0.8, ...box([-0.06, 1.46, -0.06], [0.06, 2.04, 0.06]), cell: 0.014 },
    { f: (x, y, z) => max(abs(z - 0.03 * sin(x * 16)) - 0.012, x - 0.38 + abs(y - 1.83) * 2.6, -x) * 0.7, color, rough: 0.5, ...box([-0.01, 1.68, -0.06], [0.4, 1.98, 0.06]), cell: 0.0115 },
  ];
};
const LAMPS = ['#ff5f7e', '#ffd34d', '#5fe08a', '#5fb7ff', '#c79bff'];
/** Two poles with a line of lamps between them, along x. */
const lamps = (w: number): Part[] => {
  const pts = curve([-w, 1.02, 0], [0, 0.56, 0], [w, 1.02, 0], 12), bulbs = [1, 3, 5, 7, 9, 11].map(i => pts[i]);
  return [{ f: twin(any(rod([w, -0.1, 0], [w, 1.06, 0], 0.035, 0.028), ball(w, 1.09, 0, 0.055))), color: '#fff6e6', rough: 0.3, ...box([-w - 0.07, -0.12, -0.07], [w + 0.07, 1.16, 0.07]), cell: 0.018 }, { f: vine(pts, 0.0125), color: '#4c2c52', rough: 0.8, ...box([-w, 0.74, -0.03], [w, 1.06, 0.03]), cell: 0.011 },
    ...bulbs.map(([x, y], i): Part => ({ f: egg(x, y - 0.075, 0, 0.055, 0.07, 0.055), color: LAMPS[i % 5], rough: 0.15, glow: 0.8, ...box([x - 0.07, y - 0.16, -0.07], [x + 0.07, y + 0.01, 0.07]), cell: 0.013 }))];
};
const balloons: Part[] = ([[-0.2, 1.22, 0.02, '#ff4b5f'], [0.18, 1.34, -0.05, '#3da0ff'], [0.02, 1.08, 0.2, '#ffc31f'], [0.0, 1.55, 0.05, '#9a6bff']] as [number, number, number, string][]).flatMap(([x, y, z, c]) => [
  { f: any(egg(x, y, z, 0.17, 0.205, 0.17), cone(x, y - 0.235, z, y - 0.19, 0.035, 0.008, 0.004)), color: c, rough: 0.07, ...box([x - 0.19, y - 0.25, z - 0.19], [x + 0.19, y + 0.22, z + 0.19]), cell: 0.02 },
  { f: rod([x, y - 0.22, z], [0, 0.0, 0], 0.0085), color: '#fff6e6', rough: 0.6, ...box([min(x, 0) - 0.02, 0, min(z, 0) - 0.02], [max(x, 0) + 0.02, y - 0.2, max(z, 0) + 0.02]), cell: 0.0095 }] as Part[]);
const stage: Part[] = [
  { f: any(post(0, 0.08, 0, 0.66, 0.16, 0.03), post(0, 0.0, 0, 0.78, 0.1, 0.03)), color: '#8b3fe0', rough: 0.3, ...box([-0.82, -0.12, -0.82], [0.82, 0.28, 0.82]), cell: 0.024 },
  { f: (x, y, z) => { const a = atan2(z, x), r = hypot(x, z), R = 0.36 + 0.13 * cos(a * 5 - PI / 2); return max(r - R, abs(y - 0.245) - 0.012) * 0.7; }, color: '#ffd34d', rough: 0.25, glow: 0.35, ...box([-0.52, 0.22, -0.52], [0.52, 0.27, 0.52]), cell: 0.013 },
];

// ── Studio Grove ──
const pot = (color: string): Part[] => [
  { f: carve(post(0, 0.26, 0, 0.3, 0.36, 0.03), post(0, 0.6, 0, 0.255, 0.1, 0.01), 0.01), color: '#eef1f6', rough: 0.18, metal: 0.75, ...box([-0.34, -0.12, -0.34], [0.34, 0.64, 0.34]), cell: 0.022 },
  { f: any(post(0, 0.545, 0, 0.26, 0.025, 0.01), (x, y, z) => { const a = atan2(z, x), r = hypot(x, z), drop = 0.3 + 0.13 * sin(a * 3 + 1) + 0.09 * sin(a * 7); return max(abs(r - 0.29) - 0.035, y - 0.645, 0.62 - drop * 0.75 - y) * 0.7; }), color, rough: 0.08, ...box([-0.36, 0.16, -0.36], [0.36, 0.68, 0.36]), cell: 0.02 },
];
const brush: Part[] = [
  { f: rod([0, 0.36, 0], [0.34, 1.62, -0.1], 0.05, 0.036), color: '#ffb21f', rough: 0.2, ...box([-0.07, 0.3, -0.17], [0.42, 1.68, 0.07]), cell: 0.018 },
  { f: rod([0.005, 0.4, 0], [0.055, 0.6, -0.015], 0.074, 0.07), color: '#dfe6f1', rough: 0.2, metal: 0.9, ...box([-0.09, 0.32, -0.1], [0.14, 0.68, 0.08]), cell: 0.016 },
];
const pencil = (color: string, h: number): Part[] => {
  const hex = (x: number, z: number) => max(...[0, 1, 2].map(k => abs(x * cos((k * PI) / 3) + z * sin((k * PI) / 3)))) - 0.13;
  return [{ f: (x, y, z) => max(hex(x, z), -y - 0.1, y - h) - 0.005, color, rough: 0.2, ...box([-0.17, -0.12, -0.17], [0.17, h + 0.02, 0.17]), cell: 0.018 },
    { f: (x, y, z) => max((hypot(x, z) - 0.145 * (1 - (y - h) / 0.34)) * 0.9, h - y - 0.01, y - h - 0.23, hex(x, z) - 0.004), color: '#ffdcab', rough: 0.7, grain: 0.6, ...box([-0.17, h - 0.02, -0.17], [0.17, h + 0.25, 0.17]), cell: 0.014 },
    { f: cone(0, h + 0.21, 0, h + 0.33, 0.052, 0.008, 0.004), color, rough: 0.3, ...box([-0.07, h + 0.19, -0.07], [0.07, h + 0.36, 0.07]), cell: 0.0105 }];
};
const drum: Part[] = [
  { f: post(0, 0.22, 0, 0.33, 0.24, 0.02), color: '#ff4f7e', rough: 0.2, ...box([-0.37, -0.06, -0.37], [0.37, 0.5, 0.37]), cell: 0.022 },
  { f: any(ring(0, 0.45, 0, 0.335, 0.034), ring(0, 0.03, 0, 0.335, 0.034), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * PI * 2, b = a + PI / 8; return any(rod([cos(a) * 0.345, 0.44, sin(a) * 0.345], [cos(b) * 0.345, 0.05, sin(b) * 0.345], 0.013), rod([cos(b) * 0.345, 0.05, sin(b) * 0.345], [cos(a + PI / 4) * 0.345, 0.44, sin(a + PI / 4) * 0.345], 0.013)); })), color: '#ffd34d', rough: 0.22, metal: 0.7, ...box([-0.4, -0.02, -0.4], [0.4, 0.5, 0.4]), cell: 0.0145 },
  { f: post(0, 0.455, 0, 0.315, 0.02, 0.01), color: '#fffaf0', rough: 0.45, ...box([-0.34, 0.42, -0.34], [0.34, 0.49, 0.34]) },
  { f: any(rod([-0.24, 0.5, 0.14], [0.2, 0.62, -0.12], 0.02), ball(-0.24, 0.51, 0.14, 0.045), rod([0.2, 0.5, 0.18], [0.02, 0.6, -0.26], 0.02), ball(0.2, 0.51, 0.18, 0.045)), color: '#c98a4e', rough: 0.4, ...box([-0.3, 0.44, -0.3], [0.27, 0.68, 0.25]), cell: 0.0145 },
];
const xylophone: Part[] = ['#ff4b43', '#ff9a2e', '#ffd34d', '#4fcf6b', '#35b5ff', '#8f6bff'].map((color, i): Part => ({ f: block(-0.42 + i * 0.17, 0.1, 0, 0.068, 0.028, 0.32 - i * 0.032, 0.02), color, rough: 0.12, ...box([-0.5 + i * 0.17, 0.05, -0.36], [-0.34 + i * 0.17, 0.15, 0.36]), cell: 0.014 })).concat([{ f: any(rod([-0.52, 0.045, 0.2], [0.52, 0.045, 0.1], 0.028), rod([-0.52, 0.045, -0.2], [0.52, 0.045, -0.1], 0.028)), color: '#fff6e6', rough: 0.4, ...box([-0.56, 0, -0.24], [0.56, 0.08, 0.24]), cell: 0.018 }]);

// ── My House ──
const cottage: Part[] = [
  { f: any(block(0, 0.36, 0, 0.72, 0.46, 0.5, 0.03), (x, y, z) => max((abs(x) + (y - 0.8) * 1.05 - 0.7) * 0.7, abs(z) - 0.46, 0.75 - y)), color: '#fff3dd', rough: 0.6, grain: 0.6, ...box([-0.76, -0.12, -0.54], [0.76, 1.5, 0.54]), cell: 0.026 },
  { f: (x, y, z) => { const s = (abs(x) + (y - 0.82) * 1.05 - 0.84) * 0.69, row = (abs(x) * 0.72 - (y - 0.8) * 0.69) / 0.17, i = floor(row), tile = z / 0.17 + (((i % 2) + 2) % 2) * 0.5, lip = 0.024 * (row - i) + 0.014 * abs(cos(tile * PI)); return max(abs(s - 0.03) - 0.045 - lip, abs(z) - 0.62, 0.66 - y) * 0.8; }, color: '#ff6a4d', paint: (x, y, z) => blend('#e8452f', '#ff9068', clamp(noise(floor((abs(x) * 0.72 - (y - 0.8) * 0.69) / 0.17) * 5.1, floor(z / 0.17) * 3.3) * 1.1)), rough: 0.42, grain: 0.3, ...box([-1.06, 0.62, -0.66], [1.06, 1.78, 0.66]), cell: 0.022 },
  { f: any(block(0.4, 1.42, -0.14, 0.11, 0.34, 0.11, 0.015), block(0.4, 1.78, -0.14, 0.15, 0.045, 0.15, 0.015)), color: '#c9735a', rough: 0.8, grain: 1, ...box([0.22, 1.05, -0.32], [0.58, 1.85, 0.04]), cell: 0.02 },
  { f: any(block(0, 0.26, 0.5, 0.17, 0.3, 0.04, 0.02), rod([0, 0.54, 0.47], [0, 0.54, 0.54], 0.17)), color: '#3a9be8', rough: 0.25, ...box([-0.2, -0.06, 0.42], [0.2, 0.74, 0.58]), cell: 0.018 },
  { f: any(ball(0.1, 0.32, 0.555, 0.028), ring(0, 1.02, 0, 0, 0)), color: '#ffc64a', rough: 0.15, metal: 0.9, ...box([0.06, 0.28, 0.52], [0.14, 0.36, 0.6]), cell: 0.0095 },
  { f: any(twin(block(0.45, 0.42, 0.5, 0.13, 0.14, 0.02, 0.01)), rod([0, 1.03, 0.44], [0, 1.03, 0.475], 0.12), twin(block(0.725, 0.42, 0.02, 0.012, 0.14, 0.15, 0.005))), color: '#ffe08a', rough: 0.15, glow: 0.6, ...box([-0.76, 0.26, -0.16], [0.76, 1.18, 0.54]), cell: 0.0165 },
  { f: any(twin(any(block(0.45, 0.42, 0.52, 0.13, 0.012, 0.012), block(0.45, 0.42, 0.52, 0.012, 0.14, 0.012), block(0.45, 0.262, 0.54, 0.17, 0.022, 0.045, 0.01), block(0.45, 0.575, 0.52, 0.16, 0.018, 0.03, 0.008))), ring(0, 0, 0, 0, 0)), color: '#ffffff', rough: 0.35, ...box([-0.64, 0.22, 0.48], [0.64, 0.6, 0.6]), cell: 0.0125 },
  { f: any(...[-1, 1].flatMap(s => [0, 1, 2, 3].map(i => ball(s * (0.36 + i * 0.062), 0.315, 0.565, 0.036)))), color: '#ff5f9e', rough: 0.6, grain: 0.6, ...box([-0.6, 0.26, 0.5], [0.6, 0.37, 0.62]), cell: 0.014 },
  { f: any(block(0, 0.02, 0.68, 0.3, 0.07, 0.16, 0.02)), color: '#d9c3a2', rough: 0.8, grain: 1, ...box([-0.34, -0.08, 0.5], [0.34, 0.12, 0.88]), cell: 0.02 },
];
const mailbox: Part[] = [
  { f: rod([0, -0.1, 0], [0, 0.4, 0], 0.032), color: '#fff6e6', rough: 0.5, ...box([-0.05, -0.12, -0.05], [0.05, 0.42, 0.05]), cell: 0.014 },
  { f: any(both(rod([0, 0.5, -0.16], [0, 0.5, 0.14], 0.115), (_x, _y, z) => abs(z) - 0.17), block(0, 0.45, 0, 0.115, 0.06, 0.17, 0.01)), color: '#ff4b43', rough: 0.18, ...box([-0.14, 0.37, -0.2], [0.14, 0.64, 0.2]), cell: 0.0145 },
  { f: any(rod([0.125, 0.5, 0.02], [0.125, 0.7, 0.02], 0.012), block(0.125, 0.69, -0.03, 0.012, 0.035, 0.05, 0.004)), color: '#ffd34d', rough: 0.3, ...box([0.1, 0.48, -0.1], [0.15, 0.74, 0.05]), cell: 0.0095 },
];

const sprinkle = (list: [number, number, string?][], y = 0.3) => list.flatMap(([x, z, c], i) => put(flower(c ?? '#ffffff'), x, y, z, 0.95 + (i % 3) * 0.12, i));
/** The islands, each lit with everything that stands on it. */
export const ISLANDS: Record<Isle, () => Part[]> = {
  arcade: () => [ground('arcade', { top: 0.12, land: ['#4fb74a', '#a2e063'], path: any(disc(0, 0.62, 0.95), lane([[0.0, 1.4], [0.6, 1.9], [1.35, 1.75]], 0.3)), walk: ['#f0b777', '#ffdcaa'], beach: 0.24 }),
    ...put(wheelFeet, -0.95, 0.27, -0.62, 1.12), ...put(lighthouse, 1.32, 0.25, -0.92, 0.98), ...put(joystick, 0.5, 0.25, 0.3, 0.88, -0.22), ...put(kiosk, -1.62, 0.26, 0.62, 0.86, 0.5),
    ...put(planks(1.5), 1.42, -0.02, 1.62, 1, 0.28), ...put(palm, 0.36, 0.26, -1.62, 0.9, 0.5), ...put(palm, -1.95, 0.22, -0.55, 0.76, 2.2), ...put(palm, 1.98, 0.2, 0.22, 0.66, 1.2), ...put([rock(2)], 0.95, 0.2, -1.9, 0.9), ...put([rock(4)], -1.2, 0.1, 1.8, 0.7), ...sprinkle([[-0.2, -1.35, '#ffd34d'], [0.05, -1.05, '#ffffff'], [1.7, -0.2, '#ff8fb4']], 0.27)],
  puzzle: () => [ground('puzzle', { top: 0.16, land: ['#5aa886', '#a8dfae'], hill: (x, z) => 0.12 * hills(x * 1.3 + 4, z * 1.3), path: lane([[0.05, 1.5], [-0.2, 0.9], [-0.45, 0.35]], 0.24), walk: ['#b9c3dd', '#e3e9f7'], sand: ['#c9c6bd', '#ece5d2'], beach: 0.17 }),
    ...put(mountain(), ...PEAK, 1.02), ...put(crystals, -0.62, 0.22, 0.34, 0.5), ...put(crystals, 0.62, 0.3, 0.72, 0.72, 0.8), ...put(pine, -1.72, 0.26, 0.42, 0.8), ...put(pine, -1.35, 0.26, 1.02, 0.56, 0.8), ...put(pine, 1.72, 0.26, -0.52, 0.72, 1.9), ...put(pine, 1.92, 0.24, 0.08, 0.5, 2.6),
    ...put([jigsaw('#3d8bff')], 1.32, 0.28, 0.82, 0.84, -0.35), ...put([jigsaw('#ffc31f')], 0.92, 0.27, 1.3, 0.5, 0.5), ...put([jigsaw('#ff5b6e')], -0.95, 0.27, 1.38, 0.56, 0.42), ...put(snowman, -1.95, 0.22, -0.32, 0.55, 0.5), ...put([rock(5)], 1.6, 0.16, 1.35, 0.8)],
  quiz: () => [ground('quiz', { top: 0.15, land: ['#5a9e63', '#b5e08a'], hill: (x, z) => 0.06 * hills(x * 1.3 + 8, z * 1.3), path: any(disc(-0.2, -0.55, 1.18), lane([[0.05, 1.5], [0, 0.9], [-0.18, 0.3]], 0.25)), walk: ['#cfc4ee', '#efe9ff'], beach: 0.2 }),
    ...put(observatory, -0.22, 0.26, -0.58, 1.0), ...put(question, 1.38, 0.27, 0.42, 0.92, -0.25), ...put(books, -1.5, 0.25, 0.72, 0.8, 0.3), ...put(bush('#3a8f6a', '#86dca0'), 1.5, 0.25, -0.86, 0.85), ...put(bush('#6b4fc4', '#b9a2ff'), -1.78, 0.25, -0.42, 0.72, 1), ...put(bush('#3a8f6a', '#86dca0'), 1.0, 0.25, -1.52, 0.66, 2),
    ...put([rock(8)], -1.0, 0.15, 1.6, 0.7), ...sprinkle([[-0.75, 1.1, '#c79bff'], [0.8, 0.95, '#ffffff'], [1.0, 1.2, '#ffd34d'], [-1.2, 1.25, '#ffffff'], [1.85, 0.0, '#c79bff'], [-1.9, 0.2, '#ffd34d']], 0.3)],
  party: () => [ground('party', { top: 0.13, land: ['#56b84e', '#b4e86a'], path: any(disc(0.1, 0.55, 0.92), lane([[0.05, 1.5], [0.05, 0.9]], 0.3), lane([[0.1, 0.5], [-0.6, -0.1]], 0.3)), walk: ['#ffb3cf', '#ffe3ee'], beach: 0.2 }),
    ...put(tent('#ff4f9a', '#fff7ef'), -0.82, 0.25, -0.62, 1.05, 0.25), ...put(tent('#ffb21f', '#fff7ef'), 1.22, 0.25, -0.92, 0.7, -0.3), ...put(stage, 0.42, 0.24, 0.42, 0.78), ...put(lamps(0.95), 0.35, 0.24, -0.18, 1.02, -0.1), ...put(balloons, -1.62, 0.24, 0.68, 0.92), ...put(die(), 1.62, 0.47, 0.5, 0.46, 0.5),
    ...put([rock(9)], 1.75, 0.12, 1.15, 0.6), ...sprinkle([[-0.95, 1.2, '#ff8fb4'], [-0.7, 1.4, '#ffffff'], [1.2, 1.25, '#ffd34d'], [2.0, -0.1, '#ff8fb4'], [-1.95, -0.1, '#ffffff'], [0.4, -1.6, '#ffd34d'], [0.1, -1.45, '#ff8fb4']], 0.28)],
  create: () => [ground('create', { top: 0.14, land: ['#3fa65c', '#96de72'], hill: (x, z) => 0.07 * hills(x * 1.2 + 2, z * 1.2 + 6), path: any(lane([[0.05, 1.5], [0.25, 0.7], [-0.15, 0.0]], 0.24), disc(0.0, 0.1, 0.62)), beach: 0.18 }),
    ...put(pot('#ff4b6e'), -0.72, 0.27, -0.12, 1.08), ...put(brush, -0.72, 0.29, -0.16, 1.05), ...put(pot('#ffc31f'), 0.02, 0.27, -0.62, 1.12, 1), ...put(pot('#2fa8ff'), 0.62, 0.27, -0.12, 0.9, 2), ...put(pencil('#ff7a2e', 1.25), 1.38, 0.24, -0.62, 1.02, 0.3), ...put(pencil('#35b5ff', 0.9), 1.72, 0.24, -0.22, 0.95, 0.8), ...put(pencil('#9a6bff', 0.62), 1.32, 0.24, -0.08, 0.86, 0.1),
    ...put(bush('#e0568f', '#ffb0cf'), -1.62, 0.26, -0.72, 1.02), ...put(bush('#1f9f98', '#7fe6d2'), -0.62, 0.26, -1.52, 0.92, 1), ...put(bush('#e58a1f', '#ffd36b'), 0.62, 0.26, -1.55, 0.8, 2), ...put(drum, 1.22, 0.26, 0.82, 0.86), ...put(xylophone, -1.12, 0.24, 1.02, 0.98, 0.42), ...put(mushroom, -1.95, 0.24, 0.25, 0.9), ...sprinkle([[0.75, 1.35, '#ff8fb4'], [-0.5, 1.45, '#ffd34d'], [1.8, 0.35, '#c79bff'], [-1.7, 0.55, '#ffffff']], 0.29)],
  me: () => [ground('me', { top: 0.14, land: ['#4fae4a', '#a9e26b'], hill: (x, z) => 0.05 * hills(x * 1.2 + 5, z * 1.2 + 3), path: lane([[0.05, 1.55], [0.0, 1.1], [-0.22, 0.7], [-0.28, 0.2]], 0.2), beach: 0.19 }),
    ...put(cottage, -0.3, 0.27, -0.5, 1.02, 0.12), ...put(tree('#ff4a4a'), 1.42, 0.25, -0.55, 1.05), ...put(tree('#ffb02e'), -1.72, 0.25, -0.62, 0.78, 0.8), ...put(mailbox, 0.58, 0.25, 1.02, 0.95, -0.4), ...put(fence, 1.28, 0.27, 0.62, 0.78, 0.35), ...put(fence, -1.42, 0.27, 0.72, 0.78, -0.42), ...put(mushroom, 1.92, 0.22, 0.25, 0.8), ...put([rock(3)], -0.9, 0.13, 1.72, 0.6),
    ...sprinkle([[0.95, 0.95, '#ff8fb4'], [1.2, 1.12, '#ffffff'], [1.5, 0.95, '#ffd34d'], [-0.85, 1.05, '#c79bff'], [-1.1, 1.22, '#ff8fb4'], [-1.4, 1.05, '#ffffff'], [0.55, 0.4, '#ffd34d'], [0.75, 0.15, '#ff8fb4'], [-1.55, 0.1, '#ffffff'], [0.7, -1.5, '#c79bff'], [0.35, -1.65, '#ffffff']], 0.29)],
};

// ── what moves ──
export const MOVERS: Record<string, () => Part[]> = {
  /** The big wheel, turning round z; its cabins are models of their own so they stay upright. */
  wheel: () => [
    { f: (x, y, z) => { const one = (r: number, t: number) => hypot(hypot(x, y) - r, abs(z) - 0.17) - t; return min(one(0.94, 0.034), one(0.62, 0.022)); }, color: '#ff4f6e', rough: 0.2, ...box([-1.0, -1.0, -0.22], [1.0, 1.0, 0.22]), cell: 0.022 },
    { f: around(8, (_i, a) => (x, y, z) => min(rod([0, 0, 0.17], [cos(a) * 0.94, sin(a) * 0.94, 0.17], 0.02)(x, y, abs(z)), rod([cos(a) * 0.94, sin(a) * 0.94, -0.17], [cos(a) * 0.94, sin(a) * 0.94, 0.17], 0.018)(x, y, z))), color: '#fff8ec', rough: 0.25, ...box([-0.98, -0.98, -0.21], [0.98, 0.98, 0.21]), cell: 0.02 },
    { f: any((x, y, z) => max(hypot(x, y) - 0.15, abs(z) - 0.22)), color: '#ffb21f', rough: 0.2, metal: 0.4, ...box([-0.17, -0.17, -0.24], [0.17, 0.17, 0.24]) },
    ...LAMPS.map((color, k): Part => ({ f: any(...Array.from({ length: 24 }, (_, i) => i).filter(i => i % 5 === k).map(i => ball(cos((i / 24) * PI * 2 + 0.13) * 0.94, sin((i / 24) * PI * 2 + 0.13) * 0.94, 0.215, 0.03))), color, rough: 0.2, glow: 0.8, ...box([-0.98, -0.98, 0.17], [0.98, 0.98, 0.26]), cell: 0.014 })),
  ],
  cabin: () => [{ f: carve(both(egg(0, -0.16, 0, 0.15, 0.14, 0.15), (_x, y) => y + 0.13), egg(0, -0.1, 0, 0.125, 0.12, 0.125), 0.01), color: '#ffffff', coat: 1, rough: 0.15, ...box([-0.17, -0.32, -0.17], [0.17, -0.1, 0.17]), cell: 0.014 }, { f: both(egg(0, -0.02, 0, 0.17, 0.07, 0.17), (_x, y) => -y - 0.02), color: '#ffffff', coat: 1, rough: 0.15, ...box([-0.18, -0.04, -0.18], [0.18, 0.07, 0.18]), cell: 0.014 }, { f: twin(rod([0.12, -0.16, 0], [0.12, 0, 0], 0.011)), color: '#fff8ec', rough: 0.3, ...box([-0.14, -0.18, -0.02], [0.14, 0.02, 0.02]), cell: 0.0095 }],
  /** A little sailing boat, its nose towards +x. */
  boat: () => [
    { f: (x, y, z) => { const t = clamp((x + 0.6) / 1.35), w = 0.27 * Math.sqrt(max(0, 1 - ((x - 0.02) / 0.72) ** 2)) + 0.02 * (1 - t), deep = 0.2 + 0.12 * ((x - 0.0) / 0.7) ** 2, h = clamp((y + 0.16) / 0.36); return max((abs(z) - w * (0.55 + 0.45 * h)) * 0.75, y - 0.02 - deep * 0.6, -y - 0.16, -(max((abs(z) - w * (0.55 + 0.45 * h) + 0.045) * 0.75, 0.03 - y))) ; }, color: '#ff5b4d', paint: (_x, y) => (y > 0.075 ? '#fff6e6' : '#ff5b4d'), rough: 0.2, ...box([-0.76, -0.18, -0.32], [0.78, 0.3, 0.32]), cell: 0.022 },
    { f: rod([0.05, -0.05, 0], [0.05, 1.32, 0], 0.028, 0.02), color: '#c98a4e', rough: 0.6, grain: 1, ...box([0, -0.08, -0.05], [0.1, 1.36, 0.05]), cell: 0.014 },
    { f: (x, y, z) => { const t = clamp((y - 0.3) / 0.96), bow = 0.15 * sin(PI * clamp((0.02 - x) / 0.62)) * (1 - t * 0.6); return max(abs(z - bow) - 0.012, 0.3 - y, x - 0.02, -(x + 0.6 * (1 - t)) ) * 0.72; }, color: '#ffffff', paint: (_x, y) => (floor((y - 0.3) / 0.19) % 2 ? '#ffc64a' : '#fffaf0'), rough: 0.6, grain: 0.4, ...box([-0.62, 0.28, -0.03], [0.04, 1.28, 0.2]), cell: 0.0115 },
    { f: (x, y, z) => max(abs(z - 0.01 * sin(x * 30)) - 0.0115, 0.07 - x, (x - 0.05) * 2.2 + abs(y - 1.27) * 4 - 0.5) * 0.4, color: '#35b5ff', rough: 0.5, ...box([0.05, 1.14, -0.04], [0.3, 1.4, 0.04]), cell: 0.0105 },
  ],
  /** A cloud without a face, for the sky. */
  puff: () => [{ f: (x, y, z) => max(melt(0.16, ball(-0.62, 0.2, 0, 0.34), ball(0.6, 0.18, 0.02, 0.32), ball(0.02, 0.36, -0.03, 0.5), ball(-0.28, 0.4, 0.12, 0.36), ball(0.34, 0.36, 0.1, 0.34), ball(0.1, 0.12, 0.26, 0.3), ball(-0.95, 0.1, -0.02, 0.2), ball(0.96, 0.08, 0, 0.18))(x, y, z) - 0.02 * noise(x * 7, z * 7 + y * 6), -y - 0.02), color: '#ffffff', rough: 0.9, grain: 0.4, ...box([-1.2, -0.06, -0.6], [1.2, 0.96, 0.66]), cell: 0.04 }],
  /** A small whale, swimming towards +x. */
  whale: () => {
    const body: Sdf = melt(0.16, egg(0, 0, 0, 0.72, 0.46, 0.48), rod([-0.5, 0.02, 0], [-1.05, 0.3, 0], 0.24, 0.08));
    return [{ f: melt(0.05, body, egg(-1.2, 0.42, 0.17, 0.16, 0.045, 0.2), egg(-1.2, 0.42, -0.17, 0.16, 0.045, 0.2), egg(0.1, -0.16, 0.5, 0.17, 0.045, 0.2), egg(0.1, -0.16, -0.5, 0.17, 0.045, 0.2)), color: '#3a86d8', paint: (x, y, z) => blend('#2f6fc4', '#58a8f0', clamp(0.5 + y + 0.2 * noise(x * 5, z * 5))), rough: 0.18, ...box([-1.4, -0.5, -0.74], [0.76, 0.6, 0.74]), cell: 0.03 },
      { f: patch(body, (x, y) => y + 0.14 - 0.1 * x + 0.012 * sin(x * 46), 0.012), color: '#eaf6ff', rough: 0.3, ...box([-0.75, -0.5, -0.5], [0.78, 0.05, 0.5]), cell: 0.024 },
      { f: (x, y, z) => ball(0.5, 0.07, 0.345, 0.05)(x, y, abs(z)), color: '#14233f', rough: 0.05, ...box([0.42, 0.0, -0.42], [0.58, 0.14, 0.42]), cell: 0.013 },
      { f: (x, y, z) => ball(0.525, 0.095, 0.385, 0.017)(x, y, abs(z)), color: '#ffffff', rough: 0.1, glow: 0.4, ...box([0.5, 0.07, -0.41], [0.55, 0.12, 0.41]), cell: 0.0075 }];
  },
  /** The raft in front of everything, where a hero is chosen. */
  raft: () => [
    { f: (x, y, z) => { const i = Math.round(x / 0.27), q = x - i * 0.27, s = noise(i * 3.7, 2), far = Math.sqrt(max(0.01, 1.28 - (i * 0.27) ** 2)) + 0.06 * (s - 0.5); return max(hypot(max(abs(q) - 0.1, 0), max(abs(y - 0.12) - 0.055, 0)) - 0.024, abs(z) - far); }, color: '#d79a5c', paint: (x, y, z) => blend('#b87a42', '#f0bd80', clamp(noise(Math.round(x / 0.27) * 3.3, 4) * 0.85 + noise(x * 40, z * 3) * 0.35)), rough: 0.7, grain: 1, ...box([-1.2, 0, -1.2], [1.2, 0.24, 1.2]), cell: 0.022 },
    { f: any(...[-0.62, 0.62].map(z => rod([-0.98, 0.0, z], [0.98, 0.0, z], 0.085)), ring(0, 0.21, 0, 0, 0)), color: '#8a5733', rough: 0.8, grain: 1, ...box([-1.12, -0.14, -0.76], [1.12, 0.1, 0.76]) },
    { f: any(...[-0.62, 0.62].flatMap(z => [-3, -1, 1, 3].map(i => { const w = tilt(ring(0, 0, 0, 0.13, 0.022), [0, 0, 0], 0, PI / 2); return move(w, i * 0.27, 0.1, z); }))), color: '#fff1d6', rough: 0.9, grain: 1, ...box([-0.9, -0.08, -0.8], [0.9, 0.28, 0.8]), cell: 0.014 },
    { f: any(rod([-0.92, 0.1, -0.5], [-0.92, 1.85, -0.5], 0.04, 0.03), ball(-0.92, 1.88, -0.5, 0.06)), color: '#fff6e6', rough: 0.35, ...box([-1.0, 0.06, -0.58], [-0.84, 1.96, -0.42]), cell: 0.016 },
    { f: (x, y, z) => max(abs(z + 0.5 - 0.05 * sin((x + 0.92) * 9)) - 0.013, x + 0.32 + abs(y - 1.62) * 2.2, -0.9 - x) * 0.6, color: '#ff4f5e', rough: 0.5, grain: 0.08, ...box([-0.92, 1.3, -0.6], [-0.26, 1.9, -0.4]), cell: 0.0115 },
    { f: any(rod([0.95, 0.1, -0.42], [0.95, 0.86, -0.42], 0.034), rod([0.95, 0.86, -0.42], [0.78, 0.9, -0.36], 0.026)), color: '#8a5733', rough: 0.8, grain: 1, ...box([0.7, 0.06, -0.5], [1.02, 0.95, -0.3]), cell: 0.014 },
    { f: egg(0.78, 0.74, -0.36, 0.09, 0.11, 0.09), color: '#ffdf8a', rough: 0.15, glow: 0.8, ...box([0.66, 0.6, -0.48], [0.9, 0.88, -0.24]), cell: 0.015 },
  ],
  /** The school boat, for teacher mode. */
  school: () => [
    { f: (x, y, z) => max(block(0, 0.02, 0, 0.95, 0.14, 0.62, 0.08)(x, y, z)), color: '#c98a4e', paint: (x, _y, z) => blend('#b0743f', '#e2ab6e', clamp(noise(x * 2, floor(z / 0.16) * 3.1))), rough: 0.7, grain: 1, ...box([-1, -0.14, -0.66], [1, 0.18, 0.66]), cell: 0.026 },
    { f: any(block(0, 0.72, -0.3, 0.68, 0.42, 0.045, 0.03), twin(rod([0.56, 0.1, -0.3], [0.56, 0.4, -0.3], 0.04))), color: '#ffc31f', rough: 0.3, ...box([-0.72, 0.08, -0.36], [0.72, 1.18, -0.24]), cell: 0.022 },
    { f: block(0, 0.72, -0.265, 0.6, 0.34, 0.03, 0.01), color: '#1f6b52', rough: 0.8, ...box([-0.62, 0.36, -0.3], [0.62, 1.08, -0.22]), cell: 0.018 },
    { f: any(vine([[-0.42, 0.62, -0.23], [-0.3, 0.92, -0.23], [-0.18, 0.62, -0.23]], 0.016), rod([-0.37, 0.72, -0.23], [-0.23, 0.72, -0.23], 0.014), rod([0.06, 0.8, -0.23], [0.24, 0.8, -0.23], 0.016), rod([0.15, 0.71, -0.23], [0.15, 0.89, -0.23], 0.016), rod([0.34, 0.74, -0.23], [0.48, 0.74, -0.23], 0.014), rod([0.34, 0.84, -0.23], [0.48, 0.84, -0.23], 0.014)), color: '#ffffff', rough: 0.9, ...box([-0.46, 0.58, -0.26], [0.52, 0.96, -0.2]), cell: 0.0115 },
    { f: melt(0.05, egg(0.56, 0.34, 0.2, 0.15, 0.165, 0.15), ball(0.5, 0.36, 0.2, 0.12), ball(0.62, 0.36, 0.2, 0.12)), color: '#ff3b3b', rough: 0.1, ...box([0.34, 0.14, 0.02], [0.78, 0.54, 0.38]), cell: 0.018 },
    { f: any(rod([0.56, 0.47, 0.2], [0.59, 0.58, 0.2], 0.016), egg(0.65, 0.56, 0.2, 0.065, 0.02, 0.03)), color: '#4f9f3f', rough: 0.5, ...box([0.52, 0.44, 0.15], [0.74, 0.62, 0.25]), cell: 0.0105 },
  ],
};

/** Things that also stand in the covers of the games (scripts/buildCoverModels.ts). */
export const PROPS: Record<string, Part[]> = { joystick, question, books, drum, xylophone, brush, pot: pot('#ff4b6e'), pencil: pencil('#ff7a2e', 1.25), tent: tent('#ff4f9a', '#fff7ef'), balloons, cottage, jigsaw: [jigsaw('#3d8bff')], stage };
