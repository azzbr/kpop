// The four lands, the middle of the board, the dice and the surprises. One square of the board = 1;
// y = 0 is the top of the track, and the eye looks from the front (+z) and above.
import { any, ball, block, both, carve, clamp, cone, curve, egg, melt, move, patch, post, ring, rod, tilt, twin, vine } from './sculpt';
import type { Part, Sdf, V } from './sculpt';
import { ease, hills, levelled, meadow, noise, rounded } from '../../src/components/games/ludo/three/hills';

const box = (lo: V, hi: V) => ({ lo, hi });
export const at = (p: Part, x: number, y: number, z: number, s = 1, ry = 0): Part => {
  const r = Math.max(...p.lo.map(Math.abs), ...p.hi.map(Math.abs)) * (ry ? 1.42 : 1), lo: V = ry ? [-r, p.lo[1], -r] : p.lo, hi: V = ry ? [r, p.hi[1], r] : p.hi, paint = p.paint, c = Math.cos(ry), n = Math.sin(ry);
  return { ...p, f: move(p.f, x, y, z, s, ry), lo: lo.map((v, i) => v * s + [x, y, z][i]) as V, hi: hi.map((v, i) => v * s + [x, y, z][i]) as V, cell: (p.cell ?? 0.022) * s, paint: paint && ((a, b, d, m) => { const q = (a - x) / s, w = (d - z) / s; return paint(q * c - w * n, (b - y) / s, q * n + w * c, m); }) };
};
export const put = (l: Part[], x: number, y: number, z: number, s = 1, ry = 0) => l.map(p => at(p, x, y, z, s, ry));

export const blend = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

const HALF = 2.62;
const land = (h: (x: number, z: number) => number, color: string, paint: NonNullable<Part['paint']>, rough: number, grain: number): Part => {
  const H = levelled(h);
  return { f: (x, y, z) => Math.max((y - H(x, z)) * 0.72, -0.16 - y, rounded(x, z, HALF + 0.05, 0.54)), color, paint, rough, grain, ...box([-2.68, -0.17, -2.68], [2.68, 0.75, 2.68]), cell: 0.042 };
};
/** The glazed wall round a yard, in its own colour, with a golden line on top. */
const rim = (color: string): Part[] => {
  const wall: Sdf = (x, y, z) => { const o = block(0, 0.05, 0, 2.86, 0.25, 2.86, 0.09), c = Math.max(o(x, y, z), rounded(x, z, 2.86, 0.62)); return Math.max(c, -rounded(x, z, 2.6, 0.5)); };
  return [{ f: wall, color, rough: 0.14, grain: 0.12, ...box([-2.88, -0.21, -2.88], [2.88, 0.32, 2.88]), cell: 0.04 },
    { f: (x, y, z) => Math.hypot(rounded(x, z, 2.73, 0.56), y - 0.298) - 0.026, color: '#ffc94d', rough: 0.22, metal: 1, ...box([-2.8, 0.26, -2.8], [2.8, 0.34, 2.8]), cell: 0.02 }];
};

// ── things that stand around ──
export const pine: Part[] = [
  { f: rod([0, -0.1, 0], [0, 0.4, 0], 0.075, 0.06), color: '#7a4a2c', rough: 0.85, grain: 1, ...box([-0.1, -0.12, -0.1], [0.1, 0.42, 0.1]) },
  { f: any(...[0, 1, 2, 3].map(i => { const y = 0.24 + i * 0.25, r = 0.44 - i * 0.092; return (x: number, h: number, z: number) => { const a = Math.atan2(z, x); return cone(0, y, 0, y + 0.42, r * (0.9 + 0.1 * Math.cos(a * 9 + i)), 0.02, 0.02)(x, h + 0.05 * Math.cos(a * 9 + i) * Math.hypot(x, z), z) * 0.8; }; })), color: '#2c8a63', paint: (x, y, z) => blend('#1f7352', '#3fae79', clamp(hills(x * 7, z * 7 + y * 5))), rough: 0.75, grain: 1, ...box([-0.5, 0.16, -0.5], [0.5, 1.45, 0.5]), cell: 0.026 },
  { f: any(...[0, 1, 2, 3].map(i => { const y = 0.24 + i * 0.25, r = 0.44 - i * 0.092; return (x: number, h: number, z: number) => { const a = Math.atan2(z, x), l = 0.09 + 0.05 * Math.sin(a * 5 + i * 2); return Math.max(cone(0, y + 0.02, 0, y + 0.45, r * 0.97, 0.022, 0.028)(x, h, z) * 0.8, y + l + 0.02 - h); }; })), color: '#ffffff', rough: 0.55, grain: 0.7, ...box([-0.5, 0.26, -0.5], [0.5, 1.5, 0.5]), cell: 0.026 },
];
export const snowman: Part[] = [
  { f: melt(0.05, ball(0, 0.3, 0, 0.36), ball(0, 0.8, 0, 0.26)), color: '#ffffff', rough: 0.55, grain: 0.7, ...box([-0.4, -0.1, -0.4], [0.4, 1.1, 0.4]) },
  { f: any(post(0, 1.03, 0, 0.26, 0.025, 0.02), post(0, 1.17, 0, 0.16, 0.16, 0.03)), color: '#2b2a44', rough: 0.4, ...box([-0.28, 0.98, -0.28], [0.28, 1.36, 0.28]) },
  { f: ring(0, 1.08, 0, 0.158, 0.028), color: '#ff5a4d', rough: 0.7, grain: 1, ...box([-0.2, 1.03, -0.2], [0.2, 1.13, 0.2]), cell: 0.016 },
  { f: rod([0, 0.79, 0.22], [0.02, 0.77, 0.44], 0.042, 0.008), color: '#ff8b2e', rough: 0.5, ...box([-0.05, 0.72, 0.18], [0.07, 0.86, 0.46]), cell: 0.014 },
  { f: any(twin(ball(0.09, 0.87, 0.232, 0.028)), ball(0, 0.44, 0.335, 0.03), ball(0, 0.29, 0.358, 0.03)), color: '#201a2e', rough: 0.15, ...box([-0.13, 0.24, 0.18], [0.13, 0.91, 0.4]), cell: 0.012 },
  { f: melt(0.03, ring(0, 0.6, 0, 0.215, 0.055), rod([0.12, 0.58, 0.2], [0.16, 0.34, 0.34], 0.055)), color: '#ff5a4d', rough: 0.85, grain: 1, ...box([-0.29, 0.26, -0.29], [0.29, 0.68, 0.42]) },
  { f: twin(any(rod([0.3, 0.42, 0], [0.6, 0.66, 0.06], 0.02), rod([0.5, 0.58, 0.04], [0.6, 0.55, 0.1], 0.014))), color: '#6d4326', rough: 0.9, grain: 1, ...box([-0.64, 0.38, -0.04], [0.64, 0.7, 0.14]), cell: 0.012 },
];
const brick: Sdf = (x, y, z) => { // a dome of ice blocks, every second row shifted
  const r = Math.hypot(x, y, z), up = Math.asin(clamp(y / Math.max(r, 0.01), 0, 1)) / 0.31, row = Math.floor(up), a = Math.atan2(z, x) / 0.42 + (row % 2) * 0.5, seam = Math.min(Math.abs(a - Math.round(a)) * 0.42 * 0.6 * Math.cos(up * 0.31), Math.abs(up - Math.round(up)) * 0.31 * 0.6);
  return Math.max(r - 0.62 + 0.022 * (1 - ease(0, 0.026, seam)), -y - 0.1) * 0.8;
};
const igloo: Part[] = [{ f: carve(melt(0.03, brick, both(rod([0, 0, 0.3], [0, 0, 0.78], 0.3), (_x, y) => -y - 0.1)), rod([0, -0.02, 0.2], [0, -0.02, 1.2], 0.2), 0.015), color: '#eef7ff', rough: 0.35, grain: 0.12, ...box([-0.66, -0.1, -0.66], [0.66, 0.66, 1.1]) },
  { f: both(rod([0, -0.02, 0.4], [0, -0.02, 0.6], 0.195), (_x, y) => -y - 0.05), color: '#29406e', rough: 0.9, ...box([-0.22, -0.08, 0.2], [0.22, 0.2, 0.82]) }];
export const palm: Part[] = [
  { f: (x, y, z) => vine(curve([0, -0.1, 0], [-0.08, 0.7, 0], [0.24, 1.15, 0.03]), 0.085, 0.055)(x, y, z) - 0.012 * Math.max(0, Math.sin(y * 48)), color: '#b98350', rough: 0.8, grain: 1, ...box([-0.18, -0.12, -0.14], [0.36, 1.24, 0.16]) },
  ...[0, 1, 2, 3, 4, 5, 6].map((i): Part => { const a = i * 0.9 + 0.3, dx = Math.cos(a), dz = Math.sin(a), l = 0.62 + (i % 2) * 0.1; const leaf: Sdf = (x, y, z) => { const px = x - 0.24, py = y - 1.17, pz = z - 0.03, u = px * dx + pz * dz, v = -px * dz + pz * dx, t = clamp(u / l), w = 0.13 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) + 0.006, mid = 0.2 * Math.sin(t * 2.2) - t * t * 0.52, comb = 0.02 * Math.abs(Math.sin(u * 46)); return Math.max(Math.abs(py - mid + Math.abs(v) * 0.55) - 0.024, Math.abs(v) - w + comb, -u, u - l) * 0.6; }; return { f: leaf, color: '#46b85a', paint: (x, _y, z) => blend('#2f9a4b', '#7cd45e', clamp(Math.hypot(x - 0.24, z) / l)), rough: 0.5, grain: 0.3, ...box([0.24 + Math.min(0, dx * l) - 0.15, 0.76, 0.03 + Math.min(0, dz * l) - 0.15], [0.24 + Math.max(0, dx * l) + 0.15, 1.46, 0.03 + Math.max(0, dz * l) + 0.15]), cell: 0.016 }; }),
  { f: any(ball(0.18, 1.1, 0.1, 0.075), ball(0.3, 1.09, 0.08, 0.07), ball(0.25, 1.08, -0.05, 0.07)), color: '#7a4a2c', rough: 0.6, grain: 1, ...box([0.08, 0.98, -0.14], [0.4, 1.2, 0.2]), cell: 0.018 },
];
const parasol: Part[] = [
  { f: rod([0, -0.1, 0], [0.12, 1.14, -0.05], 0.026), color: '#fff6e6', rough: 0.3, ...box([-0.05, -0.12, -0.1], [0.17, 1.2, 0.05]), cell: 0.014 },
  { f: (x, y, z) => { const p = tilt((a, b, c) => { const an = Math.atan2(c, a), r = Math.hypot(a, c), dent = 0.035 * Math.abs(Math.cos(an * 4)) * (r / 0.62); return Math.max(Math.abs(Math.hypot(a, b * 1.25, c) - 0.68 + dent * 0.6) - 0.024, -b + 0.2 + dent) * 0.7; }, [0, 0, 0], 0.06, 0.1); return p(x - 0.12, y - 0.62, z + 0.05); }, color: '#ff6b81', paint: (x, _y, z) => (Math.floor(((Math.atan2(z + 0.05, x - 0.12) + Math.PI) / (Math.PI / 4)) + 0.5) % 2 ? '#fff6ea' : '#ff5f7a'), rough: 0.6, grain: 0.7, ...box([-0.66, 0.7, -0.82], [0.9, 1.24, 0.72]), cell: 0.02 },
  { f: ball(0.13, 1.19, -0.05, 0.045), color: '#ffc94d', rough: 0.2, metal: 1, ...box([0.06, 1.12, -0.12], [0.2, 1.26, 0.02]), cell: 0.014 },
];
const castle: Part[] = [{ f: carve(any(post(-0.3, 0.17, 0, 0.17, 0.27, 0.02), post(0.3, 0.17, 0, 0.17, 0.27, 0.02), post(0, 0.26, -0.12, 0.19, 0.36, 0.02), block(0, 0.08, 0.02, 0.32, 0.2, 0.1, 0.02), ...[[-0.3, 0.44, 0], [0.3, 0.44, 0], [0, 0.62, -0.12]].map(([x, y, z]) => cone(x, y, z, y + 0.24, 0.17, 0.01, 0.012))), any(rod([0, 0.02, 0], [0, 0.02, 0.3], 0.09), twin(rod([0.3, 0.26, 0.1], [0.3, 0.26, 0.3], 0.04)), rod([0, 0.42, 0], [0, 0.42, 0.2], 0.045)), 0.012), color: '#e8b766', rough: 0.95, grain: 1, ...box([-0.5, -0.1, -0.34], [0.5, 0.9, 0.2]) },
  { f: any(rod([0, 0.84, -0.12], [0, 1.08, -0.12], 0.01), (x, y, z) => Math.max(Math.abs(z + 0.12) - 0.008, block(0.09, 1.02, -0.12, 0.085, 0.05, 0.02)(x, y, z))), color: '#ff5a4d', rough: 0.6, ...box([-0.02, 0.82, -0.15], [0.19, 1.1, -0.09]), cell: 0.0085 }];
const starfish: Part[] = [{ f: (x, y, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z), R = 0.15 + 0.1 * Math.cos(a * 5); return (Math.hypot(Math.max(0, r - R * 0.7), y * 1.6) - 0.045) * 0.6; }, color: '#ff8a5c', rough: 0.8, grain: 1, ...box([-0.28, -0.05, -0.28], [0.28, 0.06, 0.28]), cell: 0.014 }];
const volcano = (glow = true): Part[] => {
  const hill: Sdf = (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), h = 1.15, t = clamp(y / h), R = 0.22 + 0.66 * (1 - t) ** 1.7 + 0.035 * Math.sin(a * 7 + y * 3) * (1 - t) + 0.03 * noise(a * 3 + 9, y * 6); return Math.max(Math.max((r - R) * 0.62, y - h - 0.03 * Math.sin(a * 5)), -(Math.hypot(r, y - h - 0.02) - 0.17)); };
  const run: Sdf = (x, y, z) => { const a = Math.atan2(x, z), w = 0.13 + 0.06 * Math.sin(y * 9), one = Math.abs(a - 0.18 * Math.sin(y * 5)) - w, two = Math.max(Math.abs(a - 1.25 - 0.14 * Math.sin(y * 7 + 1)) - w * 0.62, 0.42 - y), three = Math.max(Math.abs(a + 1.1 + 0.12 * Math.sin(y * 6)) - w * 0.7, 0.62 - y); return Math.min(one, two, three) * Math.hypot(x, z); };
  return [{ f: hill, color: '#6a4350', paint: (x, y, z) => blend('#4b2f40', '#8c5a58', clamp(hills(x * 6 + 3, y * 7 + z * 4) * 1.2 - 0.1)), rough: 0.9, grain: 1, ...box([-0.98, -0.1, -0.98], [0.98, 1.22, 0.98]), cell: 0.03 },
    { f: patch(hill, run, 0.02), color: '#ff7a1a', paint: (_x, y) => blend('#ff3d08', '#ffa52e', clamp(y * 0.8)), rough: 0.35, glow: glow ? 0.75 : 0, ...box([-0.98, 0, -0.98], [0.98, 1.2, 0.98]), cell: 0.02 },
    { f: post(0, 1.0, 0, 0.17, 0.03, 0.01), color: '#ffb53a', rough: 0.4, glow: 1, ...box([-0.2, 0.95, -0.2], [0.2, 1.05, 0.2]), cell: 0.02 }];
};
export const crystals: Part[] = [[0, 0, 0.5, 0.1, 0], [0.14, 0.04, 0.34, 0.075, -0.35], [-0.12, 0.05, 0.38, 0.08, 0.32]].map(([x, z, h, r, lean], i): Part => ({ f: tilt((a, b, c) => { const q = Math.max(...[0, 1, 2].map(k => Math.abs((a - x) * Math.cos(k * Math.PI / 3) + (c - z) * Math.sin(k * Math.PI / 3)))); return Math.max(q - r, q * 0.8 + (b - h) * 0.6, -b - 0.1) * 0.8; }, [x, 0, z], 0, lean), color: ['#ff7ad9', '#b36bff', '#ff9a5c'][i], rough: 0.05, glow: 0.12, ...box([-0.4, -0.1, -0.16], [0.4, 0.66, 0.2]), cell: 0.018 }));
export const rock = (s: number): Part => ({ f: (x, y, z) => (egg(0, 0, 0, 0.2, 0.14, 0.17)(x, y, z) - 0.05 * (hills(x * 9 + s, z * 9 + y * 7) - 0.5)) * 0.75, color: '#8d7a86', paint: (x, y, z) => blend('#6d5c6b', '#a8949d', clamp(hills(x * 11 + s, y * 11 + z * 9))), rough: 0.9, grain: 1, ...box([-0.26, -0.18, -0.24], [0.26, 0.2, 0.24]) });
export const tree = (fruit: string): Part[] => [
  { f: melt(0.06, rod([0, -0.1, 0], [0.02, 0.5, 0], 0.115, 0.075), rod([0.01, 0.36, 0], [0.2, 0.62, 0.05], 0.05, 0.035), rod([0.01, 0.4, 0], [-0.18, 0.64, 0.02], 0.045, 0.03)), color: '#8a5a36', rough: 0.88, grain: 1, ...box([-0.24, -0.12, -0.14], [0.26, 0.7, 0.14]) },
  { f: (x, y, z) => (melt(0.06, ball(0, 0.92, 0, 0.36), ball(-0.3, 0.76, 0.04, 0.25), ball(0.31, 0.78, 0.03, 0.24), ball(0.04, 0.78, 0.24, 0.24), ball(0.12, 1.14, -0.02, 0.21))(x, y, z) - 0.05 * (noise(x * 13 + 7, z * 13 + y * 11) - 0.5) - 0.03 * (noise(x * 26, y * 26 + z * 22) - 0.5)) * 0.72, color: '#4fbb58', paint: (x, y, z) => blend('#339a47', '#86dc62', clamp(noise(x * 13 + 7, z * 13 + y * 11) * 0.75 + (y - 0.6) * 0.45)), rough: 0.75, grain: 1, ...box([-0.62, 0.46, -0.42], [0.62, 1.42, 0.54]), cell: 0.026 },
  { f: any(...[[-0.36, 0.72, 0.25], [0.1, 0.72, 0.47], [0.4, 0.86, 0.2], [-0.12, 1.02, 0.33], [0.2, 1.08, 0.24], [-0.32, 0.96, 0.14]].map(([x, y, z]) => ball(x, y, z, 0.062))), color: fruit, rough: 0.12, ...box([-0.46, 0.62, 0.04], [0.5, 1.18, 0.56]), cell: 0.016 },
];
export const mushroom: Part[] = [
  { f: rod([0, -0.06, 0], [0, 0.13, 0], 0.055, 0.045), color: '#fff3e0', rough: 0.7, ...box([-0.08, -0.12, -0.08], [0.08, 0.2, 0.08]), cell: 0.013 },
  { f: both(egg(0, 0.13, 0, 0.17, 0.14, 0.17), (_x, y) => 0.12 - y), color: '#ff4f4a', rough: 0.2, ...box([-0.19, 0.1, -0.19], [0.19, 0.3, 0.19]), cell: 0.014 },
  { f: patch(egg(0, 0.13, 0, 0.17, 0.14, 0.17), any(ball(0.02, 0.27, 0.03, 0.036), ball(-0.09, 0.22, 0.09, 0.03), ball(0.1, 0.2, 0.1, 0.028), ball(0.12, 0.22, -0.05, 0.028), ball(-0.12, 0.2, -0.04, 0.028)), 0.007), color: '#ffffff', rough: 0.4, ...box([-0.2, 0.13, -0.2], [0.2, 0.31, 0.2]), cell: 0.009 },
];
export const flower = (color: string): Part[] => [
  { f: any(rod([0, -0.08, 0], [0.01, 0.17, 0], 0.012), rod([0, 0.04, 0], [0.07, 0.1, 0.02], 0.018, 0.006)), color: '#3f9f47', rough: 0.7, ...box([-0.03, -0.1, -0.03], [0.1, 0.2, 0.05]), cell: 0.009 },
  { f: any(...[0, 1, 2, 3, 4].map(i => egg(Math.cos(i * 1.257) * 0.06, 0.185, Math.sin(i * 1.257) * 0.06, 0.045, 0.018, 0.045))), color, rough: 0.6, grain: 0.5, ...box([-0.12, 0.15, -0.12], [0.12, 0.22, 0.12]), cell: 0.0095 },
  { f: egg(0.01, 0.2, 0, 0.032, 0.022, 0.032), color: '#ffc935', rough: 0.6, ...box([-0.04, 0.17, -0.05], [0.06, 0.24, 0.05]), cell: 0.009 },
];
export const fence: Part[] = [{ f: any(...[-0.6, -0.2, 0.2, 0.6].map(x => (a: number, b: number, c: number) => Math.max(block(x, 0.17, 0, 0.055, 0.25, 0.025, 0.012)(a, b, c), (b - 0.36) * 0.7 + Math.abs(a - x) * 0.7)), block(0, 0.1, -0.03, 0.74, 0.026, 0.016, 0.008), block(0, 0.27, -0.03, 0.74, 0.026, 0.016, 0.008)), color: '#fff6e8', rough: 0.45, grain: 0.6, ...box([-0.78, -0.1, -0.07], [0.78, 0.44, 0.05]), cell: 0.015 }];

/** The four lands, clockwise from the top left. */
export const YARDS: Record<string, () => Part[]> = {
  snow: () => [...rim('#3f8cff'),
    land((x, z) => 0.05 + 0.2 * hills(x * 0.9 + 3, z * 0.9) + 0.1 * ease(1.5, 2.2, Math.max(Math.abs(x), -z)) * (1 - ease(2.3, 2.58, Math.max(Math.abs(x), Math.abs(z)))) - 0.08 * ease(2.3, 2.58, Math.max(Math.abs(x), Math.abs(z))) - 0.24 * (1 - ease(0.58, 0.74, Math.hypot((x + 1.7) / 1.25, z - 2.12))), '#f6faff', (x, _y, z, n) => blend('#dbeaff', '#ffffff', clamp(n[1] * 1.4 - 0.5 + 0.2 * noise(x * 9, z * 9))), 0.5, 0.8),
    { f: (x, y, z) => Math.max((Math.hypot((x + 1.7) / 1.25, z - 2.12) - 0.76) * 0.9, Math.abs(y - 0.035) - 0.03), color: '#8fd0ff', rough: 0.05, ...box([-2.6, -0.01, 1.4], [-0.7, 0.08, 2.6]), cell: 0.03 },
    ...put(pine, -2.02, 0.15, -1.72, 0.98), ...put(pine, -1.22, 0.13, -2.18, 0.72, 0.8), ...put(pine, 2.22, 0.18, -2.1, 0.74, 1.9), ...put(igloo, 0.62, 0.1, -1.98, 0.74, 0.25), ...put(snowman, 2.12, 0.12, 0.18, 0.62, -0.35), ...put([rock(1)], 2.2, 0.14, 2.15, 0.9)],
  beach: () => [...rim('#ffb01f'),
    land((x, z) => 0.1 + 0.07 * hills(x * 1.1, z * 1.1 + 4) + 0.016 * Math.sin((z + 0.16 * Math.sin(x * 1.9)) * 19) - 0.3 * ease(1.6, 1.98, z + 0.16 * Math.sin(x * 1.7 + 1)), '#f6d694', (x, y, z) => blend(blend('#efc479', '#ffe9b8', clamp(hills(x * 8, z * 8))), '#cfa060', ease(1.55, 1.9, z + 0.16 * Math.sin(x * 1.7 + 1)) * (y < 0.09 ? 1 : 0.5)), 0.92, 0.9),
    { f: (x, y, z) => Math.max(Math.abs(y - 0.02 - 0.014 * Math.sin(x * 5 + z * 7)) - 0.03, 1.64 - z - 0.16 * Math.sin(x * 1.7 + 1), rounded(x, z, HALF + 0.05, 0.54)), color: '#29c3dc', paint: (x, _y, z) => blend('#6ff2df', '#0a86bf', ease(0, 0.55, z - 1.76 + 0.16 * Math.sin(x * 1.7 + 1))), rough: 0.04, ...box([-2.68, -0.04, 1.5], [2.68, 0.08, 2.68]), cell: 0.036 },
    ...put(palm, 1.92, 0.12, -1.72, 1.02), ...put(palm, 1.2, 0.12, -2.24, 0.72, 2.4), ...put(parasol, -1.95, 0.12, -1.72, 0.92), ...put(castle, -0.42, 0.13, -2.0, 0.82, 0.12), ...put(starfish, 2.2, 0.16, 0.5, 0.9, 0.4), ...put(starfish, -2.24, 0.16, 1.05, 0.62, 1.2),
    { f: (x, y, z) => (egg(0, 0, 0, 0.13, 0.08, 0.11)(x, y, z) - 0.012 * Math.sin(Math.atan2(x, z + 0.12) * 14)) * 0.8, color: '#ffd7e2', rough: 0.35, lo: [-0.17, -0.1, -0.15], hi: [0.17, 0.11, 0.15], cell: 0.014 }].map((p, i, l) => (i === l.length - 1 ? at(p, 0.35, 0.15, -1.6, 0.9, 0.6) : p)),
  volcano: () => [...rim('#ff5145'),
    land((x, z) => 0.05 + 0.18 * hills(x * 1.4 + 8, z * 1.4) + 0.05 * Math.abs(noise(x * 5, z * 5) - 0.5) - 0.24 * (1 - ease(0, 0.34, 1.0 * Math.abs(z - 2.15 - 0.18 * Math.sin(x * 2.2)))), '#a5606a', (x, y, z) => blend(blend('#57323f', '#a35f58', clamp(hills(x * 5, z * 5) * 1.2 - 0.1)), '#ff9a4a', 0.5 * (1 - ease(0.1, 0.5, Math.abs(z - 2.15 - 0.18 * Math.sin(x * 2.2)))) * (y < 0.12 ? 1 : 0.4)), 0.88, 1),
    { f: (x, y, z) => Math.max(Math.abs(y - 0.0) - 0.035, Math.abs(z - 2.15 - 0.18 * Math.sin(x * 2.2)) - 0.36, rounded(x, z, HALF + 0.05, 0.54)), color: '#ff7a1a', paint: (x, _y, z) => blend('#ff4708', '#ffb03a', clamp(hills(x * 6, z * 9) * 1.3 - 0.15)), rough: 0.3, glow: 0.8, ...box([-2.62, -0.04, 1.5], [2.62, 0.05, 2.62]), cell: 0.034 },
    ...put(volcano(), -1.72, 0.06, -1.62, 0.92), ...put(volcano(), 2.02, 0.08, -1.98, 0.56, 0.6), ...put(crystals, 0.5, 0.12, -2.12, 1.0), ...put(crystals, 2.24, 0.12, 0.42, 0.68, 1.9), ...put([rock(3)], -2.24, 0.14, 0.35, 0.9), ...put([rock(6)], 1.2, 0.13, -2.3, 0.75, 1)],
  meadow: () => [...rim('#35b957'),
    land(meadow, '#7fd05a', (x, _y, z) => blend('#55b045', '#a6e46c', clamp(hills(x * 3.2, z * 3.2) * 1.3 - 0.15)), 0.85, 1),
    ...put(tree('#ff4a4a'), -1.92, 0.12, -1.72, 1.02), ...put(tree('#ffb02e'), 2.06, 0.14, -1.86, 0.8, 0.7), ...put(fence, 0.2, 0.15, -2.28, 1.15), ...put(mushroom, -2.2, 0.13, 0.35, 1.05), ...put(mushroom, -2.36, 0.12, 0.72, 0.66, 1), ...put(mushroom, 2.24, 0.12, 2.12, 0.95, 2),
    ...([[2.2, 0.35, '#ff8fb4'], [2.38, 0.7, '#ffffff'], [-1.7, 2.2, '#ffffff'], [-1.2, 2.36, '#ff8fb4'], [-0.5, 2.12, '#c79bff'], [0.35, 2.3, '#ffd34d'], [1.05, 2.18, '#ff8fb4'], [1.6, 2.4, '#ffffff'], [-0.55, -1.72, '#ffd34d'], [0.95, -1.78, '#c79bff'], [-2.35, 1.7, '#c79bff'], [0.02, 0.2, '#ffffff'], [2.3, 1.5, '#ffd34d']] as [number, number, string][]).flatMap(([x, z, c], i) => put(flower(c), x, 0.13, z, 0.9 + (i % 3) * 0.14, i))],
};
/** The round place a piece waits on. Golden edge, takes the colour of its land. */
export const pad: Part[] = [{ f: cone(0, 0.02, 0, 0.11, 0.5, 0.47, 0.02), color: '#ffffff', rough: 0.16, coat: 0.55, ...box([-0.54, 0, -0.54], [0.54, 0.14, 0.54]), cell: 0.026 }, { f: ring(0, 0.118, 0, 0.415, 0.014), color: '#ffc94d', rough: 0.2, metal: 1, ...box([-0.44, 0.1, -0.44], [0.44, 0.14, 0.44]), cell: 0.013 }];

/** Home: four glazed fields round a golden crown. */
export const home = (): Part[] => {
  const field = (n: number, color: string): Part => ({ f: (x, y, z) => { const c = Math.cos(n * Math.PI / 2), s = Math.sin(n * Math.PI / 2), a = x * c + z * s, b = -x * s + z * c; return Math.max(block(0, -0.05, 0, 1.44, 0.11, 1.44, 0.05)(x, y, z), rounded(x, z, 1.44, 0.3), (Math.abs(b) + a) * 0.7071 + 0.02); }, color, rough: 0.12, grain: 0.1, ...box([-1.45, -0.17, -1.45], [1.45, 0.08, 1.45]), cell: 0.03 });
  const zig = (x: number) => { const a = Math.abs(x); return a < 0.15 ? 0.34 - (a / 0.15) * 0.26 : 0.08 + ((a - 0.15) / 0.17) * 0.18; }; // three points: the middle one is the tallest
  const crown: Sdf = (x, y, z) => { const a = Math.abs(x); return Math.min(Math.max(z - 0.2, Math.max(-z - zig(x), -0.4 - z) * 0.5, a - 0.32 + z * 0.1, Math.abs(y - 0.09) - 0.032), ball(0, 0.095, -0.36, 0.045)(x, y, z), ball(0.325, 0.095, -0.27, 0.042)(a, y, z)); };
  return [field(0, '#3f8cff'), field(1, '#ffb01f'), field(2, '#ff5145'), field(3, '#35b957'),
    { f: any(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => rod([a * 0.34, 0.058, b * 0.34], [a * 1.31, 0.058, b * 1.31], 0.026)), ring(0, 0.062, 0, 0.5, 0.032)), color: '#ffc94d', rough: 0.2, metal: 1, ...box([-1.4, 0.02, -1.4], [1.4, 0.1, 1.4]), cell: 0.016 },
    { f: post(0, 0.04, 0, 0.49, 0.03, 0.01), color: '#fff3dc', rough: 0.12, ...box([-0.5, 0, -0.5], [0.5, 0.08, 0.5]), cell: 0.03 },
    { f: crown, color: '#ffbe32', rough: 0.16, metal: 1, ...box([-0.4, 0.04, -0.43], [0.4, 0.15, 0.23]), cell: 0.011 },
    { f: any(ball(0, 0.118, 0.1, 0.045), twin(ball(0.18, 0.118, 0.1, 0.036))), color: '#ff3f6c', rough: 0.05, ...box([-0.24, 0.07, 0.04], [0.24, 0.17, 0.16]), cell: 0.011 }];
};

const PIPS: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1.1], [-1, 0], [-1, 1.1], [1, -1.1], [1, 0], [1, 1.1]] };
/** The dice: opposite sides add up to seven; 1 looks up (+y), 2 to the right (+x), 3 to the front (+z). */
export const die = (): Part[] => {
  const spots = (out: number, r: number): Sdf => { const l: [V, number][] = []; const side = (n: number, f: (a: number, b: number) => V) => PIPS[n].forEach(([a, b]) => l.push([f(a * 0.235, b * 0.235), n === 1 ? r * 1.55 : r])); const o = 0.5 + out;
    side(1, (a, b) => [a, o, b]); side(6, (a, b) => [a, -o, b]); side(2, (a, b) => [o, a, b]); side(5, (a, b) => [-o, a, b]); side(3, (a, b) => [a, b, o]); side(4, (a, b) => [a, b, -o]); return any(...l.map(([p, q]) => ball(p[0], p[1], p[2], q))); };
  const body = both(block(0, 0, 0, 0.5, 0.5, 0.5, 0.13), ball(0, 0, 0, 0.735));
  return [{ f: carve(body, spots(0.05, 0.112), 0.014), color: '#ffffff', rough: 0.09, coat: 1, ...box([-0.52, -0.52, -0.52], [0.52, 0.52, 0.52]), cell: 0.017 },
    { f: both((x, y, z) => body(x, y, z) + 0.026, (x, y, z) => spots(0.05, 0.104)(x, y, z)), color: '#24143f', rough: 1, ...box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5]), cell: 0.013 }];
};
export const SURPRISES: Record<string, () => Part[]> = {
  gift: () => [{ f: block(0, 0.24, 0, 0.27, 0.2, 0.27, 0.025), color: '#ff5f9e', rough: 0.25, ...box([-0.3, 0, -0.3], [0.3, 0.46, 0.3]) }, { f: block(0, 0.44, 0, 0.31, 0.065, 0.31, 0.025), color: '#ff7eb2', rough: 0.25, ...box([-0.34, 0.36, -0.34], [0.34, 0.53, 0.34]) },
    { f: any(block(0, 0.25, 0, 0.055, 0.215, 0.278, 0.01), block(0, 0.25, 0, 0.278, 0.215, 0.055, 0.01), block(0, 0.445, 0, 0.055, 0.075, 0.32, 0.01), block(0, 0.445, 0, 0.32, 0.075, 0.055, 0.01), twin(tilt((x, y, z) => Math.hypot(Math.hypot((x - 0.13) * 0.8, (y - 0.6) * 1.3) - 0.085, z * 0.6) - 0.028, [0.13, 0.6, 0], 0, 0.5)), ball(0, 0.55, 0, 0.055)), color: '#ffcf3f', rough: 0.24, metal: 0.6, ...box([-0.33, 0.02, -0.34], [0.33, 0.76, 0.34]), cell: 0.014 }],
  cloud: () => [{ f: melt(0.09, ball(-0.24, 0.27, 0, 0.17), ball(0.24, 0.26, 0.01, 0.155), ball(0.02, 0.36, -0.02, 0.22), ball(-0.03, 0.22, 0.13, 0.15), ball(0.06, 0.24, -0.14, 0.14)), color: '#ffffff', rough: 0.6, grain: 0.5, ...box([-0.44, 0.04, -0.32], [0.44, 0.6, 0.32]) }, { f: any(twin(ball(0.07, 0.32, 0.225, 0.028))), color: '#26324f', rough: 0.1, ...box([-0.12, 0.27, 0.17], [0.12, 0.37, 0.27]), cell: 0.009 }, { f: vine([[-0.035, 0.255, 0.268], [0, 0.243, 0.273], [0.035, 0.255, 0.268]], 0.008), color: '#26324f', rough: 0.4, ...box([-0.06, 0.22, 0.24], [0.06, 0.28, 0.29]), cell: 0.006 }],
  again: () => [{ f: move((x, y, z) => die()[0].f(x, y, z), 0, 0.32, 0, 0.5, 0.5), color: '#7a4df0', rough: 0.1, ...box([-0.4, 0, -0.4], [0.4, 0.62, 0.4]), cell: 0.013 }, { f: move((x, y, z) => die()[1].f(x, y, z), 0, 0.32, 0, 0.5, 0.5), color: '#ffffff', rough: 0.2, ...box([-0.4, 0, -0.4], [0.4, 0.62, 0.4]), cell: 0.0085 }],
  crown: () => [{ f: (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), top = 0.2 + 0.26 * Math.max(0, Math.cos(a * 5)) ** 1.4; return Math.max(Math.abs(r - 0.46 - y * 0.12) - 0.035, y - top, -y) * 0.6; }, color: '#ffbe32', rough: 0.16, metal: 1, ...box([-0.6, -0.02, -0.6], [0.6, 0.5, 0.6]), cell: 0.018 }, { f: any(...[0, 1, 2, 3, 4].map(i => ball(Math.cos(i * 1.2566) * 0.52, 0.49, Math.sin(i * 1.2566) * 0.52, 0.052)), ring(0, 0.03, 0, 0.475, 0.045)), color: '#ffd56a', rough: 0.14, metal: 1, ...box([-0.6, -0.03, -0.6], [0.6, 0.56, 0.6]), cell: 0.017 }, { f: any(...[0, 1, 2, 3, 4].map(i => ball(Math.cos(i * 1.2566 + 0.628) * 0.5, 0.13, Math.sin(i * 1.2566 + 0.628) * 0.5, 0.048))), color: '#ff3f6c', rough: 0.05, glow: 0.1, ...box([-0.58, 0.06, -0.58], [0.58, 0.2, 0.58]), cell: 0.014 }],
};
