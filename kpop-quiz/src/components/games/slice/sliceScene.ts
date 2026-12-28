// Ninja Slice's pictures and effects. It reads the world (ninjaSliceLogic.ts) and never changes it:
// halves, drops, splashes and texts live only here. Sizes are in the world's units.
import { FRUITS, gravityOf } from '../ninjaSliceLogic';
import type { Item, SliceEvent, SliceWorld, View } from '../ninjaSliceLogic';
import { LOOKS, SliceArt } from './fruitArt';
import { paintGarden } from './garden';
import type { Lantern } from './garden';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Half { fruit: number; x: number; y: number; vx: number; vy: number; turn: number; cut: number; side: 1 | -1; spin: number; tilt: number; age: number }
interface Drop { x: number; y: number; vx: number; vy: number; r: number; color: string; life: number; max: number; heavy: boolean }
interface Splat { x: number; y: number; r: number; turn: number; color: string; dark: string; n: number; life: number; max: number }
interface Words { x: number; y: number; text: string; color: string; size: number; life: number; max: number }
interface Point { x: number; y: number; t: number }

const INK = '#4c2aa8', INK_DARK = '#1d0b45';
const BLADE_TICKS = 13;
/** Most drops on screen at once; a slow device gets fewer. */
const DROPS = 170;

export class SliceScene {
  /** Reduced motion: no shake, no flying ink, fewer drops. */
  calm = false;
  readonly canvas: HTMLCanvasElement;
  private c: Ctx;
  private art = new SliceArt(1);
  private view: View = { w: 760, h: 760, scale: 1 };
  private dpr = 1;
  private back: HTMLCanvasElement | null = null;
  private lanterns: Lantern[] = [];
  private lamp: HTMLCanvasElement | null = null;
  private halves: Half[] = [];
  private drops: Drop[] = [];
  private splats: Splat[] = [];
  private ink: Splat[] = [];
  private words: Words[] = [];
  private blade: Point[] = [];
  private petals = Array.from({ length: 9 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(0.6, 1.2), a: rnd(0, TAU) }));
  private shakeBy = 0;
  private flash = 0;
  private stormGlow = 0;
  private clock = 0;
  private slow = 0;
  private few = 1;
  bladeColor = '#7ff0ff';

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', { alpha: false })!;
  }

  resize(view: View, dpr: number) {
    if (view.w === this.view.w && view.h === this.view.h && view.scale === this.view.scale && dpr === this.dpr && this.back) return;
    this.view = view;
    this.dpr = dpr;
    this.art = new SliceArt(view.scale * dpr);
    const g = paintGarden(view.w, view.h, view.scale * Math.min(dpr, 1.5));
    this.back = g.back; this.lamp = g.lamp; this.lanterns = g.lanterns;
  }

  reset() { this.halves = []; this.drops = []; this.splats = []; this.ink = []; this.words = []; this.blade = []; this.shakeBy = 0; this.flash = 0; this.stormGlow = 0; }

  // ---- what happened
  on(e: SliceEvent) {
    if (e.type === 'slice') this.split(e.item, e.cut, e.points, e.mult);
    else if (e.type === 'bomb') this.spill(e.item);
    else if (e.type === 'poof') this.spray(e.item.x, e.item.y, '#c4b5fd', 14, 5, false);
    else if (e.type === 'clock') { this.spray(e.item.x, e.item.y, '#66d9e8', 22, 7, false); this.say(e.item.x, e.item.y, '+3 seconds!', '#c5f6fa', 46); }
    else if (e.type === 'storm') {
      for (const color of ['#ffd43b', '#ff8787', '#8ce99a', '#74c0fc']) this.spray(e.item.x, e.item.y, color, 12, 9, false);
      this.say(this.view.w / 2, this.view.h * 0.34, 'FRUIT STORM!', '#ffe066', 84, 95);
      this.shakeBy = 10;
    } else if (e.type === 'many') {
      this.say(e.x, Math.max(90, e.y - 70), `${e.n} in one! +${e.bonus}`, '#ffffff', 52 + Math.min(20, e.n * 3), 70);
      this.shakeBy = Math.max(this.shakeBy, 4 + e.n);
    } else if (e.type === 'comboEnd') this.say(this.view.w / 2, this.view.h * 0.24, `${e.combo} combo!`, '#ffd8a8', 48, 60);
  }

  private say(x: number, y: number, text: string, color: string, size: number, life = 48) { this.words.push({ x, y, text, color, size, life, max: life }); if (this.words.length > 9) this.words.shift(); }

  private spray(x: number, y: number, color: string, n: number, speed: number, heavy = true, along?: number) {
    const m = Math.ceil(n * this.few * (this.calm ? 0.4 : 1));
    for (let i = 0; i < m && this.drops.length < DROPS; i++) {
      // Juice flies along the cut, both ways, with some mess.
      const a = along === undefined ? rnd(0, TAU) : along + (i % 2 ? Math.PI : 0) + rnd(-0.6, 0.6);
      const v = speed * rnd(0.35, 1.25), life = rnd(22, 46);
      this.drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, r: rnd(3, 9), color, life, max: life, heavy });
    }
  }

  private split(item: Item, cut: number, points: number, mult: number) {
    const look = LOOKS[FRUITS[item.fruit].id];
    const nx = -Math.sin(cut), ny = Math.cos(cut);
    for (const side of [1, -1] as const) {
      const push = 2.6;
      this.halves.push({
        fruit: item.fruit, x: item.x, y: item.y, vx: item.vx * 0.8 + nx * push * side, vy: Math.min(item.vy, 2) * 0.6 + ny * push * side - 1.6,
        turn: item.angle, cut, side, spin: rnd(0.02, 0.06) * side * (Math.random() < 0.3 ? -1 : 1), tilt: 0.12, age: 0,
      });
    }
    this.spray(item.x, item.y, look.juice, 15, 9, true, cut);
    this.spray(item.x, item.y, look.juiceDark, 5, 6, true);
    this.splats.push({ x: item.x + rnd(-20, 20), y: item.y + rnd(-20, 20), r: item.r * rnd(1.05, 1.5), turn: rnd(0, TAU), color: look.juice, dark: look.juiceDark, n: Math.floor(rnd(0, 3)), life: 200, max: 200 });
    if (this.splats.length > 16) this.splats.shift();
    const gold = FRUITS[item.fruit].pts >= 20;
    this.say(item.x, item.y - item.r, mult > 1 ? `+${points}  ×${mult}` : `+${points}`, gold ? '#ffe066' : '#ffffff', gold ? 46 : 34 + Math.min(12, mult * 1.5));
    if (gold) this.shakeBy = Math.max(this.shakeBy, 6);
    else this.shakeBy = Math.max(this.shakeBy, 1.5 + Math.min(3, mult * 0.4));
  }

  private spill(item: Item) {
    this.spray(item.x, item.y, INK, 34, 13, true);
    this.say(item.x, item.y - 40, 'Splat!', '#d0bfff', 62, 60);
    this.shakeBy = 20;
    this.flash = 1;
    this.stormGlow = 0;
    const { w, h } = this.view, spots = this.calm ? 1 : 6;
    for (let i = 0; i < spots; i++) {
      const life = rnd(75, 110);
      this.ink.push({ x: i ? rnd(0.05, 0.95) * w : item.x, y: i ? rnd(0.12, 0.88) * h : item.y, r: i ? rnd(70, 150) : 150, turn: rnd(0, TAU), color: INK, dark: INK_DARK, n: i, life, max: life });
    }
  }

  /** The finger is here now (world units); null when it is lifted. */
  touch(x: number, y: number, fresh: boolean) { if (fresh) this.blade = []; this.blade.push({ x, y, t: BLADE_TICKS }); if (this.blade.length > 40) this.blade.shift(); }

  /** One tick of the effects, with the world's own gravity. */
  tick(w: SliceWorld) {
    this.clock++;
    const g = gravityOf(w), floor = this.view.h + 160;
    for (const p of this.halves) { p.vy += g; p.x += p.vx; p.y += p.vy; p.turn += p.spin; p.cut += p.spin; p.age++; p.tilt = Math.min(0.5, p.tilt + 0.022); }
    this.halves = this.halves.filter(p => p.y < floor);
    for (const d of this.drops) { d.vy += d.heavy ? g * 1.2 : g * 0.35; d.x += d.vx; d.y += d.vy; d.vx *= 0.985; d.life--; }
    this.drops = this.drops.filter(d => d.life > 0 && d.y < floor);
    for (const list of [this.splats, this.ink]) for (const s of list) s.life--;
    this.splats = this.splats.filter(s => s.life > 0);
    this.ink = this.ink.filter(s => s.life > 0);
    for (const t of this.words) { t.life--; t.y -= t.life > t.max - 8 ? 2.4 : 0.7; }
    this.words = this.words.filter(t => t.life > 0);
    for (const p of this.blade) p.t--;
    this.blade = this.blade.filter(p => p.t > 0);
    this.shakeBy = this.shakeBy < 0.4 ? 0 : this.shakeBy * 0.86;
    this.flash = Math.max(0, this.flash - 0.05);
    this.stormGlow += ((w.storm > 0 ? 1 : 0) - this.stormGlow) * 0.08;
    // Bombs fizz.
    if (this.clock % 3 === 0) for (const i of w.items) if (i.kind === 'bomb' && this.drops.length < DROPS) {
      const a = i.angle - 1.32, d = i.r * 1.4;
      this.drops.push({ x: i.x + Math.cos(a) * d, y: i.y + Math.sin(a) * d, vx: rnd(-1.5, 1.5), vy: rnd(-3, -0.5), r: rnd(3, 6), color: Math.random() < 0.5 ? '#ffe066' : '#ff922b', life: 14, max: 14, heavy: false });
    }
  }

  /** Frames that take too long: fewer drops. */
  tune(ms: number) { this.slow = this.slow * 0.95 + (ms > 24 ? 1 : 0) * 0.05; if (this.slow > 0.5 && this.few > 0.4) { this.few *= 0.7; this.slow = 0; } }

  info() { return { halves: this.halves.length, drops: this.drops.length, splats: this.splats.length, ink: this.ink.length }; }

  /** `alpha`: how far we are between two ticks (0–1). */
  draw(w: SliceWorld, alpha: number, still: boolean) {
    const { c, view, dpr } = this;
    if (!this.back) return;
    const k = view.scale * dpr;
    c.setTransform(1, 0, 0, 1, 0, 0);
    let sx = 0, sy = 0;
    if (!this.calm && !still && this.shakeBy) { sx = rnd(-1, 1) * this.shakeBy; sy = rnd(-1, 1) * this.shakeBy; }
    c.setTransform(k, 0, 0, k, sx * k, sy * k);
    c.drawImage(this.back, -30, -30, view.w + 60, view.h + 60);

    // Lanterns sway, petals drift.
    const now = this.calm ? 0 : this.clock / 60;
    for (const l of this.lanterns) {
      c.save(); c.translate(l.x, l.y); c.rotate(Math.sin(now * 1.1 + l.x) * 0.05);
      const lw = l.size * 2, lh = lw * (this.lamp!.height / this.lamp!.width);
      c.drawImage(this.lamp!, -lw / 2, 0, lw, lh); c.restore();
    }
    c.fillStyle = 'rgba(255,205,220,0.6)';
    for (const p of this.petals) {
      const y = (p.y + now * 0.035 * p.s) % 1.1, x = (p.x + Math.sin(now * 0.7 + p.a) * 0.04 + now * 0.012) % 1;
      c.beginPath(); c.ellipse(x * view.w, y * view.h, 9 * p.s, 5 * p.s, p.a + now * p.s, 0, TAU); c.fill();
    }
    if (this.stormGlow > 0.02) {
      const g = c.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.15, view.w / 2, view.h / 2, Math.max(view.w, view.h) * 0.75);
      g.addColorStop(0, 'rgba(255,212,59,0)'); g.addColorStop(1, `rgba(255,190,60,${0.5 * this.stormGlow})`);
      c.fillStyle = g; c.fillRect(-30, -30, view.w + 60, view.h + 60);
    }

    // Juice on the wall.
    for (const s of this.splats) this.blot(s, Math.min(1, s.life / 90) * 0.5, 1);

    for (const p of this.halves) this.half(p, alpha);

    for (const i of w.items) {
      const x = i.x - i.vx * (1 - alpha), y = i.y - i.vy * (1 - alpha);
      c.save(); c.translate(x, y); c.rotate(i.angle);
      if (i.kind === 'storm' || i.kind === 'clock') {
        const pulse = 1.5 + 0.12 * Math.sin(this.clock * 0.18);
        const g = c.createRadialGradient(0, 0, i.r * 0.4, 0, 0, i.r * pulse);
        g.addColorStop(0, i.kind === 'storm' ? 'rgba(255,236,130,0.85)' : 'rgba(150,240,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, i.r * pulse, 0, TAU); c.fill();
      }
      const s = i.kind === 'fruit' ? this.art.skin(FRUITS[i.fruit].id, i.r) : this.art.thing(i.kind, i.r);
      const h = s.half * i.r;
      c.drawImage(s.img, -h, -h, h * 2, h * 2);
      c.restore();
    }

    for (const d of this.drops) {
      c.globalAlpha = Math.min(1, d.life / 14);
      c.fillStyle = d.color;
      const len = Math.min(2.2, 1 + Math.hypot(d.vx, d.vy) * 0.09);
      c.beginPath(); c.ellipse(d.x, d.y, d.r * len, d.r / Math.sqrt(len), Math.atan2(d.vy, d.vx), 0, TAU); c.fill();
    }
    c.globalAlpha = 1;

    this.drawBlade();

    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const t of this.words) {
      const age = t.max - t.life, pop = this.calm ? 1 : age < 7 ? 0.5 + (age / 7) * 0.68 : age < 12 ? 1.18 - ((age - 7) / 5) * 0.18 : 1;
      c.globalAlpha = Math.min(1, t.life / 14);
      c.font = `${Math.round(t.size * pop)}px Fredoka, sans-serif`;
      // Never over the edge, however long the text is.
      const room = c.measureText(t.text).width / 2 + t.size * 0.3, x = Math.max(room, Math.min(view.w - room, t.x));
      c.lineWidth = t.size * 0.2; c.strokeStyle = 'rgba(42,12,66,0.85)'; c.strokeText(t.text, x, t.y);
      c.fillStyle = t.color; c.fillText(t.text, x, t.y);
    }
    c.globalAlpha = 1;

    // Ink on the glass: in front of everything, runs down a little and fades.
    for (const s of this.ink) { const age = s.max - s.life; this.blot({ ...s, y: s.y + age * 0.5 }, Math.min(0.94, s.life / 34), this.calm ? 1 : Math.min(1, 0.35 + age * 0.13)); }
    if (this.flash > 0) { c.fillStyle = `rgba(76,42,168,${this.flash * 0.45})`; c.fillRect(-30, -30, view.w + 60, view.h + 60); }
  }

  private blot(s: Splat, alpha: number, grow: number) {
    const { c } = this, img = this.art.splash(s.color, s.dark, s.n), h = img.half * s.r * grow;
    c.save(); c.globalAlpha = alpha; c.translate(s.x, s.y); c.rotate(s.turn); c.drawImage(img.img, -h, -h, h * 2, h * 2); c.restore();
  }

  /** Half a fruit: its skin on one side of the cut, and the cut face tipping towards you. */
  private half(p: Half, alpha: number) {
    const { c } = this, f = FRUITS[p.fruit], look = LOOKS[f.id];
    const skin = this.art.skin(f.id, f.r), face = this.art.face(f.id, f.r), h = skin.half * f.r;
    c.save();
    c.translate(p.x - p.vx * (1 - alpha), p.y - p.vy * (1 - alpha));
    c.rotate(p.cut);
    c.save();
    c.beginPath(); c.rect(-h, p.side > 0 ? 0 : -h, h * 2, h); c.clip();
    c.rotate(p.turn - p.cut); c.drawImage(skin.img, -h, -h, h * 2, h * 2);
    c.restore();
    // How wide the fruit is along the cut.
    const a = p.cut - p.turn, wide = ((look.a * look.b) / Math.hypot(look.b * Math.cos(a), look.a * Math.sin(a))) * f.r;
    c.scale(1, p.tilt); c.rotate(p.turn);
    const fh = face.half * wide;
    c.drawImage(face.img, -fh, -fh, fh * 2, fh * 2);
    c.restore();
  }

  /** A blade of light: thin at both ends, widest just behind the finger. */
  private drawBlade() {
    const { c, blade } = this;
    if (blade.length < 2) return;
    const ribbon = (width: number, color: string) => {
      const l: [number, number][] = [], r: [number, number][] = [];
      for (let i = 0; i < blade.length; i++) {
        const p = blade[i], a = blade[Math.max(0, i - 1)], b = blade[Math.min(blade.length - 1, i + 1)];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, along = i / (blade.length - 1);
        const w = width * (p.t / BLADE_TICKS) * Math.min(1, along * 1.6) * (along > 0.93 ? 0.5 : 1);
        const nx = (-(b.y - a.y) / len) * w, ny = ((b.x - a.x) / len) * w;
        l.push([p.x + nx, p.y + ny]); r.push([p.x - nx, p.y - ny]);
      }
      c.fillStyle = color; c.beginPath();
      l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      for (let i = r.length - 1; i >= 0; i--) c.lineTo(r[i][0], r[i][1]);
      c.closePath(); c.fill();
    };
    c.globalAlpha = 0.28; ribbon(24, this.bladeColor);
    c.globalAlpha = 0.75; ribbon(13, this.bladeColor);
    c.globalAlpha = 1; ribbon(6.5, '#ffffff');
  }
}
