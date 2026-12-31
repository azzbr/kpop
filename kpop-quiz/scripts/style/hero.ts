// Style study for ages 10–13: one tall hero, dressed three ways. 1 = a metre, looking along +z.
import { any, ball, block, both, cone, curve, egg, melt, move, patch, post, rod, sculpt, tilt, twin, vine } from '../ludo/sculpt';
import type { Part, Sdf, V } from '../ludo/sculpt';
import { pack } from '../pack';
import fs from 'node:fs';
import zlib from 'node:zlib';

const { sin, abs, hypot, max, min, atan2, floor } = Math;
const B = (lo: V, hi: V) => ({ lo, hi });
const n3 = (x: number, y: number, z: number) => sin(x * 1.7 + sin(y * 2.3 + z)) * sin(y * 1.9 + sin(z * 2.1 + x)) * sin(z * 1.3 + sin(x * 2.9 + y));
/** Cloth: soft folds, stronger where `at` says. */
const cloth = (f: Sdf, k: number, at: (x: number, y: number, z: number) => number = () => 1): Sdf => (x, y, z) => { const d = f(x, y, z); return d > 0.06 ? d : d + k * at(x, y, z) * (sin(y * 62 + 5 * sin(x * 19) + 4 * sin(z * 23)) * 0.6 + n3(x * 21, y * 26, z * 21)); };
/** A sleeve through three points with rings of padding. */
const sleeve = (a: V, b: V, c: V, ra: number, rb: number, quilt = 0, step = 0.07): Sdf => {
  const seg = (p: V, q: V) => { const d: V = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...d); return { p, d, l }; }, S = [seg(a, b), seg(b, c)], L = S[0].l + S[1].l;
  return (x, y, z) => { let best = 1e9, u = 0, s = 0; const D: number[] = [];
    for (const g of S) { const t = min(1, max(0, ((x - g.p[0]) * g.d[0] + (y - g.p[1]) * g.d[1] + (z - g.p[2]) * g.d[2]) / (g.l * g.l))), len = (s + t * g.l) / L, d = hypot(x - g.p[0] - g.d[0] * t, y - g.p[1] - g.d[1] * t, z - g.p[2] - g.d[2] * t) - (ra + (rb - ra) * len); D.push(d); if (d < best) { best = d; u = s + t * g.l; } s += g.l; }
    const h = max(0.05 - abs(D[0] - D[1]), 0) / 0.05, d = min(D[0], D[1]) - h * h * 0.0125; return quilt ? d - quilt * (Math.sqrt(abs(sin((u * Math.PI) / step))) - 0.6) : d; };
};
/** A band round an oval body. */
const band = (y: number, h: number, rx: number, rz: number, cz = 0, r = 0.008): Sdf => (x, Y, z) => { const a = (hypot(x / rx, (z - cz) / rz) - 1) * min(rx, rz) + r, b = abs(Y - y) - h + r; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r; };
const side = (f: Sdf): Sdf => (x, y, z) => f(y, x, z); // a post lying along x

export interface Look { trousers: string; jacket: string; trim: string; shoe: string; sole: string; helmet: string; visor: string; light: string; metal: string; under: string }
const LEG = { l: [[0.085, 0.92, 0], [0.155, 0.51, 0.055], [0.175, 0.15, 0.0]] as V[], r: [[-0.085, 0.92, 0], [-0.105, 0.5, 0.02], [-0.115, 0.15, -0.03]] as V[] };

function legs(c: Look, o: { knee?: boolean; boots?: boolean } = {}): Part[] {
  const one = (p: V[]) => melt(0.05, rod(p[0], p[1], 0.096, 0.074), rod(p[1], p[2], 0.074, o.boots ? 0.052 : 0.06), o.boots ? rod(p[2], [p[2][0], p[2][1] + 0.03, p[2][2]], 0.05) : egg(p[2][0], p[2][1] + 0.055, p[2][2], 0.07, 0.05, 0.073));
  const all = melt(0.06, one(LEG.l), one(LEG.r), egg(0, 0.94, 0, 0.158, 0.1, 0.118)), fold = cloth(all, 0.0042, (_x, y) => 0.35 + 1.1 * Math.exp(-((y - 0.2) ** 2) / 0.008) + 0.8 * Math.exp(-((y - 0.53) ** 2) / 0.006) + 0.7 * Math.exp(-((y - 0.84) ** 2) / 0.004));
  const shoe = (g: (f: Sdf) => Sdf) => {
    const upper = melt(0.045, egg(0, 0.078, 0.085, 0.05, 0.046, 0.108), rod([0, 0.09, -0.015], [0, o.boots ? 0.32 : 0.165, -0.02], 0.054, o.boots ? 0.062 : 0.052), egg(0, 0.07, -0.03, 0.048, 0.045, 0.055));
    return { upper: g(upper), sole: g(melt(0.02, block(0, 0.024, 0.055, 0.054, 0.024, 0.142, 0.022), block(0, 0.03, -0.045, 0.05, 0.03, 0.045, 0.02))), strip: g(both(block(0, 0.027, 0.05, 0.0575, 0.0055, 0.15, 0.004), block(0, 0.027, 0.05, 0.06, 0.02, 0.16, 0.05))), tongue: g(any(...[0, 1, 2, 3].map(i => rod([-0.026, 0.128 - i * 0.012 + i * 0, 0.052 + i * 0.022], [0.026, 0.128 - i * 0.012, 0.052 + i * 0.022], 0.0052)))), cap: g(patch(upper, block(0, 0.05, 0.17, 0.09, 0.035, 0.036, 0.01), 0.005)), cuff: g(patch(upper, block(0, o.boots ? 0.31 : 0.165, -0.02, 0.1, 0.016, 0.1), 0.008)), side: g(patch(upper, twin(tilt(block(0.05, 0.085, 0.02, 0.03, 0.011, 0.055, 0.004), [0.05, 0.085, 0.02], 0.5, 0)), 0.005)) };
  };
  const L = shoe(f => move(f, 0.18, 0, 0.0, 1, -0.42)), R = shoe(f => move(f, -0.118, 0, -0.03, 1, 0.16)), bb = B([-0.3, 0, -0.15], [0.36, o.boots ? 0.4 : 0.24, 0.24]), two = (k: keyof ReturnType<typeof shoe>) => any(L[k], R[k]);
  const out: Part[] = [
    { f: fold, color: c.trousers, rough: 0.95, grain: 1, ...B([-0.24, 0.12, -0.16], [0.28, 1.05, 0.17]) },
    { f: two('upper'), color: c.shoe, rough: 0.5, grain: 0.5, ...bb }, { f: two('sole'), color: c.sole, rough: 0.55, ...bb }, { f: two('strip'), color: c.light, rough: 0.3, glow: 0.9, ...bb, cell: 0.007 },
    { f: two('cap'), color: c.sole, rough: 0.5, ...bb, cell: 0.008 }, { f: two('side'), color: c.trim, rough: 0.35, ...bb, cell: 0.008 }, { f: two('cuff'), color: c.trim, rough: 0.6, ...bb, cell: 0.009 },
    { f: band(0.985, 0.02, 0.158, 0.122, 0, 0.006), color: '#15151d', rough: 0.45, ...B([-0.18, 0.95, -0.14], [0.18, 1.02, 0.14]), cell: 0.008 },
    { f: block(0, 0.985, 0.122, 0.03, 0.018, 0.008, 0.005), color: c.metal, rough: 0.25, metal: 1, ...B([-0.05, 0.95, 0.1], [0.05, 1.02, 0.14]), cell: 0.006 },
    { f: any(move(block(0, 0, 0, 0.03, 0.062, 0.05, 0.014), 0.192, 0.7, 0.01, 1, 0.1), move(block(0, 0, 0, 0.03, 0.062, 0.05, 0.014), -0.172, 0.7, 0.0)), color: c.trousers, rough: 0.8, grain: 0.8, ...B([-0.25, 0.6, -0.09], [0.27, 0.8, 0.09]), cell: 0.01 },
  ];
  if (!o.boots) out.push({ f: two('tongue'), color: c.sole, rough: 0.6, ...bb, cell: 0.006 });
  if (o.knee !== false) out.push({ f: patch(all, any(egg(0.158, 0.52, 0.13, 0.055, 0.07, 0.06), egg(-0.105, 0.51, 0.1, 0.055, 0.07, 0.06)), 0.015), color: c.trim, rough: 0.35, ...B([-0.2, 0.4, 0], [0.25, 0.62, 0.2]), cell: 0.01 });
  return out;
}
const HY = 1.585;
function helmet(c: Look, ears: 'cat' | 'fox' | 'none', face: 'slits' | 'band' | 'gold'): Part[] {
  const shell = melt(0.06, egg(0, HY + 0.005, -0.012, 0.15, 0.158, 0.168), egg(0, HY - 0.085, 0.045, 0.1, 0.08, 0.112)), bb = B([-0.2, 1.4, -0.2], [0.2, 1.78, 0.2]);
  const win = face === 'gold' ? egg(0, HY + 0.0, 0.13, 0.142, 0.115, 0.14) : both(block(0, HY + 0.008, 0.12, 0.15, 0.054, 0.14, 0.03), (x, y) => (y - (HY + 0.075 - abs(x) * 0.12)) * 0.99, (x, y) => -(y - (HY - 0.062 + abs(x) * 0.34)) * 0.94);
  const wide: Sdf = (x, y, z) => win(x, y, z) - 0.013, glass: Sdf = (x, y, z) => shell(x, y, z) - 0.006;
  const out: Part[] = [
    { f: shell, color: c.helmet, rough: 0.2, coat: 0, ...bb },
    { f: patch(shell, wide, 0.009), color: c.trim, rough: 0.28, metal: face === 'gold' ? 1 : 0.2, ...bb, cell: 0.008 },
    { f: patch(shell, win, 0.0125), color: c.visor, rough: 0.045, metal: face === 'gold' ? 1 : 0.55, ...bb, cell: 0.008 },
    // A crest over the top, vents at the chin, and the round ends at the ears.
    { f: patch(shell, both((x) => abs(x) - 0.017, (_x, y) => HY + 0.09 - y), 0.011), color: c.trim, rough: 0.3, ...bb, cell: 0.007 },
    { f: patch(shell, twin(any(...[0, 1, 2].map(i => tilt(block(0.036 + i * 0.019, HY - 0.118, 0.14, 0.0045, 0.02, 0.05, 0.003), [0.036, HY - 0.118, 0.14], 0, -0.35)))), 0.004), color: '#0d0d14', rough: 0.6, ...bb, cell: 0.005 },
    { f: twin(any(side(post(HY - 0.012, 0.158, -0.012, 0.05, 0.02, 0.01)), side(post(HY - 0.012, 0.17, -0.012, 0.034, 0.02, 0.008)))), color: '#191922', rough: 0.35, metal: 0.4, ...bb, cell: 0.008 },
    { f: twin(side((x, y, z) => hypot(hypot(x - HY + 0.012, z + 0.012) - 0.041, y - 0.18) - 0.0048)), color: c.light, rough: 0.3, glow: 1, ...bb, cell: 0.0055 },
    { f: rod([0, 1.36, -0.005], [0, 1.47, 0], 0.06, 0.066), color: '#14141c', rough: 0.8, grain: 0.7, ...B([-0.1, 1.33, -0.1], [0.1, 1.5, 0.1]) },
  ];
  if (face === 'slits') out.push({ f: patch(glass, twin(any(tilt(block(0.064, HY + 0.012, 0.13, 0.036, 0.0095, 0.08, 0.004), [0.064, HY + 0.012, 0.13], 0, 0.24), tilt(block(0.099, HY - 0.014, 0.12, 0.012, 0.0055, 0.09, 0.003), [0.1, HY - 0.014, 0.12], 0, 0.24))), 0.0125), color: c.light, rough: 0.3, glow: 0.7, ...bb, cell: 0.004 });
  if (face === 'band') out.push({ f: patch(glass, both((_x, y) => abs(y - HY - 0.006) - 0.0058, (x) => abs(x) - 0.112), 0.0125), color: c.light, rough: 0.3, glow: 1, ...bb, cell: 0.005 });
  if (ears !== 'none') {
    const tall = ears === 'fox' ? 0.2 : 0.145, lean = ears === 'fox' ? -0.22 : -0.3, ear = (s: number): Sdf => tilt((x, y, z) => cone(0, 0, 0, tall * s, 0.056 * s, 0.004, 0.006)((x - 0.088), y - (HY + 0.105), (z + 0.02) * 1.75) * 0.7, [0.088, HY + 0.1, -0.02], -0.1, lean), eb = B([-0.24, 1.62, -0.12], [0.24, 1.95, 0.1]);
    out.push({ f: twin(ear(1)), color: c.helmet, rough: 0.22, ...eb, cell: 0.009 }, { f: twin(both((x, y, z) => ear(0.94)(x, y - 0.004, z - 0.013), (_x, _y, z) => -z - 0.012)), color: c.trim, rough: 0.3, ...eb, cell: 0.005 }, { f: twin(both((x, y, z) => ear(0.6)(x, y - 0.012, z - 0.026), (_x, _y, z) => -z - 0.004)), color: c.light, rough: 0.3, glow: 0.42, ...eb, cell: 0.0042 });
  }
  return out;
}
const glove = (color: string, wrist: V, to: V, curl: V): Part[] => { // a palm and four bent fingers round something
  const f: Sdf[] = [egg(...wrist, 0.042, 0.05, 0.036)]; const up: V = [0, 1, 0];
  for (let i = 0; i < 4; i++) { const k = (i - 1.5) * 0.0215, a: V = [wrist[0] + to[0] * 0.03, wrist[1] + up[1] * k, wrist[2] + to[2] * 0.03], b: V = [wrist[0] + to[0] * 0.075, wrist[1] + k, wrist[2] + to[2] * 0.075], c: V = [b[0] + curl[0] * 0.05, b[1], b[2] + curl[2] * 0.05]; f.push(rod(a, b, 0.0145, 0.013), rod(b, c, 0.013, 0.0115)); }
  return [{ f: melt(0.012, ...f), color, rough: 0.55, grain: 0.5, ...B([wrist[0] - 0.15, wrist[1] - 0.08, wrist[2] - 0.15], [wrist[0] + 0.15, wrist[1] + 0.08, wrist[2] + 0.15]), cell: 0.0075 }];
};

/** The city runner: a short padded jacket, sneakers, cat ears on the helmet, and a hoverboard. */
export function neon(): Part[] {
  const c: Look = { trousers: '#34334a', jacket: '#ff3d8b', trim: '#17171f', shoe: '#f2f1f7', sole: '#ffffff', helmet: '#f4f3f8', visor: '#0b0a16', light: '#39f0ff', metal: '#d8dbe8', under: '#1a1a24' };
  const quilt = (f: Sdf): Sdf => (x, y, z) => f(x, y, z) - 0.013 * (Math.sqrt(abs(sin(((y - 0.012 * abs(x) * 8) * Math.PI) / 0.074))) - 0.62);
  const trunk = quilt(melt(0.07, egg(0, 1.215, -0.008, 0.2, 0.17, 0.146), egg(0, 1.12, 0, 0.196, 0.1, 0.146), rod([-0.145, 1.33, -0.015], [0.145, 1.33, -0.015], 0.086))), bb = B([-0.29, 0.98, -0.21], [0.29, 1.45, 0.21]);
  const open: Sdf = (x, y, z) => max(abs(x) - 0.026 - max(0, y - 1.2) * 0.16, -z), L = sleeve([0.185, 1.325, -0.015], [0.335, 1.105, -0.075], [0.232, 0.985, 0.075], 0.084, 0.066, 0.012), R = sleeve([-0.185, 1.325, -0.015], [-0.315, 1.105, -0.02], [-0.372, 0.94, 0.11], 0.084, 0.064, 0.012);
  const board = (f: Sdf) => tilt(f, [-0.5, 0, 0.17], 0.06, 0.05), bx = -0.485, bz = 0.165, deck = board((x, y, z) => { const e = abs(y - 0.66) - 0.42, w = 0.112 - 0.0; return max(hypot(x - bx, max(e, 0)) - w, abs(z - bz - max(0, e) * 0.5) - 0.0125) - 0.006; }), db = B([-0.72, 0.02, 0.02], [-0.26, 1.36, 0.34]);
  return [...legs(c), ...helmet(c, 'cat', 'slits'),
    { f: melt(0.03, egg(0, 1.17, 0, 0.168, 0.22, 0.122), rod([0, 1.3, 0.02], [0, 1.42, 0.0], 0.09, 0.075)), color: c.under, rough: 0.7, grain: 0.7, ...B([-0.2, 0.93, -0.16], [0.2, 1.46, 0.16]) },
    { f: (x, y, z) => max(trunk(x, y, z), -open(x, y, z)), color: c.jacket, rough: 0.34, grain: 0.25, ...bb },
    { f: any(L, R), color: c.jacket, rough: 0.34, grain: 0.25, ...B([-0.47, 0.86, -0.18], [0.45, 1.44, 0.2]) },
    // The hem and the cuffs in black, a stand-up collar and the hood behind it.
    { f: band(1.042, 0.026, 0.196, 0.15), color: c.trim, rough: 0.7, grain: 0.8, ...B([-0.22, 1, -0.18], [0.22, 1.09, 0.18]), cell: 0.01 },
    { f: any(rod([0.262, 1.014, 0.036], [0.232, 0.985, 0.075], 0.062), rod([-0.36, 0.968, 0.088], [-0.372, 0.94, 0.112], 0.058)), color: c.trim, rough: 0.7, grain: 0.8, ...B([-0.46, 0.86, -0.05], [0.33, 1.1, 0.19]), cell: 0.01 },
    { f: (x, y, z) => max(melt(0.03, (X: number, Y: number, Z: number) => hypot(hypot(X, (Z + 0.012) * 1.05) - 0.112, (Y - 1.425 + Z * 0.16) * 0.72) - 0.04, egg(0, 1.38, -0.165, 0.14, 0.095, 0.075))(x, y, z), -max(abs(x) - 0.05, -z)), color: c.trim, rough: 0.42, grain: 0.3, ...B([-0.19, 1.24, -0.27], [0.19, 1.52, 0.17]) },
    // Zips that shine, a strap over the chest with its buckle, a patch on the arm.
    { f: (x, y, z) => max(abs(trunk(x, y, z)) - 0.0065, abs(abs(x) - 0.03 - max(0, y - 1.2) * 0.16) - 0.0055, -z, y - 1.4), color: c.light, rough: 0.3, glow: 0.8, ...B([-0.09, 1.0, 0.05], [0.09, 1.42, 0.21]), cell: 0.005 },
    { f: patch(trunk, (x, y) => abs(x * 0.62 + y - 1.21) - 0.017, 0.007), color: '#15151d', rough: 0.55, grain: 0.6, ...bb, cell: 0.009 },
    { f: move(block(0, 0, 0, 0.03, 0.024, 0.012, 0.006), -0.085, 1.262, 0.142, 1, -0.3), color: c.metal, rough: 0.25, metal: 1, ...B([-0.14, 1.22, 0.1], [-0.03, 1.31, 0.18]), cell: 0.006 },
    { f: patch(any(L, R), ball(0.29, 1.285, 0.02, 0.05), 0.005), color: '#ffd23f', rough: 0.4, ...B([0.2, 1.2, -0.08], [0.36, 1.36, 0.12]), cell: 0.008 },
    ...glove('#1b1b26', [-0.392, 0.905, 0.15], [-0.55, 0, 0.55], [-0.3, 0, -0.95]),
    { f: deck, color: '#1c1b29', rough: 0.3, ...db, cell: 0.012 },
    { f: board((x, y, z) => { const e = max(0, abs(y - 0.66) - 0.42), d = hypot(x - bx, e) - 0.115; return hypot(d, z - bz - e * 0.5) - 0.007; }), color: '#ff4fa0', rough: 0.3, glow: 0.95, ...db, cell: 0.0075 },
    { f: board(any(...[0.3, 1.02].map(y => block(bx, y, bz + 0.024, 0.07, 0.075, 0.014, 0.012)))), color: '#e9e8f1', rough: 0.3, metal: 0.4, ...db, cell: 0.01 }, { f: board(any(...[0.3, 1.02].map(y => block(bx, y, bz + 0.038, 0.045, 0.05, 0.006, 0.005)))), color: c.light, rough: 0.3, glow: 1, ...db, cell: 0.008 },
    { f: board(any(...[0.5, 0.57, 0.64, 0.71, 0.78].map((y, i) => tilt(block(bx, y, bz + 0.019, 0.05 - abs(i - 2) * 0.007, 0.011, 0.004, 0.003), [bx, y, bz], 0, 0.5)))), color: '#ff3d8b', rough: 0.35, ...db, cell: 0.007 },
  ];
}
/** The sky explorer: a hood and a mask with fox ears, a tunic with a sash, boots, a staff with a crystal. */
export function sky(): Part[] {
  const c: Look = { trousers: '#3b3340', jacket: '#e9dcc2', trim: '#d9a441', shoe: '#6b4430', sole: '#33231d', helmet: '#f1ead9', visor: '#10131f', light: '#ffc65a', metal: '#f0c264', under: '#b5432f' };
  const trunk = melt(0.06, egg(0, 1.2, -0.004, 0.172, 0.2, 0.124), rod([-0.14, 1.33, -0.01], [0.14, 1.33, -0.01], 0.07), egg(0, 1.02, 0, 0.155, 0.12, 0.118)), flare = (x: number, y: number, z: number) => { const t = max(0, 0.99 - y), w = 1 + 0.045 * t * 6 * sin(atan2(z, x) * 9 + 2 * t); return hypot(x / ((0.166 + t * 0.34) * w), (z + t * 0.08) / ((0.128 + t * 0.38) * w)) - 1; }, skirt: Sdf = (x, y, z) => max(flare(x, y, z) * 0.13, y - 1.0, 0.71 + (z > 0 ? 0.05 : -0.06) - 0.07 * abs(sin(atan2(z, x) * 2.5)) - y, 0.045 + (0.99 - y) * 0.3 - max(abs(x + 0.015), -z * 3));
  // The cape hangs from the shoulders and blows to the side.
  const cape: Sdf = (x, y, z) => { const t = max(0, 1.4 - y), cx = t * t * 0.34 + t * 0.03, w = 0.17 + t * 0.2, u = (x - cx) / w, zz = -0.135 - t * 0.2 - 0.035 * t * sin(u * 7 + y * 5) - 0.02 * sin(u * 13 - y * 3) * t + 0.1 * u * u * (1 - t * 0.8); return max(abs(z - zz) * 0.8 - 0.011, (abs(u) - 1) * w * 0.8, y - 1.42, 0.3 + 0.05 * sin(u * 5) + 0.09 * u - y); };
  const L = sleeve([0.165, 1.325, -0.01], [0.315, 1.1, -0.06], [0.235, 0.96, 0.08], 0.068, 0.052), R = sleeve([-0.165, 1.325, -0.01], [-0.31, 1.12, 0.0], [-0.375, 1.09, 0.19], 0.068, 0.05), arms = cloth(any(L, R), 0.004), bb = B([-0.26, 0.85, -0.18], [0.26, 1.44, 0.18]);
  const hood = both(melt(0.07, egg(0, HY + 0.015, -0.03, 0.192, 0.205, 0.205), egg(0, HY + 0.1, -0.15, 0.09, 0.085, 0.12), egg(0, 1.41, -0.06, 0.18, 0.09, 0.15), twin(tilt((x, y, z) => cone(0, 0, 0, 0.17, 0.072, 0.012, 0.01)(x - 0.1, y - HY - 0.13, (z + 0.03) * 1.6) * 0.72, [0.1, HY + 0.13, -0.03], -0.12, -0.28))), (x, y, z) => -egg(0, HY, 0.03, 0.172, 0.185, 0.2)(x, y, z), (x, y, z) => -egg(0, HY - 0.01, 0.2, 0.15, 0.185, 0.17)(x, y, z));
  const S = (y: number): V => [-0.455, y, 0.24], coil = vine(Array.from({ length: 40 }, (_, i) => { const t = i / 39, a = t * 15; return [-0.455 + Math.cos(a) * 0.026, 1.38 + t * 0.26, 0.24 + sin(a) * 0.026] as V; }), 0.0075, 0.006);
  return [...legs(c, { boots: true, knee: false }), ...helmet(c, 'none', 'slits').filter((_, i) => i !== 3),
    { f: cloth(trunk, 0.0026), color: c.jacket, rough: 0.78, grain: 0.9, ...bb }, { f: skirt, color: c.jacket, rough: 0.85, grain: 0.9, ...B([-0.36, 0.55, -0.34], [0.36, 1.02, 0.34]), cell: 0.0095 }, { f: (x, y, z) => max(abs(flare(x, y, z) * 0.13) - 0.006, abs(0.745 + (z > 0 ? 0.05 : -0.06) - 0.07 * abs(sin(atan2(z, x) * 2.5)) - y) - 0.012, 0.045 + (0.99 - y) * 0.3 - max(abs(x + 0.015), -z * 3)), color: c.metal, rough: 0.45, metal: 0.7, ...B([-0.36, 0.55, -0.34], [0.36, 1.02, 0.34]), cell: 0.007 },
    { f: cape, color: '#2350b8', rough: 0.88, grain: 1, ...B([-0.3, 0.12, -0.62], [0.95, 1.46, 0.14]), cell: 0.0095 }, { f: melt(0.03, (x: number, y: number, z: number) => hypot(hypot(x, (z + 0.01) * 1.1) - 0.12, (y - 1.405) * 0.8) - 0.034), color: '#2350b8', rough: 0.88, grain: 1, ...B([-0.2, 1.33, -0.2], [0.2, 1.48, 0.2]) }, { f: egg(0, 1.395, 0.142, 0.024, 0.024, 0.012), color: c.metal, rough: 0.25, metal: 1, ...B([-0.04, 1.36, 0.1], [0.04, 1.43, 0.17]), cell: 0.006 },
    { f: arms, color: c.under, rough: 0.8, grain: 0.9, ...B([-0.46, 0.86, -0.16], [0.42, 1.42, 0.28]) },
    { f: any(rod([0.268, 1.018, 0.02], [0.24, 0.968, 0.072], 0.061, 0.056), rod([-0.335, 1.11, 0.075], [-0.372, 1.092, 0.18], 0.06, 0.054)), color: '#6b4430', rough: 0.5, grain: 0.6, ...B([-0.46, 0.88, -0.06], [0.35, 1.2, 0.26]), cell: 0.01 },
    { f: any(tilt(band(1.0, 0.01, 0.01, 0.01), [0, 1, 0], 0, 0), rod([-0.337, 1.109, 0.08], [-0.34, 1.108, 0.088], 0.064), rod([-0.368, 1.094, 0.168], [-0.37, 1.093, 0.176], 0.0585)), color: c.metal, rough: 0.3, metal: 1, ...B([-0.46, 1.0, 0.0], [-0.25, 1.2, 0.26]), cell: 0.008 },
    { f: hood, color: '#2350b8', rough: 0.9, grain: 1, ...B([-0.3, 1.3, -0.32], [0.3, 1.98, 0.2]) },
    { f: patch(trunk, (x, y) => abs(-x * 0.8 + y - 1.2) - 0.03, 0.01), color: '#b5432f', rough: 0.8, grain: 0.9, ...bb, cell: 0.01 }, { f: patch(trunk, (x, y) => abs(abs(-x * 0.8 + y - 1.2) - 0.03) - 0.005, 0.0125), color: c.metal, rough: 0.4, metal: 0.7, ...bb, cell: 0.007 },
    { f: move(any(block(0, 0, 0, 0.05, 0.045, 0.025, 0.012)), 0.13, 0.95, 0.115, 1, 0.5), color: '#6b4430', rough: 0.5, grain: 0.6, ...B([0.05, 0.88, 0.06], [0.22, 1.02, 0.2]), cell: 0.009 },
    ...glove('#4b3226', [-0.398, 1.085, 0.215], [-0.8, 0, 0.35], [-0.1, 0, -0.9]),
    { f: vine([S(0.02), S(0.6), S(1.2), S(1.62)], 0.0165, 0.013), color: '#5a3b2a', rough: 0.6, grain: 0.8, ...B([-0.5, 0, 0.2], [-0.41, 1.66, 0.28]), cell: 0.008 }, { f: coil, color: c.metal, rough: 0.28, metal: 1, ...B([-0.52, 1.34, 0.17], [-0.38, 1.7, 0.31]), cell: 0.0065 },
    { f: any(vine(curve([-0.455, 1.6, 0.24], [-0.56, 1.7, 0.24], [-0.49, 1.87, 0.24]), 0.013, 0.006), vine(curve([-0.455, 1.6, 0.24], [-0.35, 1.7, 0.24], [-0.42, 1.87, 0.24]), 0.013, 0.006)), color: c.metal, rough: 0.28, metal: 1, ...B([-0.6, 1.55, 0.2], [-0.3, 1.92, 0.28]), cell: 0.007 },
    { f: (x, y, z) => { const a = abs(x + 0.455), b = abs(y - 1.76), d = abs(z - 0.24); return max(a * 0.8 + d * 0.6, a * 0.6 + d * 0.8, 0) * 0.92 + b * 0.38 - 0.034; }, color: '#7ff4e2', rough: 0.1, glow: 1, ...B([-0.53, 1.62, 0.17], [-0.38, 1.9, 0.31]), cell: 0.0065 },
  ];
}
/** The pilot: a space suit with panels, a golden visor and a pack with hoses. */
export function space(): Part[] {
  const c: Look = { trousers: '#eceef4', jacket: '#eceef4', trim: '#ff7a2e', shoe: '#2b2f3d', sole: '#e8eaf2', helmet: '#f5f6fa', visor: '#ffb648', light: '#5fd4ff', metal: '#c9cfdd', under: '#3a4152' };
  const trunk = melt(0.07, egg(0, 1.2, 0, 0.198, 0.2, 0.15), rod([-0.15, 1.33, -0.01], [0.15, 1.33, -0.01], 0.084), egg(0, 1.03, 0, 0.17, 0.12, 0.13)), bb = B([-0.28, 0.88, -0.2], [0.28, 1.45, 0.2]);
  const L = sleeve([0.185, 1.325, -0.01], [0.34, 1.11, -0.05], [0.4, 0.92, 0.09], 0.083, 0.062, 0.004, 0.03), R = sleeve([-0.185, 1.325, -0.01], [-0.35, 1.12, -0.06], [-0.24, 0.98, 0.08], 0.083, 0.064, 0.004, 0.03);
  const rings = any(rod([0.366, 1.03, 0.012], [0.372, 1.01, 0.026], 0.073), rod([-0.305, 1.066, -0.008], [-0.29, 1.05, 0.012], 0.074)), pack = melt(0.03, block(0, 1.2, -0.215, 0.165, 0.2, 0.075, 0.045), block(0, 1.36, -0.2, 0.11, 0.07, 0.06, 0.03));
  return [...legs(c), ...helmet(c, 'none', 'gold'),
    { f: cloth(trunk, 0.0022), color: c.jacket, rough: 0.6, grain: 0.7, ...bb }, { f: any(L, R), color: c.jacket, rough: 0.6, grain: 0.7, ...B([-0.46, 0.84, -0.18], [0.5, 1.44, 0.2]) },
    { f: patch(trunk, both((x, y) => abs(abs(x) - 0.128 + (1.2 - y) * 0.14) - 0.026, (_x, _y, z) => -z), 0.006), color: c.trim, rough: 0.5, grain: 0.5, ...bb, cell: 0.009 }, { f: rings, color: c.trim, rough: 0.4, ...B([-0.42, 0.95, -0.12], [0.48, 1.16, 0.14]), cell: 0.009 },
    { f: block(0, 1.225, 0.152, 0.078, 0.052, 0.022, 0.012), color: '#2a2f3e', rough: 0.35, metal: 0.3, ...B([-0.1, 1.15, 0.1], [0.1, 1.3, 0.2]), cell: 0.008 }, { f: block(-0.02, 1.235, 0.175, 0.042, 0.026, 0.004, 0.003), color: c.light, rough: 0.2, glow: 0.8, ...B([-0.08, 1.19, 0.15], [0.05, 1.28, 0.2]), cell: 0.005 }, { f: any(...[0, 1, 2].map(i => ball(0.045, 1.258 - i * 0.022, 0.176, 0.007))), color: c.trim, rough: 0.3, glow: 0.8, ...B([0.03, 1.2, 0.15], [0.07, 1.28, 0.2]), cell: 0.004 },
    { f: (x, y, z) => hypot(hypot(x, z) - 0.125, (y - 1.435) * 0.8) - 0.026, color: c.metal, rough: 0.28, metal: 1, ...B([-0.18, 1.38, -0.18], [0.18, 1.49, 0.18]), cell: 0.009 },
    { f: pack, color: '#dfe3ec', rough: 0.4, ...B([-0.2, 0.96, -0.33], [0.2, 1.47, -0.1]) }, { f: twin(vine(curve([0.1, 1.1, 0.14], [0.26, 1.0, 0.1], [0.17, 1.16, -0.2], 14), 0.014)), color: '#3a4152', rough: 0.5, ...B([-0.28, 0.98, -0.25], [0.28, 1.2, 0.2]), cell: 0.008 },
    ...glove('#2b2f3d', [0.408, 0.885, 0.115], [0.05, 0, 0.6], [-0.7, 0, -0.1]), { f: rod([0.396, 0.935, 0.08], [0.405, 0.905, 0.1], 0.062), color: c.metal, rough: 0.3, metal: 0.8, ...B([0.3, 0.82, 0], [0.5, 1, 0.2]), cell: 0.009 }, { f: rod([-0.25, 0.99, 0.068], [-0.236, 0.975, 0.085], 0.064), color: c.metal, rough: 0.3, metal: 0.8, ...B([-0.34, 0.88, 0], [-0.15, 1.08, 0.17]), cell: 0.009 },
  ];
}
void floor;
const out = new URL('./models/', import.meta.url).pathname, want = process.argv.slice(2);
for (const [name, make] of Object.entries({ neon, sky, space })) { if (want.length && !want.includes(name)) continue;
  const t = Date.now(), parts = make().map(p => ({ ...p, cell: p.cell ?? 0.0125 })), m = await sculpt(parts, { error: 0.0007, rays: 48, reach: 0.6 }); fs.writeFileSync(`${out}${name}.bin`, zlib.gzipSync(pack(m), { level: 9 })); console.log(name, m.idx.length / 3, 'triangles', Math.round((Date.now() - t) / 1000), 's'); }
