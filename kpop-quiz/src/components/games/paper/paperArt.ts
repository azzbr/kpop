// Paper Clash's drawings: the desk, the sheet of paper, the patterns on everybody's land and the goodies.
import { TAU, ball, box, canvas, circle, dark, light, poly, star } from '../art/kit';
import type { Ctx } from '../art/kit';
import type { GoodyKind } from '../paperClashLogic';

/** Every player's land has its own pattern as well as its colour. A tile is 12 cells wide. */
const MARKS: ((c: Ctx) => void)[] = [
  c => { for (const [x, y] of [[3, 3], [9, 9]]) { star(c, x, y, 1.7, 0.8); c.fill(); } },
  c => { c.lineWidth = 1.5; for (const o of [-12, 0, 12]) for (const k of [3, 9]) { c.beginPath(); c.moveTo(o + k - 6, -1); c.lineTo(o + k + 8, 13); c.stroke(); } },
  c => { for (const [x, y] of [[3, 3], [9, 9]]) { poly(c, [[x, y - 2], [x + 1.5, y], [x, y + 2], [x - 1.5, y]]); c.fill(); } },
  c => { for (const [x, y] of [[3, 3], [9, 9]]) { circle(c, x, y, 1.45); c.fill(); } },
  c => { c.lineWidth = 0.8; for (const k of [3, 9]) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, 12); c.moveTo(0, k); c.lineTo(12, k); c.stroke(); } },
  c => { c.lineWidth = 1.1; for (const y of [3, 9]) { c.beginPath(); c.moveTo(-1.5, y + 1.5); for (let i = 0; i <= 5; i++) c.lineTo(i * 3 - 0, y + (i % 2 ? 1.5 : -1.5)); c.stroke(); } },
  c => { for (const [x, y] of [[3, 3], [9, 9]]) { c.beginPath(); c.moveTo(x, y + 1.9); c.bezierCurveTo(x - 3, y - 0.2, x - 1.6, y - 2.3, x, y - 0.8); c.bezierCurveTo(x + 1.6, y - 2.3, x + 3, y - 0.2, x, y + 1.9); c.fill(); } },
];
export function landTile(color: string, n: number, px: number): HTMLCanvasElement {
  const k = canvas(12 * px, 12 * px), c = k.getContext('2d')!; c.scale(px, px);
  c.fillStyle = color; c.fillRect(0, 0, 12, 12); c.fillStyle = c.strokeStyle = light(color, 0.2); c.lineCap = 'round'; c.lineJoin = 'round'; MARKS[n % MARKS.length](c);
  return k;
}

/** The desk under the sheet, `size` cells and a wide margin round it. */
export function desk(c: Ctx, size: number, R: number) {
  const m = size / 2;
  // Things lying about, just outside the sheet.
  const put = (a: number, d: number, rot: number, draw: () => void) => { c.save(); c.translate(m + Math.cos(a) * (R + d), m + Math.sin(a) * (R + d)); c.rotate(rot); draw(); c.restore(); };
  const crayon = (col: string) => () => { c.fillStyle = 'rgba(40,20,10,.25)'; box(c, -14, -2, 30, 6.5, 2); c.fill(); c.fillStyle = col; box(c, -15, -3, 26, 6, 1.6); c.fill(); poly(c, [[11, -2.4], [17, 0], [11, 2.4]]); c.fill(); c.fillStyle = light(col, 0.4); c.fillRect(-9, -3, 14, 6); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-15, -2.1, 26, 1); };
  const pot = (col: string) => () => { c.fillStyle = 'rgba(40,20,10,.25)'; circle(c, 1.5, 2.5, 10); c.fill(); c.fillStyle = '#f4f6fb'; circle(c, 0, 0, 10); c.fill(); c.strokeStyle = '#b9c0d4'; c.lineWidth = 1; c.stroke(); c.fillStyle = ball(c, 0, 0, 7.8, col, 0.4); circle(c, 0, 0, 7.8); c.fill(); };
  const rubber = () => { c.fillStyle = 'rgba(40,20,10,.25)'; box(c, -8, -4, 18, 11, 2); c.fill(); c.fillStyle = '#ff8fa8'; box(c, -9, -5.5, 18, 11, 2); c.fill(); c.fillStyle = '#4dabf7'; box(c, -9, -5.5, 9, 11, 2); c.fill(); };
  const cols = ['#ff6b6b', '#ffa94d', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc', '#f783ac'];
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + 0.07; put(a, 15 + ((i * 7) % 5) * 3, a + 1.2 + ((i * 13) % 7) * 0.2, i % 5 === 2 ? pot(cols[i % 7]) : i % 9 === 4 ? rubber : crayon(cols[i % 7])); }
}
export function wood(px: number): HTMLCanvasElement {
  const k = canvas(64 * px, 64 * px), c = k.getContext('2d')!; c.scale(px, px);
  c.fillStyle = '#d9a066'; c.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 4; i++) { c.fillStyle = ['#dca56c', '#d49a5f', '#dfaa72', '#d69d63'][i]; c.fillRect(0, i * 16, 64, 15.4); c.fillStyle = 'rgba(110,62,28,.35)'; c.fillRect(0, i * 16 + 15.4, 64, 0.6); c.fillRect((i * 23) % 60, i * 16, 0.6, 15.4); }
  return k;
}

const LOOK: Record<GoodyKind, { color: string; label: string }> = { bolt: { color: '#ffb020', label: 'Super speed!' }, snow: { color: '#4dc3ff', label: 'Everyone else is slow!' }, bubble: { color: '#38c98b', label: 'Safe bubble!' } };
export const GOODY_LOOK = LOOK;
/** A goody, about 1 in radius. */
export function goody(c: Ctx, kind: GoodyKind) {
  c.fillStyle = 'rgba(40,20,10,.28)'; circle(c, 0.08, 0.22, 1.12); c.fill(); c.fillStyle = '#fff'; circle(c, 0, 0, 1.12); c.fill(); c.fillStyle = ball(c, 0, 0, 1, LOOK[kind].color, 0.3); circle(c, 0, 0, 0.96); c.fill();
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.fillStyle = '#fff';
  if (kind === 'bolt') { poly(c, [[0.16, -0.72], [-0.42, 0.12], [-0.03, 0.12], [-0.16, 0.72], [0.42, -0.16], [0.04, -0.16]]); c.strokeStyle = dark(LOOK.bolt.color, 0.45); c.lineWidth = 0.16; c.stroke(); c.fill(); }
  else if (kind === 'snow') { c.lineWidth = 0.13; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, x = Math.cos(a), y = Math.sin(a); c.beginPath(); c.moveTo(0, 0); c.lineTo(x * 0.68, y * 0.68); for (const s of [-0.6, 0.6]) { c.moveTo(x * 0.42, y * 0.42); c.lineTo(x * 0.42 + Math.cos(a + s) * 0.24, y * 0.42 + Math.sin(a + s) * 0.24); } c.stroke(); } }
  else { c.fillStyle = 'rgba(255,255,255,.35)'; circle(c, 0, 0, 0.62); c.fill(); c.lineWidth = 0.11; c.stroke(); c.lineWidth = 0.14; c.beginPath(); c.arc(0, 0, 0.4, 1.1 * Math.PI, 1.45 * Math.PI); c.stroke(); }
}
