// Tiny Town's drawings. A square is a diamond 2 units wide and 2 × K units tall, seen from above and in front.
// x runs down to the right, y down to the left, z up; one square is 1 × 1 in x and y, its middle at 0,0.
import { TAU, ball, box as roundBox, circle, dark, down, light, oval, poly } from '../art/kit';
import type { Ctx } from '../art/kit';
import { bloom } from '../garden/gardenArt';
import type { Kind, Tile } from '../tinyTownLogic';

export const K = 0.62;
export const iso = (x: number, y: number, z = 0): [number, number] => [x - y, (x + y) * K - z];
type P3 = [number, number, number];
const shape = (c: Ctx, fill: string | CanvasGradient, pts: P3[]) => { c.fillStyle = fill; poly(c, pts.map(p => iso(...p))); c.fill(); };
const edge = (c: Ctx, ink: string, w = 0.03) => { c.strokeStyle = ink; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); };
/** A box from (x0,y0) to (x1,y1), z0 to z1: light from the left. */
export function block(c: Ctx, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, col: string, ink = dark(col, 0.45), top = light(col, 0.25)) {
  shape(c, light(col, 0.05), [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]); edge(c, ink);
  shape(c, dark(col, 0.17), [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]); edge(c, ink);
  shape(c, top, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]); edge(c, ink);
}
/** Flat things on the front-left wall (y = y1): a window from x a…b, z low…high. */
const left = (c: Ctx, y: number, a: number, b: number, z0: number, z1: number, fill: string) => { shape(c, fill, [[a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1]]); };
const right = (c: Ctx, x: number, a: number, b: number, z0: number, z1: number, fill: string) => { shape(c, fill, [[x, a, z0], [x, b, z0], [x, b, z1], [x, a, z1]]); };
const ground = (c: Ctx, r = 0.62) => { c.fillStyle = 'rgba(20,60,50,.24)'; oval(c, 0.1, 0.06, r, r * K); c.fill(); };

export const ROOF = ['#ff6b6b', '#4dabf7', '#ffb020', '#9775fa', '#38b27b', '#ff85b8'];
const WALL = ['#fff1dc', '#eaf4ff', '#fff6d6', '#f3ecff', '#e8faef', '#ffeef5'];

// ── the ground ──
export function lawn(c: Ctx, odd: boolean) { shape(c, odd ? '#8fdc78' : '#9be584', [[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]]); }
/** `side` says which neighbours (right-down, left-down, left-up, right-up) are water too. */
export function water(c: Ctx, side: boolean[]) {
  const g = 0.09, x1 = side[0] ? 0.5 : 0.5 - g, y1 = side[1] ? 0.5 : 0.5 - g, x0 = side[2] ? -0.5 : -0.5 + g, y0 = side[3] ? -0.5 : -0.5 + g;
  shape(c, '#f6e2ad', [[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]]);
  shape(c, '#3f9fdc', [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]]); shape(c, '#6cc6f4', [[x0, y0 + (side[3] ? 0 : 0.07), 0], [x1, y0 + (side[3] ? 0 : 0.07), 0], [x1, y1, 0], [x0 + (side[2] ? 0 : 0.07), y1, 0], [x0 + (side[2] ? 0 : 0.07), y0 + (side[3] ? 0 : 0.07), 0]]);
}
/** `side` as above, for roads. */
export function road(c: Ctx, side: boolean[], bridge: boolean) {
  const w = 0.27, arms: [boolean, number, number, number, number][] = [[side[0], 0, -w, 0.5, w], [side[1], -w, 0, w, 0.5], [side[2], -0.5, -w, 0, w], [side[3], -w, -0.5, w, 0]];
  const all = (grow: number, fill: string, z: number) => { shape(c, fill, [[-w - grow, -w - grow, z], [w + grow, -w - grow, z], [w + grow, w + grow, z], [-w - grow, w + grow, z]]); for (const [on, a, b, d, e] of arms) if (on) { const h = a === 0 || d === 0 ? (b === -w && e === w) : false, gx = h ? 0 : grow, gy = h ? grow : 0; shape(c, fill, [[a - gx, b - gy, z], [d + gx, b - gy, z], [d + gx, e + gy, z], [a - gx, e + gy, z]]); } };
  if (bridge) {
    all(0.05, '#8a5a3a', 0.02); all(0.03, '#c98549', 0.13); all(-0.03, '#e3a669', 0.14);
    c.strokeStyle = 'rgba(110,62,28,.5)'; c.lineWidth = 0.025; const along = side[0] || side[2]; for (let k = -0.42; k <= 0.42; k += 0.14) { const a = along ? iso(k, -0.24, 0.14) : iso(-0.24, k, 0.14), b = along ? iso(k, 0.24, 0.14) : iso(0.24, k, 0.14); if (Math.abs(k) > 0.27 && !(along ? side[k > 0 ? 0 : 2] : side[k > 0 ? 1 : 3])) continue; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    return;
  }
  all(0.055, '#c9ab7c', 0); all(0, '#f4e3c1', 0.012);
  c.fillStyle = 'rgba(180,140,90,.4)'; for (const [x, y] of [[-0.12, 0.05], [0.1, -0.1], [0.05, 0.14]]) { oval(c, ...iso(x, y), 0.05, 0.026); c.fill(); }
}

// ── things that stand ──
export function house(c: Ctx, t: Tile, night: boolean) {
  const r = 0.34, wall = WALL[t.color], roof = ROOF[t.color], ink = '#6d4a5e', fl = 0.46, top = t.floors * fl, glass = night ? '#ffe27a' : '#8fd3ff';
  ground(c); block(c, -r, -r, r, r, 0, top, wall, ink);
  for (let f = 0; f < t.floors; f++) {
    const z = f * fl; if (f) { left(c, r, -r, r, z - 0.02, z + 0.02, dark(wall, 0.12)); right(c, r, -r, r, z - 0.02, z + 0.02, dark(wall, 0.22)); }
    if (f) { left(c, r + 0.002, -0.24, -0.06, z + 0.13, z + 0.35, glass); edge(c, ink, 0.022); } else { left(c, r + 0.002, -0.25, -0.05, 0, 0.3, dark(roof, 0.15)); edge(c, ink, 0.022); c.fillStyle = '#ffe066'; circle(c, ...iso(-0.09, r, 0.14), 0.022); c.fill(); }
    left(c, r + 0.002, 0.07, 0.25, z + 0.13, z + 0.35, glass); edge(c, ink, 0.022); right(c, r + 0.002, -0.24, -0.06, z + 0.13, z + 0.35, night ? '#ffd35c' : '#74bfee'); edge(c, ink, 0.022); right(c, r + 0.002, 0.06, 0.24, z + 0.13, z + 0.35, night ? '#ffd35c' : '#74bfee'); edge(c, ink, 0.022);
  }
  const o = r + 0.09, h = top + 0.46; // a pointed roof that hangs over a little
  shape(c, light(roof, 0.12), [[-o, o, top - 0.03], [o, o, top - 0.03], [0, 0, h]]); edge(c, dark(roof, 0.4)); shape(c, dark(roof, 0.12), [[o, -o, top - 0.03], [o, o, top - 0.03], [0, 0, h]]); edge(c, dark(roof, 0.4));
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.03; for (const k of [0.35, 0.65]) { c.beginPath(); c.moveTo(...iso(-o * (1 - k), o * (1 - k), top + (h - top) * k)); c.lineTo(...iso(o * (1 - k), o * (1 - k), top + (h - top) * k)); c.stroke(); }
  if (t.floors % 2) { const [x, y] = iso(0.14, -0.12, top + 0.3); c.fillStyle = '#d98a6a'; c.fillRect(x - 0.05, y - 0.2, 0.1, 0.24); c.strokeStyle = ink; c.lineWidth = 0.025; c.strokeRect(x - 0.05, y - 0.2, 0.1, 0.24); }
}
export function tree(c: Ctx, n: number) {
  ground(c, 0.46); const k = n % 4;
  if (k === 3) { c.fillStyle = '#7a4b2c'; c.fillRect(-0.05, -0.2, 0.1, 0.22); for (let i = 0; i < 3; i++) { const y = -0.12 - i * 0.26, w = 0.42 - i * 0.1; c.fillStyle = ['#2c8f6c', '#34a17a', '#3fb58b'][i]; c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y + 0.16, w, y); c.lineTo(0, y - 0.46); c.closePath(); c.fill(); edge(c, '#1c5f4a', 0.028); } return; }
  c.fillStyle = '#8a5a3a'; c.fillRect(-0.06, -0.32, 0.12, 0.36); const g = ['#4cbf6b', '#63c95a', '#3fb07a'][k], pts: [number, number, number][] = [[-0.2, -0.46, 0.25], [0.22, -0.44, 0.24], [0, -0.72, 0.3]];
  c.strokeStyle = '#2b7a49'; c.lineWidth = 0.06; for (const [x, y, r] of pts) { circle(c, x, y, r); c.stroke(); } for (const [x, y, r] of pts) { c.fillStyle = ball(c, x, y, r, g, 0); circle(c, x, y, r); c.fill(); }
  if (k === 1) for (const [x, y] of [[-0.24, -0.4], [0.2, -0.36], [0.04, -0.7], [-0.1, -0.6]]) { c.fillStyle = '#ff5d5d'; circle(c, x, y, 0.045); c.fill(); }
}
export function flowers(c: Ctx, n: number) {
  shape(c, '#7ccf66', [[-0.4, -0.4, 0], [0.4, -0.4, 0], [0.4, 0.4, 0], [-0.4, 0.4, 0]]); edge(c, '#5aa94e', 0.03);
  [[-0.24, -0.24], [0.02, -0.26], [0.26, -0.2], [-0.27, 0.02], [0, 0], [0.26, 0.05], [-0.2, 0.26], [0.06, 0.26]].forEach(([x, y], i) => { const [a, b] = iso(x, y, 0.16); c.strokeStyle = '#3f9d4e'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(a, b + 0.16); c.lineTo(a, b); c.stroke(); c.save(); c.translate(a, b); c.scale(0.125, 0.115); bloom(c, n * 3 + i, false); c.restore(); });
}
export function lamp(c: Ctx, night: boolean) { ground(c, 0.22); c.strokeStyle = '#3d3f63'; c.lineWidth = 0.085; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.82); c.stroke(); c.fillStyle = '#3d3f63'; oval(c, 0, 0.01, 0.14, 0.07); c.fill(); c.fillStyle = night ? '#fff3a3' : '#fff'; circle(c, 0, -0.92, 0.145); c.fill(); edge(c, '#3d3f63', 0.045); c.fillStyle = '#3d3f63'; oval(c, 0, -1.06, 0.12, 0.05); c.fill(); }
export function shop(c: Ctx, t: Tile, night: boolean) {
  const r = 0.36, col = ROOF[t.color], ink = '#6d4a5e'; ground(c); block(c, -r, -r, r, r, 0, 0.56, '#fff6e6', ink); left(c, r + 0.002, -0.28, 0.04, 0.08, 0.36, night ? '#ffe27a' : '#a8e0ff'); edge(c, ink, 0.022); left(c, r + 0.002, 0.1, 0.27, 0, 0.36, dark(col, 0.1)); edge(c, ink, 0.022); right(c, r + 0.002, -0.26, 0.22, 0.12, 0.36, night ? '#ffd35c' : '#8fcdf0'); edge(c, ink, 0.022);
  const n = 6; for (let i = 0; i < n; i++) { const a = -r + (i / n) * r * 2, b = a + (r * 2) / n; shape(c, i % 2 ? '#fff' : col, [[a, r, 0.56], [b, r, 0.56], [b, r + 0.16, 0.4], [a, r + 0.16, 0.4]]); shape(c, i % 2 ? '#e9e4f0' : dark(col, 0.14), [[r, a, 0.56], [r, b, 0.56], [r + 0.16, b, 0.4], [r + 0.16, a, 0.4]]); }
  shape(c, light(col, 0.3), [[-r, -r, 0.58], [r, -r, 0.58], [r, r, 0.58], [-r, r, 0.58]]); edge(c, ink);
  const [x, y] = iso(0, 0, 0.88); c.fillStyle = '#6d4a5e'; c.fillRect(x - 0.02, y, 0.04, 0.22); c.fillStyle = col; circle(c, x, y - 0.06, 0.2); c.fill(); edge(c, '#fff', 0.045); c.fillStyle = '#fff'; c.beginPath(); // a cupcake sign
  c.moveTo(x - 0.09, y - 0.03); c.lineTo(x + 0.09, y - 0.03); c.lineTo(x + 0.06, y + 0.07); c.lineTo(x - 0.06, y + 0.07); c.closePath(); c.fill(); circle(c, x, y - 0.09, 0.085); c.fill();
}
export function fountain(c: Ctx) { ground(c, 0.6); c.fillStyle = '#aab3cf'; oval(c, 0, 0.04, 0.6, 0.6 * K); c.fill(); c.fillStyle = '#e6eaf7'; oval(c, 0, -0.06, 0.6, 0.6 * K); c.fill(); edge(c, '#7b86aa', 0.03); c.fillStyle = '#6cc6f4'; oval(c, 0, -0.06, 0.47, 0.47 * K); c.fill(); edge(c, '#4d9fd0', 0.03); c.fillStyle = down(c, -0.55, 0, '#f4f6fd', '#b8c0da'); roundBox(c, -0.09, -0.55, 0.18, 0.52, 0.06); c.fill(); edge(c, '#7b86aa', 0.03); c.fillStyle = '#e6eaf7'; oval(c, 0, -0.55, 0.24, 0.1); c.fill(); edge(c, '#7b86aa', 0.03); }
export function mill(c: Ctx) { ground(c, 0.52); c.fillStyle = down(c, -1.3, 0.1, '#ffffff', '#f1e2cf'); c.beginPath(); c.moveTo(-0.32, 0.06); c.lineTo(-0.2, -1.05); c.lineTo(0.2, -1.05); c.lineTo(0.32, 0.06); c.quadraticCurveTo(0, 0.24, -0.32, 0.06); c.fill(); edge(c, '#8c6b57', 0.035); c.fillStyle = '#ff7a6b'; c.beginPath(); c.moveTo(-0.26, -1.02); c.quadraticCurveTo(0, -1.62, 0.26, -1.02); c.quadraticCurveTo(0, -0.92, -0.26, -1.02); c.fill(); edge(c, '#a13b34', 0.035); c.fillStyle = '#9a5b3c'; c.beginPath(); c.moveTo(-0.1, 0.13); c.lineTo(-0.1, -0.14); c.arc(0, -0.14, 0.1, Math.PI, 0); c.lineTo(0.1, 0.13); c.fill(); }
export function sails(c: Ctx, a: number) { c.save(); c.translate(0, -1.02); for (let i = 0; i < 4; i++) { c.save(); c.rotate(a + (i / 4) * TAU); c.fillStyle = '#fff'; c.fillRect(0.02, -0.66, 0.19, 0.56); c.strokeStyle = '#8c6b57'; c.lineWidth = 0.025; c.strokeRect(0.02, -0.66, 0.19, 0.56); c.beginPath(); for (const y of [-0.52, -0.38, -0.24]) { c.moveTo(0.02, y); c.lineTo(0.21, y); } c.stroke(); c.lineWidth = 0.05; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.7); c.stroke(); c.restore(); } c.fillStyle = '#ffd43b'; circle(c, 0, 0, 0.08); c.fill(); edge(c, '#8c6b57', 0.03); c.restore(); }
export function playground(c: Ctx, t: number) {
  shape(c, '#ffdf9e', [[-0.44, -0.44, 0], [0.44, -0.44, 0], [0.44, 0.44, 0], [-0.44, 0.44, 0]]); edge(c, '#e0b25f', 0.03);
  // Slide
  c.lineCap = 'round'; c.strokeStyle = '#4263eb'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(...iso(-0.3, 0.1)); c.lineTo(...iso(-0.3, 0.1, 0.62)); c.moveTo(...iso(-0.3, 0.3)); c.lineTo(...iso(-0.3, 0.3, 0.62)); for (const z of [0.16, 0.32, 0.48]) { c.moveTo(...iso(-0.3, 0.1, z)); c.lineTo(...iso(-0.3, 0.3, z)); } c.stroke();
  shape(c, '#ff6b81', [[-0.3, 0.1, 0.6], [-0.3, 0.3, 0.6], [0.2, 0.36, 0.04], [0.2, 0.16, 0.04]]); edge(c, '#b83a52', 0.03); shape(c, '#ffb3bf', [[-0.3, 0.15, 0.6], [-0.3, 0.25, 0.6], [0.2, 0.31, 0.05], [0.2, 0.21, 0.05]]);
  // Swing
  const a = Math.sin(t * 2.6) * 0.32; c.strokeStyle = '#38b27b'; c.lineWidth = 0.055; c.beginPath(); c.moveTo(...iso(-0.3, -0.34)); c.lineTo(...iso(-0.3, -0.24, 0.74)); c.lineTo(...iso(0.3, -0.24, 0.74)); c.lineTo(...iso(0.3, -0.34)); c.stroke();
  const [tx, ty] = iso(0, -0.24, 0.74), sx = tx + Math.sin(a) * 0.5, sy = ty + Math.cos(a) * 0.5; c.strokeStyle = '#6d4a5e'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(tx - 0.08, ty); c.lineTo(sx - 0.08, sy); c.moveTo(tx + 0.08, ty); c.lineTo(sx + 0.08, sy); c.stroke(); c.fillStyle = '#ffb020'; c.fillRect(sx - 0.13, sy - 0.02, 0.26, 0.06);
}
export function lighthouse(c: Ctx, night: boolean) { ground(c, 0.5); c.fillStyle = '#b9c2da'; oval(c, 0, 0.02, 0.46, 0.27); c.fill(); edge(c, '#7b86aa', 0.03); const w = (z: number) => 0.3 - z * 0.085; for (let i = 0; i < 5; i++) { const a = i * 0.28, b = a + 0.28; c.fillStyle = i % 2 ? '#fff' : '#ff5d5d'; c.beginPath(); c.moveTo(-w(a), -a); c.quadraticCurveTo(0, -a + 0.13, w(a), -a); c.lineTo(w(b), -b); c.quadraticCurveTo(0, -b + 0.13, -w(b), -b); c.closePath(); c.fill(); edge(c, '#8c2f3d', 0.025); } c.fillStyle = '#3d3f63'; oval(c, 0, -1.4, 0.26, 0.1); c.fill(); c.fillStyle = night ? '#fff3a3' : '#cfefff'; c.fillRect(-0.14, -1.64, 0.28, 0.24); c.strokeStyle = '#3d3f63'; c.lineWidth = 0.035; c.strokeRect(-0.14, -1.64, 0.28, 0.24); c.fillStyle = '#ff5d5d'; c.beginPath(); c.moveTo(-0.2, -1.62); c.quadraticCurveTo(0, -1.98, 0.2, -1.62); c.closePath(); c.fill(); edge(c, '#8c2f3d', 0.03); }
export function clock(c: Ctx, night: boolean) { const r = 0.27; ground(c, 0.54); block(c, -0.36, -0.36, 0.36, 0.36, 0, 0.16, '#d9d3ea', '#6d5f8f'); block(c, -r, -r, r, r, 0.16, 1.45, '#f5e9d7', '#7d5f52'); for (const f of [left, right]) { const v = f === left ? r + 0.002 : r + 0.002; f(c, v, -0.1, 0.1, 0.18, 0.5, '#8a5a3a'); edge(c, '#5b3a28', 0.022); }
  for (const s of [-1, 1]) { const [x, y] = s < 0 ? iso(0, r, 1.17) : iso(r, 0, 1.17); c.save(); c.translate(x, y); c.transform(1, s < 0 ? K : -K, 0, 1, 0, 0); c.fillStyle = night ? '#fff3a3' : '#fff'; circle(c, 0, 0, 0.18); c.fill(); edge(c, '#5b3a28', 0.04); c.strokeStyle = '#3b2050'; c.lineWidth = 0.032; c.beginPath(); c.moveTo(0, -0.11); c.lineTo(0, 0); c.lineTo(0.08, 0.05); c.stroke(); c.restore(); }
  const o = r + 0.06; shape(c, '#6f8df5', [[-o, o, 1.44], [o, o, 1.44], [0, 0, 2.05]]); edge(c, '#34489c'); shape(c, '#4e6bd6', [[o, -o, 1.44], [o, o, 1.44], [0, 0, 2.05]]); edge(c, '#34489c'); c.fillStyle = '#ffd43b'; circle(c, ...iso(0, 0, 2.09), 0.055); c.fill(); }
export function wheel(c: Ctx, a: number, night: boolean) {
  ground(c, 0.6); const R = 0.72, cy = -0.98; c.strokeStyle = '#6d5fc7'; c.lineWidth = 0.075; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.34, 0.06); c.lineTo(0, cy); c.lineTo(0.34, 0.06); c.stroke(); c.fillStyle = '#d9d3ea'; oval(c, 0, 0.06, 0.5, 0.14); c.fill(); edge(c, '#6d5f8f', 0.03);
  c.strokeStyle = '#ff85b8'; c.lineWidth = 0.055; circle(c, 0, cy, R); c.stroke(); c.lineWidth = 0.022; circle(c, 0, cy, R * 0.8); c.stroke(); c.beginPath(); for (let i = 0; i < 8; i++) { const q = a + (i / 8) * TAU; c.moveTo(0, cy); c.lineTo(Math.cos(q) * R, cy + Math.sin(q) * R); } c.stroke();
  for (let i = 0; i < 8; i++) { const q = a + (i / 8) * TAU, x = Math.cos(q) * R, y = cy + Math.sin(q) * R, col = ROOF[i % 6]; c.fillStyle = night ? light(col, 0.25) : col; roundBox(c, x - 0.105, y - 0.02, 0.21, 0.17, 0.05); c.fill(); edge(c, dark(col, 0.4), 0.025); c.fillStyle = '#fff'; c.fillRect(x - 0.07, y + 0.015, 0.14, 0.055); } c.fillStyle = '#ffd43b'; circle(c, 0, cy, 0.1); c.fill(); edge(c, '#6d5fc7', 0.035);
}
export function balloon(c: Ctx, t: number, color: number) {
  c.fillStyle = 'rgba(20,60,50,.2)'; oval(c, 0.05, 0.04, 0.3, 0.17); c.fill(); const y = -0.62 - Math.sin(t * 1.3) * 0.1; c.strokeStyle = '#8a6a4a'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(0, 0.02); c.lineTo(0, y); c.stroke();
  c.fillStyle = '#c98549'; roundBox(c, -0.12, y - 0.04, 0.24, 0.18, 0.04); c.fill(); edge(c, '#7a4b2c', 0.028); c.beginPath(); c.moveTo(-0.1, y - 0.04); c.lineTo(-0.26, y - 0.4); c.moveTo(0.1, y - 0.04); c.lineTo(0.26, y - 0.4); c.strokeStyle = '#7a4b2c'; c.stroke();
  const cy = y - 0.82, col = ROOF[color % 6]; for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.2; c.save(); c.beginPath(); c.moveTo(-0.14, y - 0.32); c.bezierCurveTo(-0.62, cy + 0.12, -0.5, cy - 0.5, 0, cy - 0.5); c.bezierCurveTo(0.5, cy - 0.5, 0.62, cy + 0.12, 0.14, y - 0.32); c.closePath(); c.clip(); c.fillStyle = i % 2 ? '#fff' : col; c.beginPath(); c.ellipse((a + 0.1) * 1.02, cy, 0.125 - Math.abs(a + 0.1) * 0.05, 0.62, 0, 0, TAU); c.fill(); c.fillRect((a) * 1.02, cy - 0.6, 0.21, 1.2); c.restore(); }
  c.beginPath(); c.moveTo(-0.14, y - 0.32); c.bezierCurveTo(-0.62, cy + 0.12, -0.5, cy - 0.5, 0, cy - 0.5); c.bezierCurveTo(0.5, cy - 0.5, 0.62, cy + 0.12, 0.14, y - 0.32); c.closePath(); edge(c, dark(col, 0.4), 0.035); c.fillStyle = 'rgba(255,255,255,.35)'; oval(c, -0.2, cy - 0.2, 0.09, 0.18, 0.35); c.fill();
}
/** Things that don't move, for sprites and buttons. */
export function still(c: Ctx, t: Tile, n: number, night: boolean) {
  if (t.kind === 'house') house(c, t, night); else if (t.kind === 'tree') tree(c, n); else if (t.kind === 'flowers') flowers(c, n); else if (t.kind === 'lamp') lamp(c, night); else if (t.kind === 'shop') shop(c, t, night);
  else if (t.kind === 'fountain') fountain(c); else if (t.kind === 'windmill') mill(c); else if (t.kind === 'lighthouse') lighthouse(c, night); else if (t.kind === 'clock') clock(c, night);
}
export const MOVES = new Set<Kind>(['playground', 'wheel', 'balloon']);
export const NAMES: Record<Kind, string> = { grass: 'Clear', road: 'Road', house: 'House', tree: 'Tree', flowers: 'Flowers', water: 'Water', lamp: 'Lamp', shop: 'Shop', fountain: 'Fountain', windmill: 'Windmill', playground: 'Playground', lighthouse: 'Lighthouse', clock: 'Clock tower', wheel: 'Big wheel', balloon: 'Balloon' };
/** A piece on its own little diamond, about 1 in radius, for the buttons. */
export function pieceIcon(c: Ctx, kind: Kind, color: number) {
  const tall: Partial<Record<Kind, number>> = { house: 0.72, tree: 0.86, shop: 0.8, lamp: 0.8, fountain: 0.95, windmill: 0.62, playground: 0.95, lighthouse: 0.58, clock: 0.54, wheel: 0.56, balloon: 0.5 }, z = tall[kind] ?? 0.95;
  c.translate(0, kind === 'road' || kind === 'water' || kind === 'flowers' || kind === 'grass' ? 0.1 : 0.62); c.scale(z, z); lawn(c, true);
  if (kind === 'road') road(c, [true, false, true, false], false); else if (kind === 'water') water(c, [false, false, false, false]); else if (kind === 'playground') playground(c, 0.3); else if (kind === 'wheel') wheel(c, 0.2, false); else if (kind === 'balloon') balloon(c, 0, color); else if (kind !== 'grass') still(c, { kind, floors: 1, color }, 1, false);
  if (kind === 'windmill') sails(c, 0.4);
}
