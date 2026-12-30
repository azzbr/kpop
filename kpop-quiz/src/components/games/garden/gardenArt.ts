// Word Garden's drawings: twelve kinds of flowers for every garden, and the four landscapes.
import { TAU, ball, canvas, circle, dark, down, face, light, oval, paintAt, picture, star } from '../art/kit';
import type { Ctx } from '../art/kit';

const HUES = ['#ff6b81', '#ffb020', '#9775fa', '#ff8fd0', '#4dabf7', '#ff7a45', '#f783ac', '#ffd43b', '#b197fc', '#38c9a4', '#ff5d8f', '#74c0fc'];
/** A flower's head, about 1 in radius: `n` picks petals and colour. */
export function bloom(c: Ctx, n: number, smile = true) {
  const col = HUES[n % 12], kind = n % 4; c.lineJoin = 'round'; c.strokeStyle = dark(col, 0.35); c.lineWidth = 0.05;
  if (kind === 0) for (let i = 0; i < 8; i++) paintAt(c, 0, 0, () => { c.fillStyle = down(c, -1, -0.2, light(col, 0.35), col); oval(c, 0, -0.64, 0.27, 0.36); c.fill(); c.stroke(); }, 1, (i / 8) * TAU);
  else if (kind === 1) { for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) paintAt(c, 0, 0, () => { c.fillStyle = r ? light(col, 0.25) : col; circle(c, 0, r ? -0.42 : -0.6, r ? 0.28 : 0.36); c.fill(); c.stroke(); }, 1, ((i + r * 0.5) / 6) * TAU); }
  else if (kind === 2) for (let i = 0; i < 5; i++) paintAt(c, 0, 0, () => { c.fillStyle = down(c, -1, -0.1, light(col, 0.4), col); c.beginPath(); c.moveTo(0, -0.1); c.bezierCurveTo(-0.62, -0.42, -0.42, -1.05, 0, -0.86); c.bezierCurveTo(0.42, -1.05, 0.62, -0.42, 0, -0.1); c.fill(); c.stroke(); }, 1, (i / 5) * TAU);
  else { c.fillStyle = col; star(c, 0, 0, 0.98, 0.58, 10); c.fill(); c.stroke(); c.fillStyle = light(col, 0.35); star(c, 0, 0, 0.7, 0.42, 10, 0); c.fill(); }
  const mid = col === '#ffd43b' || col === '#ffb020' ? '#a8622c' : '#ffd43b'; c.fillStyle = ball(c, 0, 0, 0.38, mid, 0.2); circle(c, 0, 0, 0.37); c.fill(); c.strokeStyle = dark(mid, 0.3); c.stroke();
  if (smile) face(c, 0, -0.03, 0.27, { mood: 'happy', ink: '#3b2050' });
}
/** A plant in a pot: 0 = seed, 1 = bud, 2 = flower. */
export function pot(c: Ctx, n: number, stage: 0 | 1 | 2) {
  if (stage) { c.strokeStyle = '#3fae57'; c.lineWidth = 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0.4); c.lineTo(0, stage === 2 ? -0.2 : 0.02); c.stroke(); c.fillStyle = '#58c26a'; for (const s of [-1, 1]) { oval(c, s * 0.2, 0.18, 0.2, 0.09, s * -0.5); c.fill(); } }
  if (stage === 1) { c.fillStyle = ball(c, 0, -0.1, 0.2, HUES[n % 12]); oval(c, 0, -0.12, 0.15, 0.2); c.fill(); c.fillStyle = '#3fae57'; oval(c, 0, 0.02, 0.15, 0.09); c.fill(); }
  c.fillStyle = down(c, 0.35, 0.95, '#f2a26b', '#c96f3d'); c.beginPath(); c.moveTo(-0.4, 0.45); c.lineTo(0.4, 0.45); c.lineTo(0.28, 0.95); c.lineTo(-0.28, 0.95); c.closePath(); c.fill(); c.fillStyle = '#ffba86'; c.fillRect(-0.46, 0.34, 0.92, 0.16); c.fillStyle = '#6b3d2e'; oval(c, 0, 0.35, 0.36, 0.05); c.fill();
  if (stage === 2) paintAt(c, 0, -0.38, () => bloom(c, n), 0.55);
}
const cache = new Map<string, string>();
const pic = (k: string, draw: (c: Ctx) => void, unit = 74) => { let s = cache.get(k); if (!s) cache.set(k, s = picture(draw, unit)); return s; };
export const potPicture = (n: number, stage: 0 | 1 | 2) => pic(`p${stage ? n % 12 : 0}${stage}`, c => pot(c, n, stage), 80);
export const bloomPicture = (n: number) => pic(`b${n % 12}`, c => bloom(c, n));

const SKY: [string, string, string][] = [['#9adcff', '#dff5ff', '#8fd873'], ['#ffd6e8', '#fff1de', '#a5dc7f'], ['#7fe0c4', '#d9fbe8', '#3fae6a'], ['#2b2560', '#6a4fa8', '#4b3f8f']];
/** The landscape behind the puzzle. */
export function landscape(garden: number, w: number, h: number): HTMLCanvasElement {
  const k = canvas(w, h), c = k.getContext('2d')!, [top, low, hill] = SKY[garden - 1], night = garden === 4; let s = garden * 91; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.fillStyle = down(c, 0, h * 0.75, top, low); c.fillRect(0, 0, w, h);
  if (night) { for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; circle(c, rnd() * w, rnd() * h * 0.6, 0.8 + rnd() * 1.6); c.fill(); } c.fillStyle = '#fff6cf'; circle(c, w * 0.84, h * 0.11, Math.min(w, h) * 0.06); c.fill(); }
  else { c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 4; i++) { const x = w * (0.1 + i * 0.28), y = h * (0.06 + rnd() * 0.14), r = 16 + rnd() * 16; for (const [a, b, q] of [[-1.2, 0.2, 0.7], [0, -0.2, 1.1], [1.2, 0.2, 0.8]]) { circle(c, x + a * r, y + b * r, q * r); c.fill(); } } }
  for (const [y, a, t] of [[0.6, 26, 0.22], [0.72, 34, 0.08], [0.86, 24, 0]] as const) { c.fillStyle = light(hill, t); c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 12; x += 12) c.lineTo(x, h * y + Math.sin(x * 0.008 + y * 20) * a + Math.sin(x * 0.019 + y * 7) * a * 0.4); c.lineTo(w, h); c.fill(); }
  for (let i = 0; i < 46; i++) { const x = rnd() * w, y = h * (0.7 + rnd() * 0.3), r = 5 + (y / h - 0.65) * 26; c.strokeStyle = dark(hill, 0.2); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + r); c.lineTo(x, y); c.stroke(); paintAt(c, x, y, () => bloom(c, Math.floor(rnd() * 12), false), r); }
  if (garden === 3) for (const x of [0.03, 0.97]) for (let i = 0; i < 7; i++) paintAt(c, w * x, h * 0.32, () => { c.fillStyle = i % 2 ? '#2f9e6a' : '#3ab57b'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(70, -52, 150, 26); c.quadraticCurveTo(70, 4, 0, 0); c.fill(); }, Math.min(1.2, w / 700), (i / 7) * TAU + 0.3);
  return k;
}
