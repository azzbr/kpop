// Drawings for Ludo: the board with its four lands, the animal pawns, the dice and the surprises.
// Everything is drawn in squares (one square of the board = 1), around its own middle.
import type { Guest } from '../cloudCafeLogic';
import type { Goodie } from '../ludoLogic';
import { SAFE, TRACK } from '../ludoLogic';
import { TAU, alpha, ball, box, circle, dark, down, light, oval, paintAt, poly, shadow, star } from '../art/kit';
import type { Ctx } from '../art/kit';
import { head } from '../snake/snakeArt';
import type { Skin } from '../snake/snakeArt';

/** The four lands: snow, beach, volcano, meadow — clockwise from the top left. */
export const LANDS = [
  { name: 'Snow', color: '#3f8cff', ground: '#cfe8ff', deep: '#1d4fb0' },
  { name: 'Beach', color: '#ffb81f', ground: '#ffe9b0', deep: '#a86200' },
  { name: 'Volcano', color: '#ff5a4d', ground: '#ffd0c2', deep: '#a5211c' },
  { name: 'Meadow', color: '#3fbf5f', ground: '#cdf2c0', deep: '#17703a' },
] as const;

const turn = ([x, y]: readonly [number, number], n: number): [number, number] => { let p: [number, number] = [x, y]; for (let i = 0; i < n; i++) p = [14 - p[1], p[0]]; return p; };
const QUARTER: [number, number][] = [[1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], [7, 0], [8, 0]];
/** The middle of every shared square, counted in squares from the middle of the top left one. */
export const PATH: [number, number][] = [0, 1, 2, 3].flatMap(n => QUARTER.map(q => turn(q, n)));
const SPOTS: Record<number, [number, number][]> = { 2: [[-0.95, 0.55], [0.95, 0.55]], 4: [[-0.95, -0.55], [0.95, -0.55], [-0.95, 1.05], [0.95, 1.05]] };
/** Where a piece stands (its foot), in squares. */
export function placeOf(corner: number, at: number, k: number, pieces: number): [number, number] {
  if (at < 0) { const [x, y] = turn([2.5, 2.5], corner), [dx, dy] = SPOTS[pieces][k]; return [x + dx, y + dy]; }
  if (at <= 50) return PATH[(corner * 13 + at) % TRACK];
  if (at <= 55) return turn([at - 50, 7], corner);
  const side = (k - (pieces - 1) / 2) * (pieces > 2 ? 0.52 : 0.8);
  return turn([6.12, 7 + side], corner);
}

const orb = (c: Ctx, x: number, y: number, r: number, color: string, gloss = 0.35) => { c.fillStyle = ball(c, x, y, r, color, gloss); circle(c, x, y, r); c.fill(); };

// ── the board ──
function tile(c: Ctx, x: number, y: number, color: string) {
  c.fillStyle = dark(color, 0.22); box(c, x - 0.46, y - 0.42, 0.92, 0.9, 0.2); c.fill();
  c.fillStyle = down(c, y - 0.46, y + 0.4, light(color, 0.35), color); box(c, x - 0.46, y - 0.47, 0.92, 0.87, 0.2); c.fill();
}
const tree = (c: Ctx, x: number, y: number, s: number) => paintAt(c, x, y, () => {
  shadow(c, 0, 0.04, 0.5, 0.14); c.fillStyle = '#8a5530'; box(c, -0.1, -0.5, 0.2, 0.55, 0.05); c.fill();
  orb(c, 0, -0.85, 0.5, '#4fc263'); orb(c, -0.32, -0.62, 0.32, '#43b257'); orb(c, 0.33, -0.6, 0.3, '#43b257');
  c.fillStyle = '#ff6b6b'; for (const [a, b] of [[-0.2, -0.9], [0.2, -1], [0.1, -0.6]]) { circle(c, a, b, 0.07); c.fill(); }
}, s);
const pine = (c: Ctx, x: number, y: number, s: number) => paintAt(c, x, y, () => {
  shadow(c, 0, 0.04, 0.42, 0.12); c.fillStyle = '#8a5530'; box(c, -0.08, -0.25, 0.16, 0.3, 0.04); c.fill();
  for (const [b, w, h] of [[-0.12, 0.5, 0.6], [-0.5, 0.4, 0.55], [-0.85, 0.3, 0.5]]) { c.fillStyle = '#2f9e78'; poly(c, [[-w, b], [0, b - h], [w, b]]); c.fill(); c.fillStyle = '#fff'; poly(c, [[-w * 0.5, b - h * 0.5], [0, b - h], [w * 0.5, b - h * 0.5], [w * 0.2, b - h * 0.4], [-w * 0.1, b - h * 0.52]]); c.fill(); }
}, s);
const snowman = (c: Ctx, x: number, y: number, s: number) => paintAt(c, x, y, () => {
  shadow(c, 0, 0.06, 0.45, 0.13); orb(c, 0, -0.3, 0.38, '#f4f9ff', 0.2); orb(c, 0, -0.85, 0.28, '#f4f9ff', 0.2);
  c.fillStyle = '#ff5a4d'; box(c, -0.3, -0.68, 0.6, 0.12, 0.06); c.fill(); box(c, 0.1, -0.62, 0.12, 0.32, 0.05); c.fill();
  c.fillStyle = '#26344f'; for (const a of [-0.1, 0.1]) { circle(c, a, -0.92, 0.04); c.fill(); } for (const b of [-0.4, -0.24]) { circle(c, 0, b, 0.045); c.fill(); }
  c.fillStyle = '#ff9f43'; poly(c, [[0, -0.86], [0.24, -0.8], [0, -0.77]]); c.fill();
  c.fillStyle = '#26344f'; box(c, -0.3, -1.14, 0.6, 0.08, 0.03); c.fill(); box(c, -0.19, -1.42, 0.38, 0.3, 0.04); c.fill();
}, s);
const palm = (c: Ctx, x: number, y: number, s: number) => paintAt(c, x, y, () => {
  shadow(c, 0.05, 0.04, 0.5, 0.13); c.strokeStyle = '#b87a42'; c.lineWidth = 0.17; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-0.05, -0.7, 0.22, -1.2); c.stroke();
  for (const a of [-2.7, -2, -1.2, -0.45, 0.2]) paintAt(c, 0.22, -1.2, () => { c.fillStyle = a < -1.5 ? '#3fae58' : '#4fc263'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.42, -0.26, 0.82, 0.12); c.quadraticCurveTo(0.4, 0.08, 0, 0); c.fill(); }, 1, a);
  c.fillStyle = '#8a5530'; for (const [a, b] of [[0.14, -1.1], [0.32, -1.08]]) { circle(c, a, b, 0.09); c.fill(); }
}, s);
const parasol = (c: Ctx, x: number, y: number, s: number) => paintAt(c, x, y, () => {
  shadow(c, 0.1, 0.05, 0.55, 0.14); c.strokeStyle = '#fff'; c.lineWidth = 0.08; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -1); c.stroke();
  for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#ff6b81'; c.beginPath(); c.moveTo(0, -1.18); c.ellipse(0, -0.72, 0.68, 0.48, 0, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6); c.closePath(); c.fill(); }
}, s);
const volcano = (c: Ctx, x: number, y: number, s: number) => paintAt(c, x, y, () => {
  shadow(c, 0, 0.04, 0.85, 0.16); c.fillStyle = down(c, -1.2, 0, '#9b5a5a', '#6f3b4a'); c.beginPath(); c.moveTo(-0.85, 0); c.quadraticCurveTo(-0.4, -0.35, -0.26, -1.05); c.lineTo(0.26, -1.05); c.quadraticCurveTo(0.4, -0.35, 0.85, 0); c.closePath(); c.fill();
  c.fillStyle = '#ff9f43'; c.beginPath(); c.moveTo(-0.28, -1.05); c.lineTo(0.28, -1.05); c.quadraticCurveTo(0.3, -0.7, 0.2, -0.66); c.quadraticCurveTo(0.12, -0.9, 0.04, -0.52); c.quadraticCurveTo(-0.06, -0.5, -0.1, -0.86); c.quadraticCurveTo(-0.2, -0.66, -0.28, -1.05); c.fill();
  c.fillStyle = '#ffd43b'; oval(c, 0, -1.05, 0.27, 0.08); c.fill();
  c.fillStyle = '#2a1440'; for (const a of [-0.17, 0.17]) { circle(c, a, -0.34, 0.055); c.fill(); } c.strokeStyle = '#2a1440'; c.lineWidth = 0.05; c.lineCap = 'round'; c.beginPath(); c.arc(0, -0.28, 0.12, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
}, s);
const flower = (c: Ctx, x: number, y: number, color: string) => { c.fillStyle = color; for (let i = 0; i < 5; i++) { circle(c, x + Math.cos((i / 5) * TAU) * 0.1, y + Math.sin((i / 5) * TAU) * 0.1, 0.075); c.fill(); } c.fillStyle = '#fff3bf'; circle(c, x, y, 0.06); c.fill(); };

/** What grows in each land, from the middle of its yard (which reaches 2.8 each way). */
const SCENERY: ((c: Ctx) => void)[] = [
  c => { c.fillStyle = '#fff'; for (const [x, y, r] of [[-2.1, 2.5, 0.7], [-1, 2.66, 0.6], [2, 2.6, 0.75], [0.8, 2.7, 0.5]]) { oval(c, x, y, r, r * 0.45); c.fill(); } pine(c, -2.05, -0.9, 0.95); pine(c, -1.3, -1.5, 0.7); snowman(c, 2.1, -0.75, 0.95); c.fillStyle = '#fff'; for (const [x, y] of [[-0.3, -2.3], [0.9, -1.9], [1.4, -2.4], [-2.4, -2.3], [2.4, 0.7], [-2.4, 0.6]]) { star(c, x, y, 0.13, 0.05, 6); c.fill(); } },
  c => { c.fillStyle = '#62cdf5'; c.beginPath(); c.moveTo(-2.8, 1.95); c.bezierCurveTo(-1.6, 1.5, -0.8, 2.4, 0.4, 2); c.bezierCurveTo(1.4, 1.7, 2, 2.3, 2.8, 1.9); c.lineTo(2.8, 2.8); c.lineTo(-2.8, 2.8); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(-2.8, 1.95); c.bezierCurveTo(-1.6, 1.5, -0.8, 2.4, 0.4, 2); c.bezierCurveTo(1.4, 1.7, 2, 2.3, 2.8, 1.9); c.stroke(); palm(c, 2, -0.8, 0.95); parasol(c, -2, -0.85, 0.95); c.fillStyle = '#ff8fa8'; star(c, 2.4, 1.2, 0.2, 0.1); c.fill(); c.fillStyle = '#fff'; oval(c, -2.4, 1.1, 0.16, 0.11); c.fill(); },
  c => { volcano(c, -1.85, -0.75, 0.95); volcano(c, 2.05, -1.1, 0.72); c.fillStyle = '#ff9f43'; c.beginPath(); c.moveTo(-2.8, 2.3); c.bezierCurveTo(-1.7, 1.9, -1, 2.7, 0.2, 2.35); c.bezierCurveTo(1.2, 2, 2, 2.6, 2.8, 2.2); c.lineTo(2.8, 2.8); c.lineTo(-2.8, 2.8); c.closePath(); c.fill(); c.fillStyle = '#ffd43b'; for (const [x, y] of [[-1.9, 2.52], [0.3, 2.6], [2, 2.5]]) { oval(c, x, y, 0.24, 0.09); c.fill(); } c.fillStyle = '#b9837c'; for (const [x, y, r] of [[2.35, 0.6, 0.2], [-2.4, 0.9, 0.17], [0.3, -2.2, 0.14]]) { oval(c, x, y, r, r * 0.7); c.fill(); } },
  c => { tree(c, -2, -0.8, 0.95); tree(c, 2.1, -1, 0.8); for (const [x, y, k] of [[-2.4, 1, '#ff8fa8'], [2.4, 0.9, '#fff'], [-1.5, 2.4, '#ffd43b'], [1.6, 2.45, '#ff8fa8'], [0.2, 2.5, '#fff'], [-0.4, -2.3, '#ffd43b'], [0.8, -2, '#fff']] as [number, number, string][]) flower(c, x, y, k); c.fillStyle = '#ff5a4d'; c.beginPath(); c.arc(2.35, 2.1, 0.24, Math.PI, 0); c.closePath(); c.fill(); c.fillStyle = '#fff'; box(c, 2.26, 2.1, 0.18, 0.2, 0.05); c.fill(); for (const [a, b] of [[2.26, 1.99], [2.42, 1.97]]) { circle(c, a, b, 0.045); c.fill(); } },
];

/** The whole board, 15 × 15 squares, its top left corner at 0/0. Drawn once and kept. `seats` = the corners in use. */
export function board(c: Ctx, seats: number[], pieces: number) {
  // The wooden frame with its edge.
  c.fillStyle = 'rgba(8,4,30,.35)'; box(c, -0.35, 0.05, 15.7, 15.85, 1.15); c.fill();
  c.fillStyle = '#8a4f2c'; box(c, -0.42, -0.3, 15.84, 15.95, 1.15); c.fill();
  c.fillStyle = down(c, -0.42, 15.4, '#e8a869', '#c9824a'); box(c, -0.42, -0.42, 15.84, 15.7, 1.15); c.fill();
  c.fillStyle = '#fbf1de'; box(c, -0.12, -0.12, 15.24, 15.12, 0.9); c.fill();
  for (let n = 0; n < 4; n++) {
    const L = LANDS[n], [x, y] = turn([2.5, 2.5], n), used = seats.includes(n);
    paintAt(c, x + 0.5, y + 0.5, () => {
      c.fillStyle = L.deep; box(c, -2.88, -2.78, 5.76, 5.72, 0.75); c.fill();
      c.fillStyle = L.color; box(c, -2.88, -2.88, 5.76, 5.68, 0.75); c.fill();
      c.save(); box(c, -2.66, -2.66, 5.32, 5.24, 0.6); c.clip(); c.fillStyle = down(c, -2.7, 2.7, light(L.ground, 0.45), L.ground); c.fillRect(-3, -3, 6, 6); SCENERY[n](c); c.restore();
      if (!used) return;
      for (const [sx, sy] of SPOTS[pieces]) { c.fillStyle = alpha(L.deep, 0.28); oval(c, sx, sy + 0.05, 0.66, 0.42); c.fill(); c.fillStyle = '#fff'; oval(c, sx, sy, 0.64, 0.4); c.fill(); c.fillStyle = light(L.color, 0.55); oval(c, sx, sy, 0.5, 0.3); c.fill(); }
    });
  }
  PATH.forEach(([x, y], i) => {
    const start = i % 13 === 0 ? LANDS[i / 13] : null;
    tile(c, x + 0.5, y + 0.5, start ? start.color : '#ffffff');
    if (start) paintAt(c, x + 0.5, y + 0.46, () => { c.strokeStyle = '#fff'; c.lineWidth = 0.13; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-0.2, 0); c.lineTo(0.2, 0); c.moveTo(0.03, -0.17); c.lineTo(0.2, 0); c.lineTo(0.03, 0.17); c.stroke(); }, 1, (i / 13) * (Math.PI / 2));
    else if ((SAFE as readonly number[]).includes(i)) { c.fillStyle = '#ffe08a'; star(c, x + 0.5, y + 0.47, 0.36, 0.17); c.fill(); c.strokeStyle = '#f0a92b'; c.lineWidth = 0.05; c.lineJoin = 'round'; c.stroke(); }
  });
  for (let n = 0; n < 4; n++) for (let i = 1; i <= 5; i++) { const [x, y] = turn([i, 7], n); tile(c, x + 0.5, y + 0.5, light(LANDS[n].color, 0.34 - i * 0.05)); }
  // Home: four coloured sides round a golden crown.
  c.save(); box(c, 6.03, 6.03, 2.94, 2.9, 0.4); c.clip();
  for (let n = 0; n < 4; n++) { const a = turn([5.5, 5.5], n), b = turn([5.5, 8.5], n); c.fillStyle = LANDS[n].color; poly(c, [[7.5, 7.5], [a[0] + 0.5, a[1] + 0.5], [b[0] + 0.5, b[1] + 0.5]]); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(6, 6); c.lineTo(9, 9); c.moveTo(9, 6); c.lineTo(6, 9); c.stroke(); c.restore();
  orb(c, 7.5, 7.5, 0.56, '#fff7e0', 0.2); paintAt(c, 7.5, 7.56, () => crown(c), 0.62);
}
/** A golden crown, about 1 wide. */
export function crown(c: Ctx) {
  c.lineJoin = 'round'; c.fillStyle = down(c, -0.4, 0.3, '#ffe27a', '#ffb81f'); c.strokeStyle = '#b06a00'; c.lineWidth = 0.07;
  poly(c, [[-0.5, 0.28], [-0.6, -0.28], [-0.26, -0.02], [0, -0.45], [0.26, -0.02], [0.6, -0.28], [0.5, 0.28]]); c.fill(); c.stroke();
  c.fillStyle = '#ff5a4d'; circle(c, 0, 0.12, 0.09); c.fill(); c.fillStyle = '#3f8cff'; for (const s of [-1, 1]) { circle(c, s * 0.28, 0.14, 0.065); c.fill(); }
}

// ── the pawns ──
const FUR: Record<Guest, { color: string; skin: Skin }> = {
  cat: { color: '#ff9a4d', skin: { animal: 'cat', pattern: 'plain', belly: '#fff' } }, fox: { color: '#f2643d', skin: { animal: 'fox', pattern: 'plain', belly: '#fff' } },
  frog: { color: '#5cc96a', skin: { animal: 'frog', pattern: 'plain', belly: '#fff' } }, panda: { color: '#94a3b8', skin: { animal: 'panda', pattern: 'plain', belly: '#343a55' } },
  monkey: { color: '#c98549', skin: { animal: 'monkey', pattern: 'plain', belly: '#fff' } }, unicorn: { color: '#f783c8', skin: { animal: 'unicorn', pattern: 'plain', belly: '#fff' } },
};
export type Mood = 'happy' | 'open' | 'worried' | 'dizzy';
/** An animal pawn in the colour of its land. Its foot is at 0/0 and it is about 1.35 tall. Each land has its own sign on the coat, so the colours aren't needed to tell them apart. */
export function pawn(c: Ctx, who: Guest, land: number, mood: Mood, blink: boolean) {
  const L = LANDS[land], F = FUR[who];
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = L.deep; oval(c, 0, 0, 0.4, 0.17); c.fill();
  c.fillStyle = down(c, -0.6, 0.05, light(L.color, 0.25), L.color, dark(L.color, 0.12)); c.beginPath(); c.moveTo(-0.38, -0.04); c.bezierCurveTo(-0.38, -0.3, -0.2, -0.36, -0.17, -0.62); c.lineTo(0.17, -0.62); c.bezierCurveTo(0.2, -0.36, 0.38, -0.3, 0.38, -0.04); c.ellipse(0, -0.04, 0.38, 0.14, 0, 0, Math.PI); c.closePath(); c.fill();
  c.strokeStyle = L.deep; c.lineWidth = 0.045; c.stroke();
  c.fillStyle = '#fff'; paintAt(c, 0, -0.17, () => {
    if (land === 0) { star(c, 0, 0, 0.12, 0.045, 6); c.fill(); } else if (land === 1) { circle(c, 0, 0, 0.085); c.fill(); } else if (land === 2) { poly(c, [[0, -0.12], [0.12, 0.08], [-0.12, 0.08]]); c.fill(); } else { box(c, -0.085, -0.085, 0.17, 0.17, 0.03); c.fill(); }
  });
  paintAt(c, 0, -0.92, () => head(c, F.color, F.skin, mood, blink, [0, 0.2]), 0.44);
}
/** The soap bubble round a pawn. */
export function bubble(c: Ctx) {
  const g = c.createRadialGradient(-0.2, -0.95, 0.1, 0, -0.68, 0.86); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(0.75, 'rgba(160,225,255,.16)'); g.addColorStop(1, 'rgba(130,205,255,.6)');
  c.fillStyle = g; circle(c, 0, -0.68, 0.84); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.05; c.stroke();
  c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); c.arc(0, -0.68, 0.68, 1.12 * Math.PI, 1.4 * Math.PI); c.stroke();
}

// ── the surprises ──
export function goodie(c: Ctx, kind: Goodie) {
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (kind === 'gift') {
    c.fillStyle = '#ff6b9d'; box(c, -0.3, -0.12, 0.6, 0.42, 0.06); c.fill(); c.fillStyle = '#ff8fb8'; box(c, -0.35, -0.24, 0.7, 0.18, 0.06); c.fill(); c.fillStyle = '#ffd43b'; c.fillRect(-0.07, -0.24, 0.14, 0.54);
    c.strokeStyle = '#ffd43b'; c.lineWidth = 0.09; for (const s of [-1, 1]) { oval(c, s * 0.14, -0.33, 0.12, 0.08, s * 0.5); c.stroke(); }
  } else if (kind === 'cloud') {
    c.fillStyle = '#74c0fc'; for (const [x, y, r] of [[-0.2, 0.06, 0.19], [0.2, 0.08, 0.17], [0, -0.06, 0.25]]) { circle(c, x, y + 0.05, r); c.fill(); } c.fillStyle = '#eaf6ff'; for (const [x, y, r] of [[-0.2, 0.04, 0.17], [0.2, 0.06, 0.15], [0, -0.08, 0.23]]) { circle(c, x, y, r); c.fill(); }
    c.strokeStyle = '#3f8cff'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(-0.15, 0); c.lineTo(0.13, 0); c.moveTo(0.02, -0.11); c.lineTo(0.13, 0); c.lineTo(0.02, 0.11); c.stroke();
  } else if (kind === 'bubble') {
    c.fillStyle = 'rgba(120,205,255,.55)'; circle(c, 0, 0, 0.32); c.fill(); c.strokeStyle = '#3fa9e8'; c.lineWidth = 0.06; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 0.08; c.beginPath(); c.arc(0, 0, 0.2, 1.1 * Math.PI, 1.5 * Math.PI); c.stroke();
  } else {
    c.fillStyle = '#7048e8'; box(c, -0.27, -0.24, 0.54, 0.54, 0.12); c.fill(); c.fillStyle = '#9775fa'; box(c, -0.27, -0.29, 0.54, 0.52, 0.12); c.fill(); c.fillStyle = '#fff'; for (const [x, y] of [[-0.12, -0.15], [0.12, -0.15], [0, -0.03], [-0.12, 0.09], [0.12, 0.09]]) { circle(c, x, y, 0.055); c.fill(); }
  }
}

// ── the dice: a real cube, turned in space ──
export type M3 = number[]; // three rows of three
export const mul = (a: M3, b: M3): M3 => [0, 1, 2].flatMap(r => [0, 1, 2].map(k => a[r * 3] * b[k] + a[r * 3 + 1] * b[k + 3] + a[r * 3 + 2] * b[k + 6]));
export function spin([x, y, z]: readonly [number, number, number], a: number): M3 {
  const n = Math.hypot(x, y, z) || 1, u = x / n, v = y / n, w = z / n, s = Math.sin(a), k = Math.cos(a), t = 1 - k;
  return [t * u * u + k, t * u * v - s * w, t * u * w + s * v, t * u * v + s * w, t * v * v + k, t * v * w - s * u, t * u * w - s * v, t * v * w + s * u, t * w * w + k];
}
const Q = Math.PI / 2;
/** Turns the wanted number to the top (towards the eye). Opposite sides add up to seven. */
export const faceUp = (n: number): M3 => [spin([1, 0, 0], 0), spin([0, 1, 0], -Q), spin([1, 0, 0], Q), spin([1, 0, 0], -Q), spin([0, 1, 0], Q), spin([1, 0, 0], Math.PI)][n - 1];
/** Seen a little from the front, so a side shows under the top. */
const TILT = spin([1, 0, 0], 0.46);
type V3 = [number, number, number];
const SIDES: { n: V3; u: V3; v: V3; pips: number }[] = [
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], pips: 1 }, { n: [0, 0, -1], u: [1, 0, 0], v: [0, -1, 0], pips: 6 }, { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1], pips: 2 },
  { n: [-1, 0, 0], u: [0, 1, 0], v: [0, 0, -1], pips: 5 }, { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], pips: 3 }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], pips: 4 },
];
const PIPS: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-0.45, -0.45], [0.45, 0.45]], 3: [[-0.48, -0.48], [0, 0], [0.48, 0.48]], 4: [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]], 5: [[-0.48, -0.48], [0.48, -0.48], [0, 0], [-0.48, 0.48], [0.48, 0.48]], 6: [[-0.45, -0.52], [-0.45, 0], [-0.45, 0.52], [0.45, -0.52], [0.45, 0], [0.45, 0.52]] };
const go = (m: M3, [x, y, z]: V3): V3 => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
/** Which number is on top. */
export const topOf = (m: M3) => SIDES.reduce((best, s) => (go(m, s.n)[2] > go(m, best.n)[2] ? s : best)).pips;
/** The cube, half a side = 1, in this position. */
export function dice(c: Ctx, m: M3, tint: string, wished = false) {
  const V = mul(TILT, m), white = wished ? '#ffe89a' : '#ffffff';
  c.lineJoin = 'round';
  for (const s of SIDES.map(q => ({ ...q, z: go(V, q.n)[2] })).filter(q => q.z > 0.02).sort((a, b) => a.z - b.z)) {
    const n = go(V, s.n), u = go(V, s.u), v = go(V, s.v), at = (a: number, b: number): [number, number] => [n[0] + u[0] * a + v[0] * b, n[1] + u[1] * a + v[1] * b];
    const lit = 0.5 + 0.5 * Math.max(0, n[2] * 0.82 - n[1] * 0.45 - n[0] * 0.2), side = dark(white, (1 - lit) * 0.42);
    c.fillStyle = side; c.strokeStyle = side; c.lineWidth = 0.42; const r = 0.8;
    poly(c, [at(-r, -r), at(r, -r), at(r, r), at(-r, r)]); c.fill(); c.stroke();
    c.strokeStyle = alpha('#5b4a8a', 0.2); c.lineWidth = 0.05; const e = 0.95; poly(c, [at(-e, -e), at(e, -e), at(e, e), at(-e, e)]); c.stroke();
    c.fillStyle = s.pips === 1 ? tint : '#3a2a66';
    for (const [a, b] of PIPS[s.pips]) { const R = s.pips === 1 ? 0.3 : 0.18; poly(c, Array.from({ length: 14 }, (_, i) => at(a + Math.cos((i / 14) * TAU) * R, b + Math.sin((i / 14) * TAU) * R))); c.fill(); }
  }
}
