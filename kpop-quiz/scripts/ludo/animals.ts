// The six animals as little toy figures, about 1.5 squares tall, looking along +z. Our own designs.
import { any, ball, both, carve, cone, curve, egg, melt, patch, rod, tilt, twin, vine, block, ring } from './sculpt';
import type { Part, Sdf, V } from './sculpt';

const box = (lo: V, hi: V) => ({ lo, hi });
const HEAD: V[] = [[-0.56, 0.56, -0.46], [0.56, 1.66, 0.56]];
const VELVET = { rough: 0.86, grain: 0.55 }, SHINY = { rough: 0.08 };
const HY = 0.98; // middle of the head

/** Body, coat, arms and feet are alike; the coat takes the colour of the land. */
function body(fur: string, belly: string, o: { feet?: string } = {}): Part[] {
  const coat = melt(0.09, cone(0, 0.16, 0, 0.6, 0.21, 0.13, 0.055), egg(0, 0.3, 0, 0.275, 0.2, 0.255));
  const sleeve = twin(rod([0.17, 0.53, 0.02], [0.3, 0.34, 0.12], 0.072, 0.088)), hand = twin(ball(0.318, 0.29, 0.15, 0.076));
  return [
    { f: melt(0.05, coat, sleeve), color: '#ffffff', rough: 0.72, grain: 1, coat: 1, ...box([-0.44, 0.06, -0.34], [0.44, 0.7, 0.34]) },
    { f: hand, color: fur, ...VELVET, ...box([-0.42, 0.2, 0.05], [0.42, 0.38, 0.25]) },
    { f: twin(melt(0.04, egg(0.135, 0.115, 0.06, 0.115, 0.075, 0.16))), color: o.feet ?? belly, ...VELVET, ...box([-0.27, 0.02, -0.12], [0.27, 0.2, 0.24]) },
    // A stand in the colour of the land, with a golden rim, a knitted scarf and two buttons.
    { f: cone(0, 0.015, 0, 0.06, 0.36, 0.33, 0.015), color: '#ffffff', rough: 0.22, coat: 0.9, ...box([-0.4, 0, -0.4], [0.4, 0.08, 0.4]) },
    { f: ring(0, 0.032, 0, 0.372, 0.017), color: '#ffc94d', rough: 0.24, metal: 1, ...box([-0.41, 0, -0.41], [0.41, 0.06, 0.41]), cell: 0.014 },
    { f: melt(0.03, (x, y, z) => ring(0, 0.625, 0, 0.165, 0.052)(x, y + 0.012 * Math.sin(Math.atan2(z, x) * 9), z), rod([0.1, 0.58, 0.17], [0.145, 0.42, 0.262], 0.05, 0.056)), color: '#fff6e4', rough: 0.9, grain: 1, coat: 0.5, ...box([-0.24, 0.34, -0.24], [0.24, 0.7, 0.34]) },
    { f: any(ball(-0.03, 0.44, 0.215, 0.026), ball(-0.03, 0.33, 0.258, 0.026)), color: '#ffd666', rough: 0.2, metal: 1, ...box([-0.07, 0.29, 0.17], [0.01, 0.48, 0.3]), cell: 0.009 },
  ];
}
/** Big shining eyes with two lights in them. */
function eyes(x: number, y: number, z: number, r = 0.078, ink = '#1d1230'): Part[] {
  return [
    { f: twin(egg(x, y, z, r, r * 1.16, r * 0.72)), color: ink, ...SHINY, ...box([-x - r - 0.02, y - r * 1.3, z - r], [x + r + 0.02, y + r * 1.3, z + r]), cell: 0.014 },
    { f: any(ball(-x - r * 0.3, y + r * 0.45, z + r * 0.6, r * 0.27), ball(x - r * 0.3, y + r * 0.45, z + r * 0.6, r * 0.27), ball(-x + r * 0.32, y - r * 0.42, z + r * 0.6, r * 0.13), ball(x + r * 0.32, y - r * 0.42, z + r * 0.6, r * 0.13)), color: '#ffffff', rough: 0.3, glow: 0.35, ...box([-x - r, y - r, z], [x + r, y + r, z + r]), cell: 0.007 },
  ];
}
const smile = (y: number, z: number, w = 0.062, ink = '#3a1a2c'): Part => ({ f: vine([-1, -0.6, -0.2, 0.2, 0.6, 1].map(t => [t * w, y + t * t * w * 0.62, z - t * t * 0.022] as V), 0.0105), color: ink, rough: 0.5, ...box([-w - 0.03, y - 0.03, z - 0.06], [w + 0.03, y + w, z + 0.03]), cell: 0.0075 });
const nose = (y: number, z: number, color: string, r = 0.042): Part => ({ f: egg(0, y, z, r * 1.2, r * 0.86, r * 0.8), color, ...SHINY, ...box([-r * 1.4, y - r, z - r], [r * 1.4, y + r, z + r]), cell: 0.01 });
const cheeks = (on: Sdf, x: number, y: number, z: number, color = '#ff8fa0'): Part => ({ f: patch(on, twin(ball(x, y, z, 0.075)), 0.006), color, ...VELVET, ...box([-x - 0.1, y - 0.1, z - 0.1], [x + 0.1, y + 0.1, z + 0.1]), cell: 0.014 });

function fox(): Part[] {
  const skull = melt(0.1, egg(0, HY, 0, 0.37, 0.315, 0.31), egg(0, HY - 0.09, 0.2, 0.17, 0.12, 0.2), twin(egg(0.27, HY - 0.1, 0.05, 0.14, 0.12, 0.12)));
  const ear = (s: number, o = 0) => tilt(cone(0.215, HY + 0.17, -0.02, HY + 0.52, 0.135 * s, 0.018, 0.02 - o), [0.215, HY + 0.2, 0], 0.05, -0.2);
  const tail = melt(0.12, egg(0.02, 0.36, -0.42, 0.15, 0.24, 0.14), rod([0, 0.18, -0.24], [0.02, 0.26, -0.4], 0.07, 0.12));
  return [...body('#f47a3a', '#5b2c22', { feet: '#5b2c22' }),
    { f: melt(0.06, skull, twin(ear(1))), color: '#f4753a', ...VELVET, ...box(...HEAD as [V, V]) },
    { f: patch(skull, twin(melt(0.06, egg(0.17, HY - 0.16, 0.2, 0.19, 0.13, 0.25), egg(0.02, HY - 0.13, 0.36, 0.13, 0.075, 0.2)))), color: '#fff6ea', ...VELVET, ...box([-0.46, 0.66, -0.1], [0.46, 1, 0.5]), cell: 0.015 },
    { f: both((x, y, z) => twin(ear(1))(x, y, z) - 0.013, (_x, y) => HY + 0.38 - y), color: '#4a2320', ...VELVET, ...box([-0.46, 1.3, -0.2], [0.46, 1.68, 0.2]), cell: 0.013 },
    { f: twin(tilt(egg(0.215, HY + 0.25, 0.085, 0.068, 0.13, 0.04), [0.215, HY + 0.2, 0], 0.05, -0.2)), color: '#ffd9c2', ...VELVET, ...box([-0.36, 1.05, 0], [0.36, 1.42, 0.18]), cell: 0.016 },
    { f: tail, color: '#f4753a', ...VELVET, ...box([-0.2, 0.08, -0.62], [0.24, 0.66, -0.16]) },
    { f: patch(tail, (_x, y) => 0.47 - y + 0.02 * Math.sin(_x * 40), 0.012), color: '#fff6ea', ...VELVET, ...box([-0.2, 0.42, -0.62], [0.24, 0.66, -0.2]) },
    ...eyes(0.15, HY + 0.02, 0.262), nose(HY - 0.055, 0.405, '#2a1522', 0.044), smile(HY - 0.145, 0.375, 0.05), cheeks(skull, 0.27, HY - 0.09, 0.2)];
}
function cat(): Part[] {
  const skull = melt(0.1, egg(0, HY, 0, 0.375, 0.32, 0.315), twin(egg(0.2, HY - 0.1, 0.1, 0.17, 0.14, 0.16)));
  const ear = tilt(cone(0.225, HY + 0.18, 0, HY + 0.44, 0.13, 0.022, 0.024), [0.225, HY + 0.2, 0], 0.08, -0.22);
  const stripe = any(rod([0, HY + 0.36, 0.1], [0, HY + 0.17, 0.4], 0.034, 0.022), twin(rod([0.085, HY + 0.36, 0.06], [0.082, HY + 0.2, 0.36], 0.028, 0.018)), twin(rod([0.44, HY + 0.02, 0.02], [0.27, HY + 0.0, 0.34], 0.03, 0.016)), twin(rod([0.44, HY - 0.09, 0.04], [0.29, HY - 0.08, 0.34], 0.03, 0.016)));
  const puff = twin(egg(0.058, HY - 0.115, 0.31, 0.083, 0.066, 0.07));
  const hair = twin(any(rod([0.13, HY - 0.1, 0.34], [0.41, HY - 0.05, 0.36], 0.0085, 0.005), rod([0.13, HY - 0.13, 0.34], [0.41, HY - 0.15, 0.36], 0.0085, 0.005)));
  return [...body('#ff9d45', '#fff4e2'),
    { f: melt(0.07, skull, twin(ear)), color: '#ff9d45', ...VELVET, ...box(...HEAD as [V, V]) },
    { f: patch(skull, stripe, 0.012), color: '#b9521a', ...VELVET, ...box([-0.44, 0.84, -0.05], [0.44, 1.34, 0.42]), cell: 0.015 },
    { f: twin(tilt(egg(0.225, HY + 0.255, 0.082, 0.07, 0.115, 0.038), [0.225, HY + 0.2, 0], 0.08, -0.22)), color: '#ffc0c4', ...VELVET, ...box([-0.38, 1.08, 0], [0.38, 1.42, 0.18]), cell: 0.016 },
    { f: melt(0.03, puff, egg(0, HY - 0.175, 0.28, 0.07, 0.05, 0.06)), color: '#fff6ea', ...VELVET, ...box([-0.17, 0.74, 0.18], [0.17, 0.96, 0.42]), cell: 0.015 },
    { f: hair, color: '#ffffff', rough: 0.4, ...box([-0.44, 0.8, 0.3], [0.44, 0.96, 0.4]), cell: 0.0075 },
    { f: vine([...curve([0, 0.16, -0.24], [0.05, 0.1, -0.6], [0.2, 0.42, -0.5]), [0.24, 0.58, -0.42]], 0.062, 0.055), color: '#ff9d45', ...VELVET, ...box([-0.1, 0.03, -0.64], [0.34, 0.68, -0.18]) },
    ...eyes(0.158, HY + 0.035, 0.27), nose(HY - 0.068, 0.375, '#f0647c', 0.034), cheeks(skull, 0.265, HY - 0.105, 0.19)];
}
function panda(): Part[] {
  const skull = melt(0.1, egg(0, HY, 0, 0.39, 0.33, 0.325), twin(egg(0.22, HY - 0.11, 0.08, 0.17, 0.14, 0.17)));
  const spot = twin(tilt(egg(0.158, HY + 0.015, 0.28, 0.098, 0.125, 0.12), [0.158, HY, 0.28], 0, 0.42));
  return [...body('#2c2740', '#2c2740', { feet: '#2c2740' }),
    { f: skull, color: '#fbfaf6', ...VELVET, ...box(...HEAD as [V, V]) },
    { f: twin(melt(0.02, ball(0.275, HY + 0.29, -0.01, 0.125))), color: '#2c2740', ...VELVET, ...box([-0.42, 1.12, -0.16], [0.42, 1.42, 0.14]) },
    { f: patch(skull, spot, 0.009), color: '#2c2740', ...VELVET, ...box([-0.3, 0.84, 0.12], [0.3, 1.16, 0.42]), cell: 0.014 },
    { f: egg(0, HY - 0.115, 0.29, 0.115, 0.085, 0.085), color: '#ffffff', ...VELVET, ...box([-0.13, 0.76, 0.18], [0.13, 0.96, 0.4]), cell: 0.016 },
    { f: ball(0, 0.27, -0.28, 0.085), color: '#fbfaf6', ...VELVET, ...box([-0.1, 0.16, -0.4], [0.1, 0.38, -0.18]) },
    ...eyes(0.155, HY + 0.02, 0.292, 0.066), nose(HY - 0.075, 0.372, '#231b33', 0.036), smile(HY - 0.135, 0.372, 0.044), cheeks(skull, 0.28, HY - 0.1, 0.19)];
}
function frog(): Part[] {
  const skull = melt(0.12, egg(0, HY - 0.04, 0, 0.41, 0.27, 0.33), twin(ball(0.19, HY + 0.2, 0.08, 0.135)));
  const grin = vine(Array.from({ length: 13 }, (_, i) => { const t = (i - 6) / 6; return [t * 0.27, HY - 0.135 + t * t * 0.08, 0.345 - t * t * 0.14] as V; }), 0.016);
  return [...body('#58c766', '#58c766', { feet: '#ffb340' }),
    { f: carve(skull, grin, 0.02), color: '#5ccb69', rough: 0.42, grain: 0.35, ...box(...HEAD as [V, V]), cell: 0.018 },
    { f: vine(Array.from({ length: 13 }, (_, i) => { const t = (i - 6) / 6; return [t * 0.262, HY - 0.135 + t * t * 0.08, 0.331 - t * t * 0.14] as V; }), 0.0125), color: '#1f5a32', rough: 0.5, ...box([-0.3, 0.8, 0.14], [0.3, 0.96, 0.38]), cell: 0.0085 },
    { f: patch(skull, egg(0, HY - 0.26, 0.2, 0.3, 0.12, 0.3), 0.006), color: '#d8f5a8', rough: 0.45, grain: 0.35, ...box([-0.34, 0.62, -0.1], [0.34, 0.88, 0.4]), cell: 0.018 },
    { f: patch(skull, any(ball(0.02, HY + 0.24, -0.06, 0.07), ball(-0.14, HY + 0.13, -0.24, 0.08), ball(0.22, HY + 0.08, -0.25, 0.09), ball(0.36, HY + 0.02, -0.08, 0.055), ball(-0.36, HY + 0.05, -0.05, 0.06)), 0.007), color: '#37a34c', rough: 0.42, grain: 0.35, ...box([-0.46, 0.86, -0.4], [0.46, 1.34, 0.06]), cell: 0.018 },
    { f: twin(egg(0.192, HY + 0.225, 0.155, 0.096, 0.1, 0.075)), color: '#fffdf2', rough: 0.12, ...box([-0.3, 1.08, 0.06], [0.3, 1.34, 0.26]), cell: 0.014 },
    ...eyes(0.188, HY + 0.22, 0.204, 0.055), { f: twin(ball(0.032, HY - 0.028, 0.324, 0.0095)), color: '#1f5a32', rough: 0.5, ...box([-0.06, 0.92, 0.3], [0.06, 0.98, 0.35]), cell: 0.006 }, cheeks(skull, 0.3, HY - 0.085, 0.21)];
}
function monkey(): Part[] {
  const skull = melt(0.09, egg(0, HY + 0.02, -0.02, 0.35, 0.325, 0.31), egg(0, HY - 0.13, 0.13, 0.21, 0.14, 0.18));
  const mask = twin(melt(0.05, egg(0.1, HY + 0.045, 0.28, 0.145, 0.15, 0.16), egg(0.05, HY - 0.14, 0.28, 0.19, 0.12, 0.2)));
  return [...body('#a8683c', '#f5cfa0', { feet: '#f5cfa0' }),
    { f: melt(0.05, skull, melt(0.03, rod([0, HY + 0.3, 0.05], [0.04, HY + 0.43, 0.1], 0.05, 0.018), rod([-0.02, HY + 0.3, 0.03], [-0.07, HY + 0.41, 0.06], 0.045, 0.016))), color: '#a5653a', ...VELVET, ...box(...HEAD as [V, V]) },
    { f: twin(egg(0.375, HY + 0.01, -0.02, 0.125, 0.135, 0.065)), color: '#a5653a', ...VELVET, ...box([-0.52, 0.82, -0.1], [0.52, 1.16, 0.08]) },
    { f: twin(egg(0.395, HY + 0.01, 0.022, 0.078, 0.09, 0.045)), color: '#f7d3a6', ...VELVET, ...box([-0.49, 0.88, -0.03], [0.49, 1.1, 0.08]), cell: 0.016 },
    { f: patch(skull, mask, 0.012), color: '#f7d3a6', ...VELVET, ...box([-0.28, 0.68, 0.05], [0.28, 1.2, 0.4]), cell: 0.018 },
    { f: vine([...curve([0, 0.18, -0.22], [0, 0.02, -0.62], [0.12, 0.38, -0.56]), ...curve([0.12, 0.38, -0.56], [0.17, 0.56, -0.52], [0.18, 0.52, -0.38], 6).slice(1), [0.17, 0.42, -0.36]], 0.046, 0.04), color: '#a5653a', ...VELVET, ...box([-0.1, 0.02, -0.68], [0.28, 0.62, -0.16]), cell: 0.018 },
    ...eyes(0.118, HY + 0.045, 0.28, 0.07), { f: twin(ball(0.026, HY - 0.075, 0.324, 0.011)), color: '#6b3a22', rough: 0.5, ...box([-0.06, 0.87, 0.29], [0.06, 0.94, 0.35]), cell: 0.007 }, smile(HY - 0.18, 0.323, 0.078), cheeks(skull, 0.2, HY - 0.095, 0.24)];
}
function unicorn(): Part[] {
  const skull = melt(0.12, egg(0, HY + 0.02, -0.02, 0.35, 0.32, 0.305), egg(0, HY - 0.12, 0.2, 0.2, 0.145, 0.19));
  const ear = tilt(cone(0.235, HY + 0.2, -0.02, HY + 0.43, 0.075, 0.016, 0.022), [0.235, HY + 0.2, 0], 0, -0.3);
  const horn: Sdf = (x, y, z) => { const a = HY + 0.29, t = (y - a) / 0.36, r = 0.062 * (1 - t) + 0.008, px = x, pz = z - 0.1 - t * 0.07, q = Math.atan2(pz, px); return Math.max(Math.hypot(px, pz) - r - 0.009 * Math.cos(q * 2 - y * 62) * (1 - t * 0.7), a - 0.04 - y, y - a - 0.355) * 0.7; };
  const lock = (pts: V[], r: number, color: string): Part => { const lo = [9, 9, 9] as V, hi = [-9, -9, -9] as V; for (const p of pts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - r * 1.4); hi[i] = Math.max(hi[i], p[i] + r * 1.4); } return { f: (x, y, z) => vine(pts, r, r * 0.45)(x, y, z) - 0.006 * Math.sin((x + y * 0.6) * 70), color, rough: 0.55, grain: 0.4, lo, hi, cell: 0.018 }; };
  return [...body('#ffc2e2', '#fff', { feet: '#d58bd0' }),
    { f: melt(0.05, skull, twin(ear)), color: '#ffc6e4', ...VELVET, ...box(...HEAD as [V, V]) },
    { f: patch(skull, egg(0, HY - 0.15, 0.34, 0.2, 0.115, 0.16), 0.008), color: '#fff0f8', ...VELVET, ...box([-0.22, 0.7, 0.16], [0.22, 0.96, 0.44]), cell: 0.017 },
    { f: horn, color: '#ffc845', rough: 0.2, metal: 1, ...box([-0.09, 1.22, 0.0], [0.09, 1.66, 0.28]), cell: 0.011 },
    lock(curve([-0.03, HY + 0.34, 0.12], [-0.22, HY + 0.44, 0.24], [-0.25, HY + 0.13, 0.3]), 0.075, '#7ad0ff'), lock(curve([0.03, HY + 0.34, 0.1], [0.2, HY + 0.44, 0.2], [0.29, HY + 0.18, 0.24]), 0.07, '#c49bff'),
    lock(curve([0, HY + 0.36, -0.04], [-0.05, HY + 0.42, -0.36], [-0.12, HY - 0.05, -0.36]), 0.1, '#c49bff'), lock(curve([0.05, HY + 0.33, -0.08], [0.16, HY + 0.32, -0.42], [0.1, HY - 0.16, -0.36]), 0.09, '#7ad0ff'), lock(curve([-0.05, HY + 0.1, -0.3], [-0.1, HY - 0.1, -0.44], [0, HY - 0.38, -0.32]), 0.085, '#ffe07a'),
    lock(curve([0, 0.2, -0.24], [0, 0.4, -0.56], [0.08, 0.06, -0.5]), 0.075, '#7ad0ff'), lock(curve([0.03, 0.22, -0.24], [0.16, 0.46, -0.46], [0.24, 0.12, -0.46]), 0.062, '#ffe07a'),
    ...eyes(0.17, HY + 0.03, 0.262, 0.074), { f: twin(ball(0.055, HY - 0.105, 0.378, 0.013)), color: '#d678ae', rough: 0.5, ...box([-0.09, 0.85, 0.34], [0.09, 0.9, 0.4]), cell: 0.007 }, smile(HY - 0.185, 0.372, 0.056), cheeks(skull, 0.26, HY - 0.075, 0.2, '#ff94c4')];
}
export const ANIMALS: Record<string, () => Part[]> = { cat, fox, frog, panda, monkey, unicorn };
export { block };
