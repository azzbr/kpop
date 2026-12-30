// Snake Arena's drawings: the garden floor, the fruit, the goodies and the snakes' heads. Seen from above,
// in world units, painted once into sprites (see art/kit.ts).
import { TAU, alpha, ball, box, canvas, circle, dark, face, light, mix, oval, paintAt, poly, shadow, star } from '../art/kit';
import type { Ctx } from '../art/kit';
import type { PowerKind } from '../snakeArenaLogic';

// ── floor ──
/** One square of mown lawn, 280 units wide, that repeats in every direction. */
export function lawn(px: number): HTMLCanvasElement {
  const T = 280, img = canvas(T * px, T * px), c = img.getContext('2d')!;
  c.scale(px, px);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 4; i++) { c.fillStyle = (i % 2) ^ (i >> 1) ? '#6fcb6a' : '#7dd672'; c.fillRect((i % 2) * 140, (i >> 1) * 140, 140, 140); }
  c.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = 6 + rnd() * (T - 12), y = 8 + rnd() * (T - 14); c.strokeStyle = rnd() < 0.5 ? 'rgba(36,130,74,.28)' : 'rgba(226,255,190,.38)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x - 3, y - 4); c.lineTo(x, y); c.lineTo(x + 3, y - 5); c.stroke();
  }
  return img;
}

export type Decor = 'daisy' | 'tulip' | 'clover' | 'stone' | 'mushroom' | 'leaf' | 'bud' | 'shell';
export const DECOR: Record<Decor, (c: Ctx) => void> = {
  daisy(c) { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.fillStyle = i % 2 ? '#fff' : '#f1f3ff'; oval(c, Math.cos(a) * 8, Math.sin(a) * 8, 5.6, 3.2, a); c.fill(); } c.fillStyle = '#ffc93c'; circle(c, 0, 0, 4.8); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; circle(c, -1.4, -1.6, 1.5); c.fill(); },
  tulip(c) { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.fillStyle = i % 2 ? '#ff6b8b' : '#ff8fa6'; oval(c, Math.cos(a) * 6, Math.sin(a) * 6, 7, 4.6, a); c.fill(); } c.fillStyle = '#5f1636'; circle(c, 0, 0, 3); c.fill(); },
  clover(c) { c.fillStyle = 'rgba(40,140,80,.75)'; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU - 1.57; circle(c, Math.cos(a) * 5, Math.sin(a) * 5, 5); c.fill(); } c.strokeStyle = 'rgba(200,255,190,.6)'; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU - 1.57; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); c.stroke(); } },
  stone(c) { shadow(c, 2, 4, 15, 10, 0.2); c.fillStyle = ball(c, 0, 0, 14, '#aab4c8', 0.2); oval(c, 0, 0, 14, 10.5, 0.2); c.fill(); c.fillStyle = ball(c, 12, 7, 6, '#c3cbdb', 0.2); oval(c, 13, 8, 6.5, 5); c.fill(); },
  mushroom(c) { shadow(c, 3, 5, 13, 12, 0.2); c.fillStyle = ball(c, 0, 0, 13, '#ff5d5d'); circle(c, 0, 0, 12.5); c.fill(); c.fillStyle = '#fff'; for (const [x, y, r] of [[-4, -4, 3], [5, -2, 2.2], [0, 5, 2.6], [-7, 3, 1.6]]) { circle(c, x, y, r); c.fill(); } },
  leaf(c) { c.fillStyle = '#ffa94d'; c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(0, -9, 11, 0); c.quadraticCurveTo(0, 9, -10, 0); c.fill(); c.strokeStyle = '#d9730d'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-13, 0); c.lineTo(9, 0); c.stroke(); },
  bud(c) { for (const [x, y] of [[0, 0], [9, 4], [-8, 5], [2, -9]]) { c.fillStyle = '#9775fa'; circle(c, x, y, 4); c.fill(); c.fillStyle = '#d0bfff'; circle(c, x - 1, y - 1, 1.8); c.fill(); } },
  shell(c) { shadow(c, 1, 3, 10, 7, 0.16); c.fillStyle = '#ffd8c2'; c.beginPath(); c.moveTo(0, 8); c.arc(0, 0, 10, 0.75 * Math.PI, 0.25 * Math.PI); c.closePath(); c.fill(); c.strokeStyle = '#ff9f7a'; c.lineWidth = 1.4; for (const a of [-2.6, -2.1, -1.57, -1.05, -0.55]) { c.beginPath(); c.moveTo(0, 7); c.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); c.stroke(); } },
};

/** The picnic blanket in the middle, 520 units across. */
export function blanket(c: Ctx) {
  const S = 460, n = 10, q = S / n;
  c.rotate(0.18);
  c.fillStyle = 'rgba(18,60,30,.25)'; box(c, -S / 2 + 8, -S / 2 + 12, S, S, 14); c.fill();
  c.save(); box(c, -S / 2, -S / 2, S, S, 14); c.clip();
  c.fillStyle = '#fff6f2'; c.fillRect(-S / 2, -S / 2, S, S);
  c.fillStyle = 'rgba(255,92,112,.42)';
  for (let i = 0; i < n; i += 2) { c.fillRect(-S / 2 + i * q, -S / 2, q, S); c.fillRect(-S / 2, -S / 2 + i * q, S, q); }
  c.restore();
  c.strokeStyle = '#ff8c9a'; c.lineWidth = 5; c.setLineDash([12, 8]); box(c, -S / 2 + 8, -S / 2 + 8, S - 16, S - 16, 8); c.stroke(); c.setLineDash([]);
}

/** One leafy puff of the hedge round the garden. */
export function hedge(c: Ctx, tone: number) {
  const g = ['#2f9e5b', '#37ab63', '#28904f'][tone % 3];
  c.fillStyle = 'rgba(10,50,30,.28)'; circle(c, 6, 10, 46); c.fill();
  c.fillStyle = ball(c, 0, 0, 46, g, 0.1); c.beginPath();
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + tone; circle2(c, Math.cos(a) * 30, Math.sin(a) * 30, 17); } c.fill(); circle(c, 0, 0, 34); c.fill();
  c.fillStyle = 'rgba(210,255,190,.32)'; for (let i = 0; i < 7; i++) { const a = i * 2.4 + tone, d = 8 + (i % 4) * 8; oval(c, Math.cos(a) * d - 5, Math.sin(a) * d - 6, 6, 3.4, a); c.fill(); }
  if (tone % 3 === 1) for (const [x, y] of [[-12, -6], [14, 10], [6, -20]]) { c.fillStyle = '#ff8fb3'; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; circle(c, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4); c.fill(); } c.fillStyle = '#ffe066'; circle(c, x, y, 2.6); c.fill(); }
}
const circle2 = (c: Ctx, x: number, y: number, r: number) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };

// ── fruit ──
/** Little fruit by colour: `n` picks a kind so the garden isn't all the same. 1 unit = 1 radius. */
export function fruit(c: Ctx, color: string, n: number) {
  c.fillStyle = 'rgba(18,60,30,.28)'; oval(c, 0.12, 0.3, 1.04, 0.95); c.fill();
  c.lineJoin = 'round'; c.lineCap = 'round';
  const out = dark(color, 0.45);
  if (n % 3 === 0) { // cherry-like, two together
    c.strokeStyle = '#2b7a3d'; c.lineWidth = 0.16; c.beginPath(); c.moveTo(-0.45, 0); c.quadraticCurveTo(-0.1, -0.9, 0.35, -1.1); c.moveTo(0.5, 0.05); c.quadraticCurveTo(0.45, -0.7, 0.35, -1.1); c.stroke();
    for (const [x, y] of [[-0.45, 0.22], [0.5, 0.28]]) { c.fillStyle = ball(c, x, y, 0.62, color); circle(c, x, y, 0.62); c.fill(); c.strokeStyle = out; c.lineWidth = 0.1; c.stroke(); }
  } else if (n % 3 === 1) { // round berry with a leaf
    c.fillStyle = ball(c, 0, 0, 0.95, color); circle(c, 0, 0.05, 0.95); c.fill(); c.strokeStyle = out; c.lineWidth = 0.12; c.stroke();
    c.fillStyle = '#3fae57'; for (const r of [-0.9, 0, 0.9]) paintAt(c, 0, -0.78, () => { oval(c, 0, -0.2, 0.16, 0.36); c.fill(); }, 1, r);
  } else { // star candy
    c.fillStyle = ball(c, 0, 0, 1, color); c.strokeStyle = out; c.lineWidth = 0.34; star(c, 0, 0, 0.95, 0.55); c.stroke(); c.strokeStyle = color; c.lineWidth = 0.2; c.stroke(); c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,.75)'; oval(c, n % 3 ? -0.32 : -0.62, n % 3 ? -0.3 : 0, 0.17, 0.11, -0.6); c.fill();
}
/** What a knocked-out snake leaves: a glowing ball in its own colour. */
export function orb(c: Ctx, color: string) {
  const g = c.createRadialGradient(0, 0, 0.2, 0, 0, 1.7); g.addColorStop(0, alpha(color, 0.75)); g.addColorStop(1, alpha(color, 0)); c.fillStyle = g; circle(c, 0, 0, 1.7); c.fill();
  c.fillStyle = ball(c, 0, 0, 0.95, color, 0.7); circle(c, 0, 0, 0.92); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.14; c.stroke();
  c.fillStyle = '#fff'; oval(c, -0.3, -0.34, 0.22, 0.14, -0.6); c.fill();
}
/** The golden apple: 1 unit = 1 radius. */
export function golden(c: Ctx) {
  const g = c.createRadialGradient(0, 0, 0.5, 0, 0, 2.1); g.addColorStop(0, 'rgba(255,236,140,.95)'); g.addColorStop(1, 'rgba(255,220,80,0)'); c.fillStyle = g; circle(c, 0, 0, 2.1); c.fill();
  c.fillStyle = ball(c, 0, 0, 1, '#ffc21a', 0.8); c.beginPath(); c.moveTo(0, -0.66); c.bezierCurveTo(0.55, -1.12, 1.18, -0.6, 0.98, 0.15); c.bezierCurveTo(0.85, 0.85, 0.35, 1.12, 0, 0.9); c.bezierCurveTo(-0.35, 1.12, -0.85, 0.85, -0.98, 0.15); c.bezierCurveTo(-1.18, -0.6, -0.55, -1.12, 0, -0.66); c.fill();
  c.strokeStyle = '#b86a00'; c.lineWidth = 0.1; c.stroke(); c.lineWidth = 0.14; c.beginPath(); c.moveTo(0, -0.66); c.quadraticCurveTo(0.05, -1, 0.2, -1.15); c.stroke();
  c.fillStyle = '#58c26a'; oval(c, 0.44, -1.02, 0.32, 0.15, -0.35); c.fill();
  c.fillStyle = 'rgba(255,255,255,.8)'; oval(c, -0.46, -0.28, 0.2, 0.3, 0.5); c.fill();
}

// ── goodies ──
export const POWER_LOOK: Record<PowerKind, { color: string; label: string }> = {
  magnet: { color: '#ff5d73', label: 'Magnet' }, bubble: { color: '#4dc3ff', label: 'Bubble' }, rocket: { color: '#9b6bff', label: 'Free boost' }, double: { color: '#ffb020', label: 'Double fruit' },
};
/** The picture inside a goody (also used on the page), about 1 in radius. */
export function powerIcon(c: Ctx, kind: PowerKind) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (kind === 'magnet') {
    c.lineWidth = 0.42; c.lineCap = 'butt'; c.strokeStyle = '#e8364f'; c.beginPath(); c.moveTo(-0.45, -0.5); c.lineTo(-0.45, 0.02); c.arc(0, 0.02, 0.45, Math.PI, 0, true); c.lineTo(0.45, -0.5); c.stroke();
    c.strokeStyle = '#f1f3f8'; c.beginPath(); c.moveTo(-0.45, -0.78); c.lineTo(-0.45, -0.44); c.moveTo(0.45, -0.78); c.lineTo(0.45, -0.44); c.stroke();
  } else if (kind === 'bubble') {
    c.fillStyle = 'rgba(150,225,255,.55)'; circle(c, 0, 0, 0.72); c.fill(); c.strokeStyle = '#e8faff'; c.lineWidth = 0.12; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 0.14; c.beginPath(); c.arc(0, 0, 0.5, 1.1 * Math.PI, 1.45 * Math.PI); c.stroke(); c.fillStyle = '#fff'; circle(c, 0.28, 0.32, 0.09); c.fill();
  } else if (kind === 'rocket') {
    c.save(); c.rotate(0.6); c.fillStyle = '#ff922b'; poly(c, [[-0.2, 0.5], [0, 1], [0.2, 0.5]]); c.fill(); c.fillStyle = '#ff5d73'; poly(c, [[-0.55, 0.62], [-0.22, 0.05], [0.22, 0.05], [0.55, 0.62], [0, 0.44]]); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -0.92); c.quadraticCurveTo(0.46, -0.35, 0.26, 0.5); c.lineTo(-0.26, 0.5); c.quadraticCurveTo(-0.46, -0.35, 0, -0.92); c.fill(); c.fillStyle = '#4dabf7'; circle(c, 0, -0.18, 0.17); c.fill(); c.restore();
  } else {
    c.font = '1.15px "Fredoka One", Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.strokeStyle = '#a85b00'; c.lineWidth = 0.2; c.strokeText('x2', 0, 0.06); c.fillText('x2', 0, 0.06);
  }
}
export function goody(c: Ctx, kind: PowerKind) {
  const { color } = POWER_LOOK[kind];
  c.fillStyle = 'rgba(18,60,30,.3)'; oval(c, 0.08, 0.3, 1.1, 1); c.fill();
  c.fillStyle = '#fff'; circle(c, 0, 0, 1.12); c.fill(); c.fillStyle = ball(c, 0, 0, 1, color, 0.3); circle(c, 0, 0, 0.98); c.fill();
  paintAt(c, 0, 0, () => powerIcon(c, kind), 0.92);
  c.fillStyle = 'rgba(255,255,255,.45)'; oval(c, -0.38, -0.62, 0.34, 0.14, -0.5); c.fill();
}

// ── snakes ──
export type Pattern = 'bands' | 'spots' | 'diamonds' | 'hearts' | 'plain';
export interface Skin { animal: 'snake' | 'cat' | 'fox' | 'frog' | 'panda' | 'monkey' | 'unicorn'; pattern: Pattern; belly: string }
export const BOT_SKIN: Record<string, Skin> = {
  Whiskers: { animal: 'cat', pattern: 'bands', belly: '#ffe3c2' }, Foxy: { animal: 'fox', pattern: 'diamonds', belly: '#fff0e6' }, Hopper: { animal: 'frog', pattern: 'spots', belly: '#e9ffd0' },
  Bamboo: { animal: 'panda', pattern: 'bands', belly: '#343a55' }, Bananas: { animal: 'monkey', pattern: 'spots', belly: '#fff3bf' }, Sparkle: { animal: 'unicorn', pattern: 'hearts', belly: '#fff' },
};
export const MY_SKIN: Skin = { animal: 'snake', pattern: 'diamonds', belly: '#ffffff' };

/** One mark of the pattern along the back, 1 unit = the body's radius, looking right. */
export function mark(c: Ctx, skin: Skin, color: string) {
  const tone = skin.animal === 'panda' ? skin.belly : mix(skin.belly, color, 0.28);
  c.fillStyle = tone;
  if (skin.pattern === 'bands') { oval(c, 0, 0, 0.3, 0.86); c.fill(); }
  else if (skin.pattern === 'spots') { circle(c, -0.2, -0.36, 0.26); c.fill(); circle(c, 0.24, 0.3, 0.3); c.fill(); }
  else if (skin.pattern === 'diamonds') { c.strokeStyle = tone; c.lineWidth = 0.14; c.lineJoin = 'round'; poly(c, [[-0.52, 0], [0, -0.5], [0.52, 0], [0, 0.5]]); c.stroke(); c.fill(); c.fillStyle = light(color, 0.15); poly(c, [[-0.2, 0], [0, -0.2], [0.2, 0], [0, 0.2]]); c.fill(); }
  else if (skin.pattern === 'hearts') { c.save(); c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0.42); c.bezierCurveTo(-0.72, -0.05, -0.4, -0.55, 0, -0.18); c.bezierCurveTo(0.4, -0.55, 0.72, -0.05, 0, 0.42); c.fill(); c.restore(); }
}

/** A head, always the right way up so the face is easy to read; `look` (−1…1 each way) is where it's going.
 *  1 unit = the head's radius. */
export function head(c: Ctx, color: string, skin: Skin, mood: 'happy' | 'open' | 'dizzy' | 'worried', blink: boolean, look: [number, number] = [0, 0]) {
  const out = dark(color, 0.5), a = skin.animal, [lx, ly] = look;
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = out; c.lineWidth = 0.13;
  const both = (draw: (s: number) => void) => { draw(-1); draw(1); };
  if (a === 'cat' || a === 'fox') both(s => { c.fillStyle = a === 'fox' ? color : dark(color, 0.08); poly(c, [[s * 0.2, -0.75], [s * 0.98, -1.3], [s * 0.98, -0.3]]); c.fill(); c.stroke(); c.fillStyle = a === 'fox' ? '#4a1f1f' : '#ffb3c1'; poly(c, [[s * 0.46, -0.78], [s * 0.86, -1.05], [s * 0.86, -0.5]]); c.fill(); });
  if (a === 'panda') both(s => { c.fillStyle = '#343a55'; circle(c, s * 0.74, -0.76, 0.38); c.fill(); });
  if (a === 'monkey') both(s => { c.fillStyle = color; circle(c, s * 1.02, -0.06, 0.38); c.fill(); c.stroke(); c.fillStyle = '#ffe8a8'; circle(c, s * 1.02, -0.06, 0.21); c.fill(); });
  if (a === 'frog') both(s => { c.fillStyle = color; circle(c, s * 0.52, -0.62, 0.46); c.fill(); c.stroke(); });
  if (a === 'unicorn') both(s => { c.fillStyle = color; poly(c, [[s * 0.4, -0.75], [s * 0.86, -1.18], [s * 0.92, -0.4]]); c.fill(); c.stroke(); });
  c.fillStyle = ball(c, 0, 0, 1.05, a === 'panda' ? '#f4f6fb' : color, 0.25); oval(c, 0, 0, 1.06, 0.98); c.fill(); c.stroke();
  if (a === 'fox') { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0.62, 0.72, 0.36, 0, 0, TAU); c.fill(); }
  if (a === 'monkey') { c.fillStyle = '#ffe8a8'; oval(c, 0, 0.18, 0.82, 0.68); c.fill(); }
  if (a === 'frog') { c.fillStyle = light(color, 0.45); oval(c, 0, 0.55, 0.62, 0.34); c.fill(); }
  if (a === 'unicorn') {
    for (const [i, k] of ['#74c0fc', '#b197fc', '#ff8787'].entries()) { c.fillStyle = k; circle(c, -0.42 + i * 0.42, -0.82 - (i === 1 ? 0.1 : 0), 0.27); c.fill(); }
    c.fillStyle = '#ffd43b'; poly(c, [[-0.17, -0.88], [0, -1.62], [0.17, -0.88]]); c.fill(); c.strokeStyle = '#d08a00'; c.lineWidth = 0.08; c.stroke();
  }
  if (a === 'panda') both(s => { c.fillStyle = '#343a55'; oval(c, s * 0.44 + lx * 0.12, -0.02 + ly * 0.1, 0.36, 0.42, s * 0.3); c.fill(); });
  // The whole face slides a little towards where it's going.
  face(c, lx * 0.2, ly * 0.16 - (a === 'frog' ? 0.14 : 0.02), 1, { mood, blink, look: [lx * 1.1, ly * 1.1], ink: '#27123f', cheeks: a === 'panda' ? undefined : 'rgba(255,110,140,.5)' });
  if (a === 'cat') { c.strokeStyle = '#6b3a12'; c.lineWidth = 0.05; both(s => { for (const y of [0.3, 0.46]) { c.beginPath(); c.moveTo(s * 0.6 + lx * 0.15, y); c.lineTo(s * 1.22, y + (y - 0.38) * 1.4); c.stroke(); } }); }
}
