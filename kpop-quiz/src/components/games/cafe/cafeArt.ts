// Cloud Café's drawings: the drinks and what goes in them, the friends at the counter, and the cloud cat.
import { ball, box, circle, dark, down, face, light, oval, paintAt, poly, shadow, star } from '../art/kit';
import type { Ctx } from '../art/kit';
import { head } from '../snake/snakeArt';
import type { Skin } from '../snake/snakeArt';
import { FLAVOURS, MARKS, PEARLS, TOPPINGS } from '../cloudCafeLogic';
import type { Cup, Guest, Order } from '../cloudCafeLogic';

export const TEA: Record<(typeof FLAVOURS)[number], { color: string; name: string }> = {
  strawberry: { color: '#ff6f91', name: 'Strawberry' }, mango: { color: '#ffa62b', name: 'Mango' }, melon: { color: '#7bd66a', name: 'Melon' }, blueberry: { color: '#5b8cff', name: 'Blueberry' }, grape: { color: '#b06be8', name: 'Grape' },
};
export const PEARL_NAME: Record<(typeof PEARLS)[number], string> = { tapioca: 'Pearls', stars: 'Star jelly', rainbow: 'Rainbow pearls' };
export const TOP_NAME: Record<(typeof TOPPINGS)[number], string> = { cream: 'Whipped cream', cherry: 'Cherries', cookie: 'Cookie' };

/** A flavour's fruit, about 1 in radius. */
export function teaFruit(c: Ctx, n: number) {
  const id = FLAVOURS[n], col = TEA[id].color; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = dark(col, 0.45); c.lineWidth = 0.09;
  if (id === 'strawberry') { c.fillStyle = ball(c, 0, 0, 0.9, '#ff4d6d'); c.beginPath(); c.moveTo(0, 0.92); c.bezierCurveTo(-1.1, 0.3, -1, -0.66, 0, -0.52); c.bezierCurveTo(1, -0.66, 1.1, 0.3, 0, 0.92); c.fill(); c.stroke(); c.fillStyle = '#ffe28a'; for (const [x, y] of [[-0.4, -0.1], [0.05, 0], [0.45, -0.12], [-0.2, 0.35], [0.25, 0.38]]) { oval(c, x, y, 0.05, 0.09); c.fill(); } c.fillStyle = '#4bb65f'; for (const a of [-0.8, 0, 0.8]) paintAt(c, 0, -0.55, () => { oval(c, 0, -0.16, 0.15, 0.3); c.fill(); }, 1, a); }
  else if (id === 'mango') { c.fillStyle = ball(c, -0.1, -0.1, 0.95, '#ffab2e'); c.beginPath(); c.moveTo(-0.75, 0.35); c.bezierCurveTo(-1, -0.5, 0, -1, 0.65, -0.55); c.bezierCurveTo(1.15, -0.1, 0.55, 0.95, -0.15, 0.85); c.bezierCurveTo(-0.45, 0.8, -0.66, 0.62, -0.75, 0.35); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,92,92,.35)'; oval(c, 0.35, -0.15, 0.4, 0.3, 0.6); c.fill(); c.fillStyle = '#4bb65f'; oval(c, 0.68, -0.78, 0.32, 0.14, -0.6); c.fill(); }
  else if (id === 'melon') { c.fillStyle = '#4fae52'; c.beginPath(); c.arc(0, -0.25, 0.95, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#d8f7bf'; c.beginPath(); c.arc(0, -0.25, 0.78, 0, Math.PI); c.closePath(); c.fill(); c.fillStyle = '#a5e88b'; c.beginPath(); c.arc(0, -0.25, 0.66, 0, Math.PI); c.closePath(); c.fill(); c.fillStyle = '#fff'; for (const x of [-0.3, 0, 0.3]) { oval(c, x, 0, 0.05, 0.1); c.fill(); } }
  else if (id === 'blueberry') { for (const [x, y, r] of [[-0.36, 0.22, 0.52], [0.42, 0.25, 0.5], [0.04, -0.4, 0.52]]) { c.fillStyle = ball(c, x, y, r, '#4c74e6'); circle(c, x, y, r); c.fill(); c.stroke(); c.fillStyle = '#26409c'; star(c, x, y - r * 0.2, r * 0.32, r * 0.15); c.fill(); } }
  else { for (const [x, y] of [[-0.42, -0.3], [0.02, -0.36], [0.44, -0.28], [-0.22, 0.06], [0.24, 0.08], [0, 0.46]]) { c.fillStyle = ball(c, x, y, 0.3, '#a45be0'); circle(c, x, y, 0.3); c.fill(); c.stroke(); } c.strokeStyle = '#7a4b22'; c.beginPath(); c.moveTo(0, -0.6); c.lineTo(0.06, -0.9); c.stroke(); c.fillStyle = '#4bb65f'; oval(c, 0.32, -0.78, 0.28, 0.14, -0.3); c.fill(); }
}
function pearl(c: Ctx, n: number, x: number, y: number, r: number, i: number) {
  if (PEARLS[n] === 'tapioca') { c.fillStyle = ball(c, x, y, r, '#5b3326', 0.2); circle(c, x, y, r); c.fill(); }
  else if (PEARLS[n] === 'stars') { c.fillStyle = '#ffe066'; c.strokeStyle = '#e09b00'; c.lineWidth = r * 0.2; c.lineJoin = 'round'; star(c, x, y, r * 1.15, r * 0.55, 5, i); c.fill(); c.stroke(); }
  else { c.fillStyle = ball(c, x, y, r, ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#cc5de8'][i % 5], 0.4); circle(c, x, y, r); c.fill(); }
}
const HEAP: [number, number][] = [[-0.3, 0], [-0.1, 0.02], [0.1, 0.02], [0.3, 0], [-0.2, -0.16], [0, -0.15], [0.2, -0.16], [-0.1, -0.31], [0.11, -0.31]];
/** Pearls in a little jar or just a heap (for the buttons), about 1 in radius. */
export function pearlHeap(c: Ctx, n: number) { shadow(c, 0, 0.62, 0.9, 0.2, 0.2); HEAP.forEach(([x, y], i) => pearl(c, n, x * 2.1, y * 2 + 0.42, 0.24, i)); }
export function topping(c: Ctx, n: number) {
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (TOPPINGS[n] === 'cream') { c.strokeStyle = '#d8cfe8'; c.lineWidth = 0.06; for (const [y, w] of [[0.5, 0.86], [0.1, 0.64], [-0.26, 0.42]]) { c.fillStyle = down(c, y - 0.3, y + 0.3, '#ffffff', '#f0e8fb'); box(c, -w, y - 0.26, w * 2, 0.5, 0.25); c.fill(); c.stroke(); } c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-0.24, -0.4); c.quadraticCurveTo(-0.05, -0.62, 0.12, -0.95); c.quadraticCurveTo(0.3, -0.6, 0.24, -0.4); c.closePath(); c.fill(); c.stroke(); }
  else if (TOPPINGS[n] === 'cherry') { c.strokeStyle = '#3f8f4c'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(-0.4, 0.2); c.quadraticCurveTo(-0.2, -0.6, 0.25, -0.85); c.moveTo(0.42, 0.28); c.quadraticCurveTo(0.42, -0.4, 0.25, -0.85); c.stroke(); for (const [x, y] of [[-0.42, 0.38], [0.44, 0.44]]) { c.fillStyle = ball(c, x, y, 0.42, '#e8264c'); circle(c, x, y, 0.42); c.fill(); c.strokeStyle = '#8c1233'; c.lineWidth = 0.07; c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; oval(c, x - 0.14, y - 0.16, 0.1, 0.06, -0.6); c.fill(); } }
  else { c.fillStyle = ball(c, 0, 0, 0.88, '#dda15e', 0.1); circle(c, 0, 0, 0.84); c.fill(); c.strokeStyle = '#8f5a26'; c.lineWidth = 0.08; c.stroke(); c.fillStyle = '#5b3326'; for (const [x, y, r] of [[-0.36, -0.3, 0.13], [0.25, -0.4, 0.1], [0.42, 0.12, 0.13], [-0.1, 0.1, 0.12], [-0.42, 0.34, 0.1], [0.12, 0.5, 0.12]]) { circle(c, x, y, r); c.fill(); } }
}

/** The cup: 1.3 wide at the top, 2 tall, its middle at 0,0. `level` shows the liquid, `marks` the two lines. */
export function drink(c: Ctx, cup: Cup, o: { marks?: 1 | 2 | 0; wave?: number; lid?: boolean } = {}) {
  const top = -0.85, bottom = 0.95, wt = 0.66, wb = 0.46, H = bottom - top, side = (y: number) => wb + (wt - wb) * ((bottom - y) / H);
  const path = () => { c.beginPath(); c.moveTo(-wt, top); c.lineTo(wt, top); c.lineTo(wb + 0.02, bottom - 0.12); c.quadraticCurveTo(wb, bottom, wb - 0.12, bottom); c.lineTo(-wb + 0.12, bottom); c.quadraticCurveTo(-wb, bottom, -wb - 0.02, bottom - 0.12); c.closePath(); };
  shadow(c, 0, bottom + 0.04, 0.62, 0.12, 0.22);
  path(); c.fillStyle = 'rgba(255,255,255,.62)'; c.fill();
  c.save(); path(); c.clip();
  let from = 0;
  cup.layers.forEach((l, i) => {
    const y0 = bottom - from * H, y1 = bottom - l.to * H, col = TEA[FLAVOURS[l.flavour]].color, w = (i === cup.layers.length - 1 ? 1 : 0.4) * 0.03;
    c.fillStyle = down(c, y1, y0, light(col, 0.28), col); c.beginPath(); c.moveTo(-1, y0 + 0.02); c.lineTo(-1, y1);
    for (let k = 0; k <= 12; k++) c.lineTo(-1 + k / 6, y1 + Math.sin(k * 0.9 + (o.wave ?? 0)) * w);
    c.lineTo(1, y0 + 0.02); c.closePath(); c.fill(); from = l.to;
  });
  c.fillStyle = 'rgba(255,255,255,.3)'; if (from > 0) { oval(c, 0, bottom - from * H, side(bottom - from * H), 0.05); c.fill(); }
  if (cup.pearls >= 0) HEAP.forEach(([x, y], i) => pearl(c, cup.pearls, x * 1.18, bottom - 0.12 + y * 0.95, 0.105, i));
  c.fillStyle = 'rgba(255,255,255,.34)'; poly(c, [[-0.52, top], [-0.34, top], [-0.26, bottom], [-0.38, bottom]]); c.fill();
  c.restore();
  if (o.marks) MARKS.forEach((m, i) => { if (o.marks === 1 && i === 0) return; const y = bottom - m * H, w = side(y); c.strokeStyle = '#7048e8'; c.lineWidth = 0.035; c.setLineDash([0.09, 0.06]); c.beginPath(); c.moveTo(-w, y); c.lineTo(w, y); c.stroke(); c.setLineDash([]); c.fillStyle = '#7048e8'; poly(c, [[w + 0.02, y], [w + 0.2, y - 0.09], [w + 0.2, y + 0.09]]); c.fill(); });
  path(); c.strokeStyle = 'rgba(92,72,130,.55)'; c.lineWidth = 0.045; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = '#fff'; c.strokeStyle = 'rgba(92,72,130,.55)'; box(c, -wt - 0.05, top - 0.07, wt * 2 + 0.1, 0.13, 0.06); c.fill(); c.stroke();
  if (cup.topping >= 0) paintAt(c, 0, top - (TOPPINGS[cup.topping] === 'cookie' ? 0.24 : 0.28), () => topping(c, cup.topping), TOPPINGS[cup.topping] === 'cream' ? 0.58 : 0.42);
}
export const wish = (o: Order): Cup => ({ layers: o.flavours.map((flavour, i) => ({ flavour, to: o.flavours.length === 2 ? MARKS[i] : MARKS[1] })), pearls: o.pearls, topping: o.topping });

// ── the friends ──
const SKIN: Record<Guest, { color: string; skin: Skin; shirt: string }> = {
  cat: { color: '#ff9a4d', skin: { animal: 'cat', pattern: 'plain', belly: '#fff' }, shirt: '#4dabf7' }, fox: { color: '#f2643d', skin: { animal: 'fox', pattern: 'plain', belly: '#fff' }, shirt: '#51cf66' },
  frog: { color: '#5cc96a', skin: { animal: 'frog', pattern: 'plain', belly: '#fff' }, shirt: '#ffd43b' }, panda: { color: '#94a3b8', skin: { animal: 'panda', pattern: 'plain', belly: '#343a55' }, shirt: '#ff8fa8' },
  monkey: { color: '#c98549', skin: { animal: 'monkey', pattern: 'plain', belly: '#fff' }, shirt: '#b197fc' }, unicorn: { color: '#f783c8', skin: { animal: 'unicorn', pattern: 'plain', belly: '#fff' }, shirt: '#74c0fc' },
};
/** A friend behind the counter, about 1.1 in radius; the counter hides everything below y = 1.35. */
export function guest(c: Ctx, g: Guest, mood: 'happy' | 'open' | 'worried', blink: boolean, look: [number, number]) {
  const s = SKIN[g];
  c.fillStyle = down(c, 0.7, 1.9, light(s.shirt, 0.2), s.shirt, dark(s.shirt, 0.2)); c.beginPath(); c.moveTo(-0.95, 2); c.quadraticCurveTo(-0.98, 0.82, -0.3, 0.8); c.lineTo(0.3, 0.8); c.quadraticCurveTo(0.98, 0.82, 0.95, 2); c.closePath(); c.fill(); c.strokeStyle = dark(s.shirt, 0.4); c.lineWidth = 0.07; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.5)'; for (const [x, y] of [[-0.45, 1.25], [0.45, 1.25], [0, 1.45]]) { star(c, x, y, 0.11, 0.05); c.fill(); }
  head(c, s.color, s.skin, mood, blink, look);
}
/** The cloud cat, who runs the café (paws towards the cup), about 1 in radius. */
export function cloudCat(c: Ctx, o: { blink: boolean; mood: 'happy' | 'open' | 'sleepy'; look: [number, number]; paw: number }) {
  const ink = '#6f5f96', fur = '#ffffff'; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = 0.055;
  shadow(c, 0, 0.98, 0.95, 0.14, 0.2);
  c.fillStyle = '#efe8fb'; c.beginPath(); c.moveTo(0.72, 0.7); c.bezierCurveTo(1.3, 0.7, 1.25, 0.05, 0.98, 0.05); c.bezierCurveTo(0.86, 0.05, 0.9, 0.3, 0.8, 0.42); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = down(c, 0, 1, fur, '#e9e1fa'); c.beginPath(); c.moveTo(-0.78, 0.96); c.bezierCurveTo(-1.16, 0.94, -1.12, 0.42, -0.78, 0.44); c.bezierCurveTo(-0.7, 0.1, 0.7, 0.1, 0.78, 0.44); c.bezierCurveTo(1.12, 0.42, 1.16, 0.94, 0.78, 0.96); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ff8fb3'; c.beginPath(); c.moveTo(-0.42, 0.42); c.lineTo(0.42, 0.42); c.lineTo(0.5, 0.96); c.lineTo(-0.5, 0.96); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; paintAt(c, 0, 0.72, () => { c.beginPath(); c.moveTo(0, 0.12); c.bezierCurveTo(-0.2, -0.02, -0.1, -0.16, 0, -0.05); c.bezierCurveTo(0.1, -0.16, 0.2, -0.02, 0, 0.12); c.fill(); });
  for (const s of [-1, 1]) { c.fillStyle = fur; poly(c, [[s * 0.2, -0.72], [s * 0.7, -1.06], [s * 0.72, -0.36]]); c.fill(); c.stroke(); c.fillStyle = '#ffc2d4'; poly(c, [[s * 0.38, -0.7], [s * 0.61, -0.87], [s * 0.62, -0.52]]); c.fill(); }
  c.fillStyle = down(c, -0.8, 0.4, fur, '#f3edfd'); c.beginPath(); c.moveTo(-0.5, 0.36); c.bezierCurveTo(-0.98, 0.34, -0.94, -0.22, -0.66, -0.26); c.bezierCurveTo(-0.7, -0.76, -0.16, -0.88, 0, -0.68); c.bezierCurveTo(0.16, -0.88, 0.7, -0.76, 0.66, -0.26); c.bezierCurveTo(0.94, -0.22, 0.98, 0.34, 0.5, 0.36); c.closePath(); c.fill(); c.stroke();
  face(c, o.look[0] * 0.06, -0.12 + o.look[1] * 0.05, 0.56, { mood: o.mood, blink: o.blink, look: o.look, ink: '#3b2a5c', cheeks: 'rgba(255,140,170,.55)' });
  c.fillStyle = '#ff8fb3'; box(c, -0.36, -0.92, 0.72, 0.2, 0.09); c.fill(); c.stroke(); c.fillStyle = '#fff'; for (const x of [-0.2, 0, 0.2]) { circle(c, x, -0.82, 0.04); c.fill(); }
  for (const s of [-1, 1]) { c.fillStyle = fur; circle(c, s * 0.72, 0.6 - (s < 0 ? o.paw * 0.3 : 0), 0.19); c.fill(); c.stroke(); }
}
