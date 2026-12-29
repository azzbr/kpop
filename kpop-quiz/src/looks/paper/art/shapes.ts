// Scissors: small helpers that write SVG paths for shapes cut out of paper, and the box of coloured
// paper they are cut from. No React here.

export const INK = '#15263a';

/** The coloured paper. */
export const P = {
  sky: '#bfe6ec', cloud: '#fdfefe', mist: '#dbe7f3', cream: '#fff0cf', peach: '#ffd9a0', sand: '#f6dfbe',
  mustard: '#ffc83d', honey: '#ffd86f', gold: '#e89a10', orange: '#f08a2c', rust: '#d96f12',
  coral: '#ee6a4d', red: '#e8503a', brick: '#a52a18', blush: '#f7b2a6', pink: '#ff9db0', rose: '#ff6a7d',
  teal: '#0f6f72', bop: '#0f8c90', pool: '#18a0a4', deep: '#0b5759', ice: '#e6fbf9',
  leaf: '#1f8f4d', green: '#3fae6b', lime: '#8fcf6a', mint: '#8fe3c5',
  blue: '#3b7dd8', sea: '#1c7fa0', navy: '#243a5e', road: '#3e5570', steel: '#8aa3b5', fog: '#e9eef2',
  violet: '#8a5cc2', plum: '#5b3a8e', lilac: '#cbb5ea', wood: '#b9774a', bark: '#8a5230', white: '#ffffff',
} as const;

const r1 = (n: number) => Math.round(n * 10) / 10;
/** The same small wobble every time for the same place: paper cut by hand is never quite square. */
const wob = (a: number, b: number, k: number) => {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return r1((v - Math.floor(v) - 0.5) * 2 * k);
};

/** A box with round corners, a little crooked. `k` is how crooked (0 = straight). */
export function box(x: number, y: number, w: number, h: number, r = 4, k = Math.min(1.4, Math.min(w, h) / 24)): string {
  const [ax, ay] = [x + wob(x, y, k), y + wob(y, x, k)], [bx, by] = [x + w + wob(x + w, y, k), y + wob(y, x + w, k)];
  const [cx, cy] = [x + w + wob(x + w, y + h, k), y + h + wob(y + h, x + w, k)], [dx, dy] = [x + wob(x, y + h, k), y + h + wob(y + h, x, k)];
  return `M${r1(ax + r)} ${r1(ay)}L${r1(bx - r)} ${r1(by)}Q${r1(bx)} ${r1(by)} ${r1(bx)} ${r1(by + r)}L${r1(cx)} ${r1(cy - r)}Q${r1(cx)} ${r1(cy)} ${r1(cx - r)} ${r1(cy)}L${r1(dx + r)} ${r1(dy)}Q${r1(dx)} ${r1(dy)} ${r1(dx)} ${r1(dy - r)}L${r1(ax)} ${r1(ay + r)}Q${r1(ax)} ${r1(ay)} ${r1(ax + r)} ${r1(ay)}z`;
}

export const dot = (x: number, y: number, r: number, ry = r) => `M${r1(x - r)} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0z`;

export function star(x: number, y: number, r: number, inner = 0.5, points = 5, turn = -90): string {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = ((turn + (i * 180) / points) * Math.PI) / 180, l = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${r1(x + Math.cos(a) * l)} ${r1(y + Math.sin(a) * l)}`;
  }
  return `${d}z`;
}

/** A half circle, flat side up. */
export const bowl = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 0 0 ${2 * r} 0z`;
/** An arch (a door, a friend's head and shoulders): round on top, flat below. */
export const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}z`;
export const heart = (x: number, y: number, s: number) => `M${x} ${y + s * 0.9}C${x - s * 1.5} ${y - s * 0.1} ${x - s * 0.7} ${y - s * 1.1} ${x} ${y - s * 0.35}C${x + s * 0.7} ${y - s * 1.1} ${x + s * 1.5} ${y - s * 0.1} ${x} ${y + s * 0.9}z`;

// ── Edges of the big paper layers. All are 1600 wide with the paper below the line. ──────────────
const W = 1600, FLOOR = 70;
const close = (d: string) => `${d}V${FLOOR}H-20z`;

function wave(seed: number, amp: number, step: number): string {
  let d = `M-20 ${r1(30 + wob(seed, 1, amp))}`;
  for (let x = -20, i = 0; x < W + 20; i++) {
    const w = step + wob(seed + i, 3, step * 0.25), up = i % 2 ? 1 : -1;
    d += `q${r1(w / 2)} ${r1(up * amp * (1.5 + wob(seed, i, 0.5)))} ${r1(w)} ${wob(i, seed, amp / 2)}`;
    x += w;
  }
  return close(d);
}
function torn(seed: number, amp: number): string {
  let d = 'M-20 34';
  for (let x = -20, i = 0; x < W + 20; i++) {
    x += 9 + Math.abs(wob(seed + i, 7, 9));
    d += `L${r1(x)} ${r1(32 + Math.sin(x / 130 + seed) * 9 + wob(x, seed, amp))}`;
  }
  return close(d);
}
function scallop(r: number): string {
  let d = 'M-20 44';
  for (let x = -20; x < W + 20; x += r * 2) d += `a${r} ${r * 0.8} 0 0 1 ${r * 2} 0`;
  return close(d);
}
function grass(seed: number): string {
  let d = 'M-20 46';
  for (let x = -20, i = 0; x < W + 20; i++) {
    const w = 11 + Math.abs(wob(seed, i, 7)), h = 13 + Math.abs(wob(i, seed, 15)), lean = wob(i, i + seed, 5);
    d += `Q${r1(x + w * 0.35)} ${r1(46 - h * 0.6)} ${r1(x + w / 2 + lean)} ${r1(46 - h)}Q${r1(x + w * 0.65)} ${r1(46 - h * 0.6)} ${r1(x + w)} 46`;
    x += w;
  }
  return close(d);
}
function roofs(seed: number): string {
  let d = 'M-20 58';
  for (let x = -20, i = 0; x < W + 20; i++) {
    const w = 54 + Math.abs(wob(seed, i, 46)), h = 20 + Math.abs(wob(i, seed, 26)), y = r1(58 - h);
    // A gable, a flat roof with a chimney, or steps.
    d += i % 3 === 0 ? `V${r1(y + 12)}L${r1(x + w / 2)} ${r1(y - 10)}L${r1(x + w)} ${r1(y + 12)}` : i % 3 === 1 ? `V${y}h${r1(w * 0.55)}v-11h13v11H${r1(x + w)}` : `V${r1(y + 8)}h${r1(w * 0.25)}v-11h${r1(w * 0.5)}v11H${r1(x + w)}`;
    x += w;
  }
  return close(d);
}

export const EDGES = {
  wave: wave(3, 12, 260), swell: wave(11, 17, 420), ripple: wave(7, 7, 120),
  torn: torn(2, 4.5), tornUnder: torn(2.15, 5.5), scallop: scallop(27), grass: grass(5), grassUnder: grass(9), roofs: roofs(4), roofsUnder: roofs(8),
  snow: wave(23, 14, 190),
};
export type EdgeKind = 'wave' | 'swell' | 'torn' | 'scallop' | 'grass' | 'roofs' | 'snow';
