// Cube Crunch's drawings: toy cubes (every colour has its own picture too), Crunch the cube eater and the playroom.
import { TAU, ball, box, circle, dark, down, face, light, oval, paintAt, poly, shadow, star } from '../art/kit';
import type { Ctx } from '../art/kit';
import { COLORS } from '../blockBlastLogic';

/** The little picture on each colour, about 1 in radius. */
const EMBLEM: ((c: Ctx) => void)[] = [
  () => {},
  c => { c.beginPath(); c.moveTo(0, 0.85); c.bezierCurveTo(-1.35, -0.05, -0.75, -1.05, 0, -0.35); c.bezierCurveTo(0.75, -1.05, 1.35, -0.05, 0, 0.85); c.fill(); },
  c => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 1.57; circle(c, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.42); c.fill(); } },
  c => { c.lineJoin = 'round'; star(c, 0, 0.04, 0.95, 0.46); c.fill(); },
  c => { c.beginPath(); c.moveTo(-0.75, 0.75); c.quadraticCurveTo(-0.95, -0.75, 0.85, -0.85); c.quadraticCurveTo(0.95, 0.85, -0.75, 0.75); c.fill(); },
  c => { c.beginPath(); c.moveTo(0, -0.95); c.bezierCurveTo(0.35, -0.35, 0.75, 0, 0.72, 0.35); c.arc(0, 0.28, 0.72, 0.1, Math.PI - 0.1); c.bezierCurveTo(-0.75, 0, -0.35, -0.35, 0, -0.95); c.fill(); },
  c => { poly(c, [[0, -0.95], [0.78, 0], [0, 0.95], [-0.78, 0]]); c.fill(); },
  c => { c.beginPath(); c.arc(0, 0, 0.88, 0.62, TAU - 0.62); c.quadraticCurveTo(0.05, 0, 0.72, 0.5); c.fill(); },
  c => { for (const [x, y] of [[-0.42, -0.3], [0.42, -0.3], [0, 0.42]]) { circle(c, x, y, 0.42); c.fill(); } },
];

/** One cube, 1 unit wide. `mood` gives it a face in place of its picture. */
export function cube(c: Ctx, color: number, mood?: 'happy' | 'open' | 'sleepy' | 'worried', grey = false) {
  const base = grey ? '#b9b3c9' : COLORS[color], g = 0.47;
  c.fillStyle = dark(base, 0.42); box(c, -g, -g + 0.05, g * 2, g * 2, 0.17); c.fill();
  c.fillStyle = down(c, -g, g, light(base, 0.28), base, dark(base, 0.12)); box(c, -g, -g, g * 2, g * 2 - 0.05, 0.17); c.fill();
  c.fillStyle = down(c, -0.34, 0.3, light(base, 0.16), light(base, 0.02)); box(c, -0.33, -0.35, 0.66, 0.63, 0.12); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.025; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.32, -0.415); c.lineTo(0.2, -0.415); c.stroke();
  if (mood) { face(c, 0, -0.05, 0.27, { mood, cheeks: 'rgba(255,255,255,.4)' }); return; }
  paintAt(c, 0, -0.015, () => { c.fillStyle = dark(base, 0.22); EMBLEM[color](c); c.translate(0, -0.1); c.fillStyle = light(base, 0.62); EMBLEM[color](c); }, 0.185);
}

/** Crunch: a round purple nibbler. `open` 0–1 is how wide his mouth is; `full` 0–1 how full his tummy is. */
export function crunchy(c: Ctx, open: number, full: number, ready: boolean) {
  const ink = '#2f1650', skin = ready ? '#8b5cf6' : '#9f8fc9';
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = 0.06;
  shadow(c, 0, 0.96, 0.75, 0.13, 0.25);
  for (const s of [-1, 1]) { c.fillStyle = dark(skin, 0.15); oval(c, s * 0.42, 0.88, 0.26, 0.13); c.fill(); c.stroke(); c.fillStyle = '#ffd43b'; poly(c, [[s * 0.38, -0.66], [s * 0.66, -1.04], [s * 0.7, -0.48]]); c.fill(); c.stroke(); }
  c.fillStyle = ball(c, 0, 0, 1, skin, 0.15); box(c, -0.86, -0.72, 1.72, 1.58, 0.58); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.2)'; for (const [x, y, r] of [[-0.6, 0.5, 0.09], [0.62, 0.36, 0.07], [0.56, 0.6, 0.1]]) { circle(c, x, y, r); c.fill(); }
  for (const s of [-1, 1]) { c.fillStyle = '#fff'; oval(c, s * 0.33, -0.32, 0.23, 0.26); c.fill(); c.stroke(); c.fillStyle = ink; circle(c, s * 0.3, -0.27, 0.12); c.fill(); c.fillStyle = '#fff'; circle(c, s * 0.26, -0.33, 0.045); c.fill(); }
  // The mouth is the meter: it fills with colour until he's ready to eat.
  const h = 0.24 + open * 0.42, y = 0.08;
  c.save(); box(c, -0.6, y, 1.2, h + 0.18, 0.22); c.fillStyle = '#4a1038'; c.fill(); c.clip();
  if (!ready) { c.fillStyle = down(c, y, y + h + 0.18, '#ffd43b', '#ff922b'); c.fillRect(-0.6, y, 1.2 * full, h + 0.18); }
  else { c.fillStyle = '#ff6b8b'; oval(c, 0, y + h + 0.16, 0.36, 0.2); c.fill(); }
  c.restore(); box(c, -0.6, y, 1.2, h + 0.18, 0.22); c.stroke();
  c.fillStyle = '#fff'; c.lineWidth = 0.035; for (const x of [-0.4, -0.13, 0.13, 0.4]) { poly(c, [[x - 0.12, y + 0.01], [x + 0.12, y + 0.01], [x, y + 0.17]]); c.fill(); c.stroke(); }
}

/** The playroom behind the board. */
export function playroom(c: Ctx, w: number, h: number, table: number) {
  c.fillStyle = down(c, 0, table, '#bfe3ff', '#e2f1ff'); c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,.5)'; const q = 76;
  for (let y = 0, i = 0; y < table; y += q * 0.6, i++) for (let x = (i % 2) * q * 0.5; x < w + q; x += q) { star(c, x, y, 9, 4.4); c.fill(); }
  c.fillStyle = down(c, table, h, '#f0b878', '#d9935a'); c.fillRect(0, table, w, h - table);
  c.fillStyle = 'rgba(255,240,215,.75)'; c.fillRect(0, table, w, 7);
  c.strokeStyle = 'rgba(140,80,40,.22)'; c.lineWidth = 3;
  for (let y = table + 44, i = 0; y < h + 40; y += 56, i++) { c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + (i % 2 ? 9 : -7), w * 0.65, y + (i % 2 ? -8 : 10), w, y); c.stroke(); }
}
export function bunting(c: Ctx, w: number) {
  const n = Math.max(6, Math.round(w / 92)), sag = 26, y0 = 6;
  const at = (t: number) => y0 + Math.sin((t * 3 % 1) * Math.PI) * sag;
  c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo((i / 60) * w, at(i / 60 * 0.9999)); c.stroke();
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = t * w, y = at(t); c.fillStyle = COLORS[1 + (i % 8)]; poly(c, [[x - 19, y - 2], [x + 19, y - 2], [x, y + 34]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; poly(c, [[x - 19, y - 2], [x - 6, y - 2], [x, y + 34]]); c.fill(); }
}
