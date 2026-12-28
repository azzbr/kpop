// Gem Match's own drawings: six cut gems (each with its own shape and colour), the power gems, the
// key, the frost and the caves behind the board. Painted once into small canvases and copied from
// there. Shapes are in units where a gem is about 1 in radius, y down.
import type { Cell, Gem, Power } from '../gemMatchLogic';

type Ctx = CanvasRenderingContext2D;
type P = readonly [number, number];
const TAU = Math.PI * 2;

/** Lightest, light, main, dark. */
export const HUES: Record<Gem, readonly [string, string, string, string]> = {
  ruby: ['#ffd0d8', '#ff5c7a', '#e01e4f', '#7d0a30'],
  amber: ['#ffe6c7', '#ffa552', '#f3780f', '#983c00'],
  topaz: ['#fffcd6', '#ffe659', '#f8bd0b', '#a56a00'],
  emerald: ['#d2ffe0', '#4ee391', '#12b25f', '#035c37'],
  sapphire: ['#d3edff', '#5bb4ff', '#1f74f5', '#0a3796'],
  amethyst: ['#f4defe', '#cf8dff', '#9645e6', '#4a148c'],
};

const ngon = (n: number, r: number, turn = 0): P[] => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * TAU; return [Math.cos(a) * r, Math.sin(a) * r] as const; });
const SHAPE: Record<Gem, P[]> = {
  ruby: ngon(10, 1, TAU / 20),
  amber: ngon(6, 1.04, TAU / 12),
  topaz: Array.from({ length: 10 }, (_, i) => { const a = -TAU / 4 + (i / 10) * TAU, r = i % 2 ? 0.62 : 1.14; return [Math.cos(a) * r, Math.sin(a) * r + 0.06] as const; }),
  emerald: [[-0.52, -0.92], [0.52, -0.92], [0.92, -0.52], [0.92, 0.52], [0.52, 0.92], [-0.52, 0.92], [-0.92, 0.52], [-0.92, -0.52]],
  sapphire: [[0, -1.14], [0.52, -0.5], [0.98, 0], [0.52, 0.5], [0, 1.14], [-0.52, 0.5], [-0.98, 0], [-0.52, -0.5]],
  amethyst: [[-0.24, -0.98], [0.24, -0.98], [1.04, 0.5], [0.82, 0.86], [-0.82, 0.86], [-1.04, 0.5]],
};

const path = (c: Ctx, pts: readonly P[]) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join()})`; };

/** A cut gem: one flat top and a ring of facets, each as light as the way it faces. */
export function drawGem(c: Ctx, gem: Gem) {
  const [pale, light, main, dark] = HUES[gem], out = SHAPE[gem], star = gem === 'topaz';
  const top = out.map(([x, y]) => [x * (star ? 0.5 : 0.6), y * (star ? 0.5 : 0.6)] as const);
  c.lineJoin = 'round';
  c.strokeStyle = dark; c.lineWidth = 0.17; path(c, out); c.stroke();
  for (let i = 0; i < out.length; i++) {
    const j = (i + 1) % out.length;
    const a = Math.atan2((out[i][1] + out[j][1]) / 2, (out[i][0] + out[j][0]) / 2);
    const lit = 0.5 + 0.5 * Math.cos(a - (-TAU * 0.35)); // from the top left
    c.fillStyle = lit > 0.55 ? mix(main, light, (lit - 0.55) / 0.45) : mix(dark, main, 0.25 + lit * 1.36);
    path(c, [out[i], out[j], top[j], top[i]]); c.fill();
    c.strokeStyle = c.fillStyle; c.lineWidth = 0.02; c.stroke();
  }
  const g = c.createLinearGradient(-0.5, -0.6, 0.5, 0.6);
  g.addColorStop(0, pale); g.addColorStop(0.42, light); g.addColorStop(1, main);
  c.fillStyle = g; path(c, top); c.fill();
  c.save(); path(c, top); c.clip();
  c.fillStyle = 'rgba(255,255,255,0.32)'; c.beginPath(); c.moveTo(-1, -0.5); c.lineTo(0.42, -1); c.lineTo(0.16, -0.62); c.lineTo(-0.74, 0.36); c.lineTo(-1, 0.5); c.fill();
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 0.035; path(c, top); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 0.045; path(c, out.map(([x, y]) => [x * 0.97, y * 0.97] as const)); c.stroke();
  glint(c, -0.36, -0.42, 0.2);
}

const glint = (c: Ctx, x: number, y: number, s: number) => {
  c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath();
  c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill();
};

function drawPower(c: Ctx, power: Power) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (power === 'beam') {
    // Four arrows: this one clears its row and its column.
    for (const [color, wide] of [['rgba(40,0,60,0.6)', 0.3], ['#ffffff', 0.15]] as const) for (let i = 0; i < 4; i++) {
      c.save(); c.rotate((i * TAU) / 4);
      c.beginPath(); c.moveTo(0.1, 0); c.lineTo(0.62, 0); c.moveTo(0.4, -0.2); c.lineTo(0.64, 0); c.lineTo(0.4, 0.2);
      c.strokeStyle = color; c.lineWidth = wide; c.stroke();
      c.restore();
    }
  } else {
    // A bright spark: this one bursts.
    const spark = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU, r = i % 2 ? 0.27 : i % 4 ? 0.5 : 0.68; return [Math.cos(a) * r, Math.sin(a) * r] as const; });
    c.strokeStyle = 'rgba(40,0,60,0.6)'; c.lineWidth = 0.16; path(c, spark); c.stroke();
    c.fillStyle = '#ffffff'; c.fill();
    c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(0, 0, 0.17, 0, TAU); c.fill();
  }
}

function drawRainbow(c: Ctx) {
  const colors = Object.values(HUES).map(h => h[1]);
  c.fillStyle = '#2a1050'; c.beginPath(); c.arc(0, 0, 1.04, 0, TAU); c.fill();
  for (let i = 0; i < 12; i++) { c.fillStyle = colors[i % 6]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 0.95, (i / 12) * TAU, ((i + 1.02) / 12) * TAU); c.closePath(); c.fill(); }
  const g = c.createRadialGradient(-0.25, -0.3, 0.05, 0, 0, 1);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.4, 'rgba(255,255,255,0.3)'); g.addColorStop(0.75, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(30,0,60,0.45)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 0.95, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -TAU / 4 + (i / 10) * TAU, r = i % 2 ? 0.2 : 0.46; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill();
  glint(c, -0.42, -0.48, 0.24);
}

function drawKey(c: Ctx) {
  const gold = c.createLinearGradient(-0.5, -1, 0.6, 1); gold.addColorStop(0, '#fff6c7'); gold.addColorStop(0.4, '#ffd23f'); gold.addColorStop(1, '#d98a00');
  c.lineJoin = 'round'; c.save(); c.rotate(0.35);
  const shape = () => {
    c.beginPath(); c.arc(0, -0.52, 0.46, 0, TAU); c.arc(0, -0.52, 0.2, 0, TAU, true);
    c.roundRect(-0.12, -0.12, 0.24, 1.12, 0.08); c.roundRect(0.06, 0.4, 0.4, 0.18, 0.05); c.roundRect(0.06, 0.74, 0.3, 0.18, 0.05);
  };
  shape(); c.strokeStyle = '#7a4300'; c.lineWidth = 0.17; c.stroke(); c.fillStyle = gold; c.fill('nonzero');
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.07; c.beginPath(); c.arc(0, -0.52, 0.36, TAU * 0.52, TAU * 0.72); c.stroke();
  c.fillStyle = '#ff5c7a'; c.beginPath(); c.arc(0, -0.98, 0.1, 0, TAU); c.fill();
  c.restore();
}

function drawFrost(c: Ctx, layers: number) {
  c.beginPath(); c.roundRect(-0.97, -0.97, 1.94, 1.94, 0.26);
  const g = c.createLinearGradient(-1, -1, 1, 1);
  if (layers > 1) { g.addColorStop(0, 'rgba(240,252,255,0.95)'); g.addColorStop(0.5, 'rgba(150,215,245,0.9)'); g.addColorStop(1, 'rgba(225,246,255,0.95)'); }
  else { g.addColorStop(0, 'rgba(214,244,255,0.62)'); g.addColorStop(0.5, 'rgba(130,200,240,0.4)'); g.addColorStop(1, 'rgba(205,240,255,0.6)'); }
  c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = layers > 1 ? 0.1 : 0.05; c.stroke();
  c.strokeStyle = `rgba(255,255,255,${layers > 1 ? 0.95 : 0.65})`; c.lineWidth = 0.05; c.lineCap = 'round';
  for (const [x, y, s] of [[-0.66, -0.66, 0.24], [0.68, 0.66, 0.24], ...(layers > 1 ? [[0.68, -0.68, 0.18], [-0.68, 0.68, 0.18]] : [])]) for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; c.beginPath(); c.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s); c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); c.stroke(); }
}

export type Thing = Gem | 'rainbow' | 'key' | 'beam' | 'burst' | 'frost' | 'frost2';
const DRAW: Record<Exclude<Thing, Gem>, (c: Ctx) => void> = {
  rainbow: drawRainbow, key: drawKey, beam: c => drawPower(c, 'beam'), burst: c => drawPower(c, 'burst'), frost: c => drawFrost(c, 1), frost2: c => drawFrost(c, 2),
};
const HALF = 1.3;

function sprite(thing: Thing, px: number): HTMLCanvasElement {
  const img = document.createElement('canvas'); img.width = img.height = Math.max(2, Math.ceil(HALF * 2 * px));
  const c = img.getContext('2d')!; c.translate(img.width / 2, img.height / 2); c.scale(px, px);
  if (thing in HUES) drawGem(c, thing as Gem); else DRAW[thing as Exclude<Thing, Gem>](c);
  return img;
}

export class GemArt {
  private made = new Map<Thing, HTMLCanvasElement>();
  readonly px: number;
  /** `px`: device pixels in a gem's radius. */
  constructor(px: number) { this.px = px; }
  get(thing: Thing) { let s = this.made.get(thing); if (!s) this.made.set(thing, s = sprite(thing, this.px)); return s; }
  /** Draws a thing with radius r round 0,0. */
  put(c: Ctx, thing: Thing, r: number) { const h = HALF * r; c.drawImage(this.get(thing), -h, -h, h * 2, h * 2); }
  cell(c: Ctx, cell: Cell, r: number) { this.put(c, cell.gem, r); if (cell.power && cell.power !== 'rainbow') this.put(c, cell.power, r); }
}

const icons = new Map<Thing, string>();
/** A picture for the page itself (goals, help texts). */
export function gemIcon(thing: Thing): string {
  let url = icons.get(thing);
  if (!url) icons.set(thing, url = sprite(thing, 48).toDataURL());
  return url;
}

// ---- The caves
interface Cave { sky: [string, string, string]; far: string; near: string; crystals: readonly [string, string, string][]; glow: string }
const CAVES: Cave[] = [
  { sky: ['#3a1160', '#7a1f7a', '#2a0d4a'], far: '#4c1a72', near: '#1d0838', crystals: [['#ffc2ec', '#f56cc4', '#8d1f7f'], ['#ffe3b0', '#ffa552', '#a34a12']], glow: '255,140,220' },
  { sky: ['#1c1454', '#3f2a94', '#150d3d'], far: '#33237c', near: '#110a33', crystals: [['#e2c9ff', '#a06bff', '#4b23a8'], ['#bff4ff', '#4cc9f0', '#1b6b9c']], glow: '150,130,255' },
  { sky: ['#0b2f5c', '#2f86b8', '#0a2348'], far: '#1f5f93', near: '#071c3b', crystals: [['#f2fdff', '#a5e4ff', '#3c8fc4'], ['#d5f0ff', '#6cbcf5', '#27639f']], glow: '180,235,255' },
  { sky: ['#2c1748', '#9a4a4a', '#231038'], far: '#5b2b56', near: '#1a0b2b', crystals: [['#fff0c2', '#ffc24d', '#a8620a'], ['#ffd1c2', '#ff8a65', '#9c3a2a']], glow: '255,205,120' },
];

export function paintCave(w: number, h: number, px: number, which: number): HTMLCanvasElement {
  const cave = CAVES[which] ?? CAVES[0], img = document.createElement('canvas');
  img.width = Math.ceil(w * px); img.height = Math.ceil(h * px);
  const c = img.getContext('2d')!; c.scale(px, px);
  let s = 77 + which * 131; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const short = Math.min(w, h);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, cave.sky[0]); g.addColorStop(0.5, cave.sky[1]); g.addColorStop(1, cave.sky[2]);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const glow = c.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.max(w, h) * 0.62); glow.addColorStop(0, `rgba(${cave.glow},0.5)`); glow.addColorStop(1, `rgba(${cave.glow},0)`);
  c.fillStyle = glow; c.fillRect(0, 0, w, h);
  // Shafts of light from a hole in the roof.
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) { const x = w * (0.2 + i * 0.15) + r() * 40, wide = 20 + r() * short * 0.08, lean = (i - 2) * short * 0.12; const b = c.createLinearGradient(0, 0, 0, h * 0.85); b.addColorStop(0, `rgba(${cave.glow},0.2)`); b.addColorStop(1, `rgba(${cave.glow},0)`); c.fillStyle = b; c.beginPath(); c.moveTo(x - wide / 2, 0); c.lineTo(x + wide / 2, 0); c.lineTo(x + wide * 1.6 + lean, h * 0.85); c.lineTo(x - wide * 1.6 + lean, h * 0.85); c.fill(); }
  c.restore();
  // Rock: a rough frame, twice.
  const rock = (color: string, depth: number, rough: number) => {
    c.fillStyle = color;
    for (const side of [0, 1, 2, 3]) {
      const long = side % 2 ? h : w; c.save();
      if (side === 1) { c.translate(w, 0); c.rotate(TAU / 4); } else if (side === 2) { c.translate(w, h); c.rotate(TAU / 2); } else if (side === 3) { c.translate(0, h); c.rotate(-TAU / 4); }
      c.beginPath(); c.moveTo(-20, -20);
      for (let x = -20; x <= long + 20; x += rough) c.lineTo(x + r() * rough * 0.5, depth * (0.35 + r() * 0.75) * (side === 2 ? 1.5 : side === 0 ? 1.1 : 0.75));
      c.lineTo(long + 20, -20); c.fill(); c.restore();
    }
  };
  rock(cave.far, short * 0.11, 46);
  const cluster = (x: number, y: number, turn: number, size: number) => {
    for (let i = 0; i < 6; i++) {
      const [pale, mid, deep] = cave.crystals[i % 2], len = size * (0.55 + r() * 0.75), wide = size * (0.16 + r() * 0.1), a = turn + (i - 2.5) * 0.3 + (r() - 0.5) * 0.2;
      c.save(); c.translate(x + (i - 2.5) * size * 0.14 * Math.cos(turn + TAU / 4), y + (i - 2.5) * size * 0.14 * Math.sin(turn + TAU / 4)); c.rotate(a);
      c.fillStyle = mid; path(c, [[0, -wide], [len * 0.8, -wide], [len, 0], [0, 0]]); c.fill();
      c.fillStyle = deep; path(c, [[0, 0], [len, 0], [len * 0.8, wide], [0, wide]]); c.fill();
      c.fillStyle = pale; path(c, [[0, -wide], [len * 0.8, -wide], [len, 0], [len * 0.72, -wide * 0.45], [0, -wide * 0.45]]); c.fill();
      c.restore();
    }
  };
  const big = short * 0.17;
  cluster(-6, h * 0.9, -0.62, big * 1.25); cluster(w + 6, h * 0.93, Math.PI + 0.62, big * 1.35); cluster(w * 0.06, -8, TAU / 4 - 0.35, big * 0.75); cluster(w * 0.93, -8, TAU / 4 + 0.35, big * 0.9);
  if (which === 2) for (let i = 0; i < w / 34; i++) { const x = i * 34 + r() * 20, l = 24 + r() * short * 0.1; const ice = c.createLinearGradient(0, 0, 0, l); ice.addColorStop(0, 'rgba(235,250,255,0.9)'); ice.addColorStop(1, 'rgba(150,215,250,0.35)'); c.fillStyle = ice; path(c, [[x - 9, -2], [x + 9, -2], [x + r() * 4, l]]); c.fill(); }
  rock(cave.near, short * 0.05, 38);
  c.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { c.globalAlpha = 0.1 + r() * 0.5; c.beginPath(); c.arc(r() * w, r() * h, 0.7 + r() * 1.7, 0, TAU); c.fill(); }
  return img;
}
