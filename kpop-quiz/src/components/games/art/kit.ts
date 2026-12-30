// Drawing helpers shared by the canvas games (Snake Arena, Tower Defense, Cube Crunch, Paper Clash,
// Pocket Golf, Cloud Café, Tiny Town). Plain canvas, no pictures from anywhere else.
export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
/** Fast start, soft landing. */
export const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;
/** Shoots a little past the end and comes back. */
export const backOut = (t: number) => { const u = clamp(t) - 1; return 1 + 2.7 * u ** 3 + 1.7 * u * u; };
export const REDUCED = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── colours ──
const rgb = (hex: string) => { const h = hex.replace('#', ''), n = parseInt(h.length === 3 ? [...h].map(x => x + x).join('') : h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const alpha = (hex: string, a: number) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
export const mix = (a: string, b: string, t: number) => { const p = rgb(a), q = rgb(b); return `#${p.map((v, i) => Math.round(lerp(v, q[i], t)).toString(16).padStart(2, '0')).join('')}`; };
export const light = (hex: string, t: number) => mix(hex, '#ffffff', t);
export const dark = (hex: string, t: number) => mix(hex, '#12062b', t);

// ── shapes (they make a path; fill or stroke it yourself) ──
export const circle = (c: Ctx, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); };
export const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); };
export function box(c: Ctx, x: number, y: number, w: number, h: number, r = 0) {
  const q = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath();
}
export const poly = (c: Ctx, pts: readonly (readonly [number, number])[], close = true) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); };
export function star(c: Ctx, x: number, y: number, R: number, r = R * 0.5, n = 5, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, d = i % 2 ? r : R; if (i) c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); else c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  c.closePath();
}
export const paintAt = (c: Ctx, x: number, y: number, draw: () => void, scale = 1, rot = 0) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (scale !== 1) c.scale(scale, scale); draw(); c.restore(); };

/** Light from the top left: a round gradient for balls, pots, bellies. */
export function ball(c: Ctx, x: number, y: number, r: number, color: string, gloss = 0.35) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x - r * 0.1, y - r * 0.1, r * 1.15);
  g.addColorStop(0, light(color, 0.45 + gloss * 0.4)); g.addColorStop(0.45, color); g.addColorStop(1, dark(color, 0.32));
  return g;
}
export const down = (c: Ctx, y0: number, y1: number, ...stops: string[]) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(stops.length > 1 ? i / (stops.length - 1) : 0, s)); return g; };
/** The soft flat shadow under a thing that stands on the ground. */
export const shadow = (c: Ctx, x: number, y: number, rx: number, ry: number, a = 0.22) => { c.fillStyle = `rgba(18,6,43,${a})`; oval(c, x, y, rx, ry); c.fill(); };

/** Two friendly eyes and a mouth, about `r` wide each side. `look` moves the pupils (−1…1). */
export function face(c: Ctx, x: number, y: number, r: number, o: { mood?: 'happy' | 'open' | 'sleepy' | 'worried' | 'dizzy' | 'cool'; look?: [number, number]; blink?: boolean; ink?: string; cheeks?: string } = {}) {
  const ink = o.ink ?? '#2a1440', mood = o.mood ?? 'happy', [lx, ly] = o.look ?? [0, 0];
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round';
  if (o.cheeks) { c.fillStyle = o.cheeks; for (const s of [-1, 1]) { oval(c, s * r * 0.86, r * 0.34, r * 0.2, r * 0.13); c.fill(); } }
  for (const s of [-1, 1]) {
    const ex = s * r * 0.46;
    if (o.blink || mood === 'sleepy') { c.strokeStyle = ink; c.lineWidth = r * 0.12; c.beginPath(); c.arc(ex, -r * 0.06, r * 0.17, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); continue; }
    if (mood === 'dizzy') { c.strokeStyle = ink; c.lineWidth = r * 0.11; const d = r * 0.16; c.beginPath(); c.moveTo(ex - d, -d); c.lineTo(ex + d, d); c.moveTo(ex + d, -d); c.lineTo(ex - d, d); c.stroke(); continue; }
    c.fillStyle = '#fff'; oval(c, ex, 0, r * 0.27, r * 0.32); c.fill();
    c.fillStyle = ink; circle(c, ex + lx * r * 0.1, ly * r * 0.12, r * 0.17); c.fill();
    c.fillStyle = '#fff'; circle(c, ex + lx * r * 0.1 - r * 0.06, ly * r * 0.12 - r * 0.07, r * 0.055); c.fill();
  }
  c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = r * 0.12;
  if (mood === 'open') { c.beginPath(); c.arc(0, r * 0.4, r * 0.24, 0, Math.PI); c.closePath(); c.fill(); c.fillStyle = '#ff7b93'; oval(c, 0, r * 0.57, r * 0.12, r * 0.06); c.fill(); }
  else if (mood === 'worried') { c.beginPath(); c.arc(0, r * 0.68, r * 0.18, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke(); }
  else if (mood === 'dizzy') { c.beginPath(); c.moveTo(-r * 0.22, r * 0.5); c.quadraticCurveTo(-r * 0.1, r * 0.38, 0, r * 0.5); c.quadraticCurveTo(r * 0.1, r * 0.62, r * 0.22, r * 0.5); c.stroke(); }
  else { c.beginPath(); c.arc(0, r * 0.32, r * 0.24, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke(); }
  c.restore();
}

// ── sprites: anything drawn often is painted once ──
export interface Sprite { img: HTMLCanvasElement; w: number; h: number }
export function canvas(w: number, h: number): HTMLCanvasElement { const k = document.createElement('canvas'); k.width = Math.max(1, Math.ceil(w)); k.height = Math.max(1, Math.ceil(h)); return k; }
export class Sprites {
  private made = new Map<string, Sprite>();
  /** Device pixels for one unit of the drawing. Change it (new screen size) and everything is painted again. */
  private px: number;
  constructor(px = 2) { this.px = px; }
  size(px: number) { if (Math.abs(px - this.px) / this.px > 0.12) { this.px = px; this.made.clear(); } }
  /** A picture `w` × `h` units big, drawn around its middle. */
  get(key: string, w: number, h: number, draw: (c: Ctx) => void): Sprite {
    let s = this.made.get(key);
    if (!s) {
      const img = canvas(w * this.px, h * this.px), c = img.getContext('2d')!;
      c.translate(img.width / 2, img.height / 2); c.scale(this.px, this.px); draw(c);
      this.made.set(key, s = { img, w, h });
    }
    return s;
  }
}
export const stamp = (c: Ctx, s: Sprite, x: number, y: number, scale = 1, rot = 0, squash = 1) => {
  const w = s.w * scale, h = s.h * scale * squash;
  if (!rot) { c.drawImage(s.img, x - w / 2, y - h / 2, w, h); return; }
  c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(s.img, -w / 2, -h / 2, w, h); c.restore();
};

// ── effects ──
export interface Bit { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; size: number; color: string; kind: 'dot' | 'star' | 'ring' | 'leaf' | 'puff'; rot: number; spin: number }
/** Small pieces that fly and fade. Times are in seconds. */
export class Bits {
  list: Bit[] = [];
  add(b: Partial<Bit> & { x: number; y: number; color: string }) { if (this.list.length < 420) this.list.push({ vx: 0, vy: 0, g: 0, t: 0, life: 0.6, size: 5, kind: 'dot', rot: 0, spin: 0, ...b }); }
  burst(x: number, y: number, colors: string[], n: number, o: { speed?: number; size?: number; life?: number; g?: number; kind?: Bit['kind']; up?: number } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = (0.35 + Math.random() * 0.65) * (o.speed ?? 220);
      this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 0), g: o.g ?? 0, life: (o.life ?? 0.7) * (0.6 + Math.random() * 0.6), size: (o.size ?? 6) * (0.6 + Math.random() * 0.8), color: colors[i % colors.length], kind: o.kind ?? 'dot', rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 9 });
    }
  }
  ring(x: number, y: number, color: string, size: number, life = 0.5) { this.add({ x, y, color, size, life, kind: 'ring' }); }
  step(dt: number) { for (const b of this.list) { b.t += dt; b.vy += b.g * dt; b.vx *= 1 - 1.6 * dt; b.vy *= 1 - (b.g ? 0.2 : 1.6) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.spin * dt; } this.list = this.list.filter(b => b.t < b.life); }
  draw(c: Ctx) {
    for (const b of this.list) {
      const k = b.t / b.life;
      c.globalAlpha = b.kind === 'puff' ? 0.5 * (1 - k) : Math.min(1, (1 - k) * 2);
      if (b.kind === 'ring') { c.strokeStyle = b.color; c.lineWidth = b.size * 0.14 * (1 - k) + 0.5; circle(c, b.x, b.y, b.size * easeOut(k)); c.stroke(); continue; }
      c.fillStyle = b.color;
      if (b.kind === 'star') star(c, b.x, b.y, b.size * (1 - k * 0.5), b.size * 0.45 * (1 - k * 0.5), 5, b.rot);
      else if (b.kind === 'leaf') oval(c, b.x, b.y, b.size, b.size * 0.45, b.rot);
      else if (b.kind === 'puff') circle(c, b.x, b.y, b.size * (0.6 + k));
      else circle(c, b.x, b.y, b.size * (1 - k * 0.7));
      c.fill();
    }
    c.globalAlpha = 1;
  }
}

export interface Word { x: number; y: number; text: string; color: string; size: number; t: number; life: number }
/** Words that pop up and drift away ("+20", "Saved!"). */
export class Words {
  list: Word[] = [];
  add(x: number, y: number, text: string, color = '#fff', size = 26, life = 1) { this.list = this.list.slice(-14); this.list.push({ x, y, text, color, size, t: 0, life }); }
  step(dt: number) { for (const w of this.list) w.t += dt; this.list = this.list.filter(w => w.t < w.life); }
  /** `rise` = how far they drift up; leave it out in scenes measured in pixels. */
  draw(c: Ctx, rise?: number) {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const w of this.list) {
      const k = w.t / w.life, s = REDUCED() ? 1 : backOut(Math.min(1, w.t / 0.18));
      c.save(); c.globalAlpha = Math.min(1, (1 - k) * 3); c.translate(w.x, w.y - (rise ?? 34) * easeOut(k)); c.scale(s, s);
      c.font = `${w.size}px "Fredoka One", Fredoka, Nunito, sans-serif`;
      c.strokeStyle = 'rgba(18,6,43,.85)'; c.lineWidth = w.size * 0.22; c.strokeText(w.text, 0, 0); c.fillStyle = w.color; c.fillText(w.text, 0, 0); c.restore();
    }
    c.globalAlpha = 1;
  }
}
/** A short shake that dies away. */
export class Shake { private left = 0; private power = 0; hit(power: number) { if (REDUCED()) return; this.power = Math.max(this.power, power); this.left = 0.28; } step(dt: number) { this.left = Math.max(0, this.left - dt); if (!this.left) this.power = 0; } get at(): [number, number] { const k = this.power * (this.left / 0.28); return k ? [(Math.random() - 0.5) * 2 * k, (Math.random() - 0.5) * 2 * k] : [0, 0]; } }

/** A drawing (about 1 unit from the middle to the edge) as a picture for the page. */
export function picture(draw: (c: Ctx) => void, unit = 66, px = 160): string {
  const k = canvas(px, px), c = k.getContext('2d');
  if (!c) return '';
  c.translate(px / 2, px / 2); c.scale(unit, unit); draw(c);
  return k.toDataURL();
}
