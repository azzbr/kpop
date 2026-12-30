// Draws Tiny Town: the floating island, everything on it from back to front, and the friends who walk its roads.
import { Bits, REDUCED, Sprites, TAU, Words, alpha, backOut, canvas, circle, down, oval, poly, stamp } from '../art/kit';
import type { Ctx } from '../art/kit';
import { GUESTS } from '../cloudCafeLogic';
import type { Guest } from '../cloudCafeLogic';
import { guest } from '../cafe/cafeArt';
import { SIZE, count, sidesOf } from '../tinyTownLogic';
import type { Kind, Town } from '../tinyTownLogic';
import { K, MOVES, balloon, iso, lawn, playground, road, sails, still, water, wheel } from './townArt';

interface Walker { who: Guest; from: number; to: number; t: number; wait: number; hop: number }
const HALF = (SIZE - 1) / 2;
/** How far a thing reaches up (the rest fit in 2.3): its picture is no bigger than it has to be. */
const UP: Partial<Record<Kind, number>> = { windmill: 4.1, lighthouse: 4.1, clock: 4.1 };

export class TownScene {
  u = 40; private cx = 0; private cy = 0; private art = new Sprites(80); private sky: HTMLCanvasElement | null = null; private ground: HTMLCanvasElement | null = null; private key = ''; private groundKey = '';
  private bits = new Bits(); private words = new Words(); private walkers: Walker[] = []; private born = new Map<number, number>(); private last = 0; private clock = 0; private dark = 0; private ducks: { i: number; t: number }[] = [];

  /** The middle of a square on the screen. */
  spot(i: number, z = 0): [number, number] { const [x, y] = iso((i % SIZE) - HALF, Math.floor(i / SIZE) - HALF, z); return [this.cx + x * this.u, this.cy + y * this.u]; }
  squareAt(sx: number, sy: number): number {
    const a = (sx - this.cx) / this.u, b = (sy - this.cy) / this.u / K, x = Math.round((a + b) / 2 + HALF), y = Math.round((b - a) / 2 + HALF);
    return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : y * SIZE + x;
  }
  built(i: number, kind: Kind) {
    this.born.set(i, 0); const [x, y] = this.spot(i), u = this.u;
    this.bits.burst(x, y, kind === 'grass' ? ['#d9c9a8', '#fff'] : kind === 'water' ? ['#fff', '#a5dcff', '#6cc6f4'] : ['#fff', '#fff3bf', '#c9f2b5'], 12, { speed: u * 2.6, size: u * 0.13, kind: 'puff', life: 0.5 });
  }
  party(text: string) { const cols = ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#f783ac', '#b197fc']; for (let i = 0; i < 5; i++) { const [x, y] = this.spot(Math.floor(Math.random() * SIZE * SIZE)); this.bits.burst(x, y - this.u, cols, 18, { speed: this.u * 7, size: this.u * 0.13, life: 1.4, g: this.u * 7, up: this.u * 3, kind: 'star' }); } this.words.add(this.cx, this.cy - this.u * 3, text, '#fff', Math.min(46, this.u * 1.1), 2.2); }

  draw(c: Ctx, v: { w: number; h: number; dpr: number; top: number; bottom: number }, t: Town, o: { night: boolean; ghost: { i: number; ok: boolean } | null }) {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.clock += dt; const time = this.clock, calm = REDUCED();
    this.dark += ((o.night ? 1 : 0) - this.dark) * Math.min(1, dt * 3); const night = this.dark > 0.5;
    const key = [v.w, v.h, v.dpr, v.top, v.bottom].join();
    if (key !== this.key) { this.key = key; const room = v.h - v.top - v.bottom; this.u = Math.min((v.w - 16) / (SIZE * 2), room / (SIZE * 2 * K + 3.6)); this.cx = v.w / 2; this.cy = v.top + room / 2 + this.u * 0.45; this.art.size(this.u * v.dpr); this.sky = canvas(v.w * v.dpr, v.h * v.dpr); const s = this.sky.getContext('2d')!; s.scale(v.dpr, v.dpr); this.air(s, v.w, v.h); }
    const u = this.u; c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); c.drawImage(this.sky!, 0, 0, v.w, v.h);
    this.bits.step(dt); this.words.step(dt);
    // Clouds drift behind the island.
    c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 5; i++) { const x = ((i * 0.27 + (calm ? 0 : time * 0.004 * (1 + i * 0.3))) % 1.3 - 0.15) * v.w, y = v.h * [0.13, 0.82, 0.3, 0.68, 0.93][i], r = u * (0.6 + (i % 3) * 0.25); for (const [a, b, q] of [[-1.1, 0.15, 0.6], [0, -0.15, 0.95], [1.1, 0.15, 0.7]]) { circle(c, x + a * r, y + b * r, q * r); c.fill(); } }
    c.drawImage(this.land(t, v), 0, 0, v.w, v.h);

    const at = (i: number, draw: () => void, scale = 1, lift = 0) => { const [x, y] = this.spot(i); c.save(); c.translate(x, y - lift * u); c.scale(u, u * scale); draw(); c.restore(); };
    c.lineCap = 'round'; c.lineWidth = u * 0.045;
    for (let i = 0; i < t.length; i++) {
      if (t[i].kind !== 'water' && !t[i].bridge) continue;
      const [x, y] = this.spot(i);
      if (!calm || i % 3 === 0) { const k = Math.sin(time * 1.4 + i * 1.7); c.strokeStyle = `rgba(255,255,255,${0.35 + k * 0.2})`; c.beginPath(); c.moveTo(x - u * (0.3 - k * 0.06), y + u * 0.04); c.quadraticCurveTo(x, y + u * (0.1 + k * 0.03), x + u * (0.3 - k * 0.06), y + u * 0.04); c.stroke(); }
    }
    if (o.ghost && o.ghost.i >= 0) at(o.ghost.i, () => { c.fillStyle = o.ghost!.ok ? 'rgba(255,255,255,.45)' : 'rgba(255,107,107,.45)'; poly(c, [iso(-0.5, -0.5), iso(0.5, -0.5), iso(0.5, 0.5), iso(-0.5, 0.5)]); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.07; c.lineJoin = 'round'; c.stroke(); });

    this.walk(t, dt); this.swim(t, dt);
    const lights: [number, number, number, string][] = [];
    // Back to front: every row of squares, then who walks there.
    for (let s = 0; s <= (SIZE - 1) * 2; s++) {
      for (let y = Math.max(0, s - SIZE + 1); y <= Math.min(SIZE - 1, s); y++) {
        const i = y * SIZE + (s - y), q = t[i]; if (q.kind === 'grass' || q.kind === 'road' || q.kind === 'water') continue;
        const b = this.born.get(i); let pop = 1; if (b !== undefined) { const k = b + dt / 0.35; if (k >= 1) this.born.delete(i); else { this.born.set(i, k); pop = calm ? 1 : backOut(k); } }
        const [x, yy] = this.spot(i), n = (i * 7 + Math.floor(i / SIZE) * 3) % 12;
        if (MOVES.has(q.kind)) at(i, () => { if (q.kind === 'playground') playground(c, calm ? 0.3 : time); else if (q.kind === 'wheel') wheel(c, calm ? 0.2 : time * 0.35, night); else balloon(c, calm ? 0 : time + i, i); }, pop);
        else { const up = UP[q.kind] ?? (q.kind === 'house' ? 1.6 + q.floors * 0.5 : 2.3), mid = (up - 1.1) / 2, sp = this.art.get(`${q.kind}${q.floors}${q.color}${q.kind === 'tree' || q.kind === 'flowers' ? n % 4 : 0}${night ? 1 : 0}`, 2.3, up + 1.1, k => { k.translate(0, mid); still(k, q, n, night); }); stamp(c, sp, x, yy - mid * u * pop, u, 0, pop); }
        if (q.kind === 'windmill') at(i, () => sails(c, calm ? 0.4 : time * 0.9), pop);
        if (q.kind === 'fountain' && !calm) for (let k = 0; k < 5; k++) { const f = (time * 1.2 + k / 5) % 1, a = (k / 5) * TAU + time * 0.3; c.fillStyle = `rgba(214,242,255,${1 - f * 0.6})`; circle(c, x + Math.cos(a) * f * u * 0.4, yy - u * (0.62 + Math.sin(f * Math.PI) * 0.36 - f * 0.55), u * 0.055); c.fill(); }
        if (q.kind === 'house') { for (let f = 0; f < q.floors; f++) lights.push([x, yy - u * (0.2 + f * 0.46), u * 0.62, '#d99a35']); if (!calm && q.floors % 2) { const f = (time * 0.35 + i * 0.13) % 1; c.fillStyle = `rgba(255,255,255,${0.5 * (1 - f)})`; circle(c, x + u * (0.26 + f * 0.2), yy - u * (q.floors * 0.46 + 0.55 + f * 0.6), u * (0.07 + f * 0.13)); c.fill(); } }
        else if (q.kind === 'lamp') lights.push([x, yy - u * 0.92, u * 1.7, '#ffe27a']); else if (q.kind === 'shop') lights.push([x, yy - u * 0.25, u, '#ffcf5c']); else if (q.kind === 'clock') lights.push([x, yy - u * 1.1, u * 0.9, '#fff3a3']); else if (q.kind === 'wheel') lights.push([x, yy - u, u * 1.5, '#ff9ed0']); else if (q.kind === 'lighthouse') lights.push([x, yy - u * 1.52, u * 2, '#fff3a3']);
      }
      for (const w of this.walkers) if (this.depth(w) === s) this.friend(c, w, t);
      for (const d of this.ducks) if ((d.i % SIZE) + Math.floor(d.i / SIZE) === s) this.duck(c, d, time);
    }

    if (this.dark > 0.02) {
      c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(74,72,160,${this.dark * 0.78})`; c.fillRect(0, 0, v.w, v.h); c.globalCompositeOperation = 'screen';
      for (const [x, y, r, col] of lights) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(col, 0.6 * this.dark)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; circle(c, x, y, r); c.fill(); }
      if (!calm) t.forEach((q, i) => { if (q.kind !== 'lighthouse') return; const [x, y] = this.spot(i, 1.52), a = time * 0.8; for (const s of [0, Math.PI]) { const g = c.createRadialGradient(x, y, 0, x, y, u * 6); g.addColorStop(0, `rgba(255,243,163,${0.6 * this.dark})`); g.addColorStop(1, 'rgba(255,243,163,0)'); c.fillStyle = g; poly(c, [[x, y], [x + Math.cos(a + s - 0.13) * u * 6, y + Math.sin(a + s - 0.13) * u * 6 * K], [x + Math.cos(a + s + 0.13) * u * 6, y + Math.sin(a + s + 0.13) * u * 6 * K]]); c.fill(); } });
      c.restore(); for (let i = 0; i < 40; i++) { const x = ((i * 137.5) % 100) / 100 * v.w, y = ((i * 61.8) % 100) / 100 * v.h; if (this.squareAt(x, y) >= 0) continue; c.fillStyle = `rgba(255,255,255,${this.dark * (0.45 + 0.4 * Math.sin(time * 1.5 + i))})`; circle(c, x, y, 1.2 + (i % 3) * 0.6); c.fill(); }
    }
    this.bits.draw(c); this.words.draw(c);
  }
  private sides(_: Town, i: number) { const x = i % SIZE, y = Math.floor(i / SIZE); return [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => (x + a < 0 || y + b < 0 || x + a >= SIZE || y + b >= SIZE ? -1 : (y + b) * SIZE + x + a)); }

  // ── the friends: one for every house (up to twelve), wandering from road to road ──
  private walk(t: Town, dt: number) {
    const roads = t.flatMap((q, i) => (q.kind === 'road' ? [i] : [])), want = roads.length > 1 ? Math.min(12, count(t, 'house'), roads.length) : 0;
    this.walkers = this.walkers.filter(w => t[w.from].kind === 'road' && t[w.to].kind === 'road').slice(0, want);
    while (this.walkers.length < want) { const i = roads[Math.floor(Math.random() * roads.length)]; this.walkers.push({ who: GUESTS[this.walkers.length % GUESTS.length], from: i, to: i, t: 1, wait: Math.random() * 1.5, hop: Math.random() }); }
    if (REDUCED()) return;
    for (const w of this.walkers) {
      if (w.wait > 0) { w.wait -= dt; continue; }
      w.t += dt / 1.15; w.hop += dt * 4;
      if (w.t >= 1) { const back = w.from; w.from = w.to; w.t = 0; const go = sidesOf(w.from).filter(k => t[k].kind === 'road'), on = go.filter(k => k !== back); w.to = (on.length ? on : go)[Math.floor(Math.random() * (on.length || go.length))] ?? w.from; if (Math.random() < 0.18 || w.to === w.from) w.wait = 0.6 + Math.random() * 1.6; }
    }
  }
  private depth(w: Walker) { const k = w.t < 0.5 ? w.from : w.to; return (k % SIZE) + Math.floor(k / SIZE); }
  private friend(c: Ctx, w: Walker, t: Town) {
    const a = this.spot(w.from), b = this.spot(w.to), u = this.u, off = u * 0.12, lift = (k: number) => (t[k].bridge ? u * 0.14 : 0), x = a[0] + (b[0] - a[0]) * w.t + off, y = a[1] + (b[1] - a[1]) * w.t - (lift(w.from) * (1 - w.t) + lift(w.to) * w.t), hop = w.wait > 0 ? 0 : Math.abs(Math.sin(w.hop * Math.PI)) * u * 0.09, r = u * 0.215;
    c.fillStyle = 'rgba(20,60,50,.26)'; oval(c, x, y + r * 0.05, r * 0.95, r * 0.42); c.fill();
    const lx = Math.sign(Math.round(b[0] - a[0])) * 0.8; stamp(c, this.art.get(`f${w.who}${lx}`, 0.8, 1.05, q => { q.scale(0.24, 0.24); q.translate(0, -0.55); guest(q, w.who, 'happy', false, [lx, 0.2]); }), x, y - r * 1.45 - hop, u);
  }
  private swim(t: Town, dt: number) {
    const lakes = t.flatMap((q, i) => (q.kind === 'water' && sidesOf(i).filter(k => t[k].kind === 'water').length > 1 ? [i] : [])), want = Math.min(4, Math.floor(lakes.length / 3));
    this.ducks = this.ducks.filter(d => t[d.i].kind === 'water').slice(0, want); while (this.ducks.length < want) this.ducks.push({ i: lakes[(this.ducks.length * 3) % lakes.length], t: Math.random() * 6 }); for (const d of this.ducks) d.t += dt;
  }
  private duck(c: Ctx, d: { i: number; t: number }, time: number) { const [x0, y0] = this.spot(d.i), u = this.u, a = REDUCED() ? 1 : d.t * 0.7, x = x0 + Math.cos(a) * u * 0.34, y = y0 + Math.sin(a) * u * 0.2, dir = Math.sin(a) > 0 ? -1 : 1, r = u * 0.14; c.save(); c.translate(x, y + Math.sin(time * 3 + d.i) * u * 0.012); c.scale(dir * r, r); c.fillStyle = 'rgba(255,255,255,.45)'; oval(c, 0, 0.35, 1.35, 0.4); c.fill(); c.fillStyle = '#ffd43b'; c.strokeStyle = '#a86a00'; c.lineWidth = 0.13; c.beginPath(); c.moveTo(-1.1, -0.25); c.quadraticCurveTo(-0.9, 0.55, 0, 0.5); c.quadraticCurveTo(0.95, 0.45, 0.75, -0.2); c.quadraticCurveTo(-0.2, -0.45, -1.1, -0.25); c.fill(); c.stroke(); circle(c, 0.6, -0.65, 0.5); c.fill(); c.stroke(); c.fillStyle = '#ff922b'; oval(c, 1.16, -0.56, 0.28, 0.15); c.fill(); c.fillStyle = '#2b1440'; circle(c, 0.72, -0.76, 0.1); c.fill(); c.restore(); }

  // The island with its grass, roads and water, painted once and kept until something on the ground changes.
  private land(t: Town, v: { w: number; h: number; dpr: number }): HTMLCanvasElement {
    const key = this.key + t.map(q => (q.kind === 'road' ? (q.bridge ? 'b' : 'r') : q.kind === 'water' ? 'w' : '-')).join('');
    if (this.ground && key === this.groundKey) return this.ground;
    if (!this.ground || this.ground.width !== this.sky!.width || this.ground.height !== this.sky!.height) this.ground = canvas(v.w * v.dpr, v.h * v.dpr);
    this.groundKey = key;
    const c = this.ground.getContext('2d')!, u = this.u;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.ground.width, this.ground.height); c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    this.island(c);
    for (let i = 0; i < t.length; i++) {
      const q = t[i], [x, y] = this.spot(i), n = this.sides(t, i);
      stamp(c, this.art.get(`g${(i + Math.floor(i / SIZE)) % 2}`, 2.06, 2 * K + 0.06, k => lawn(k, !!((i + Math.floor(i / SIZE)) % 2))), x, y, u);
      if (q.kind === 'water' || q.bridge) { const side = n.map(k => (k < 0 ? false : t[k].kind === 'water' || !!t[k].bridge)); stamp(c, this.art.get(`w${side.map(Number).join('')}`, 2.06, 2 * K + 0.06, k => water(k, side)), x, y, u); }
      if (q.kind === 'road') { const side = n.map(k => k >= 0 && t[k].kind === 'road'); stamp(c, this.art.get(`r${side.map(Number).join('')}${q.bridge ? 1 : 0}`, 2.06, 2 * K + 0.4, k => road(k, side, !!q.bridge)), x, y, u); }
    }
    return this.ground;
  }

  // ── the island and the sky ──
  private island(c: Ctx) {
    const u = this.u, e = SIZE / 2, p = (x: number, y: number, z = 0): [number, number] => { const [a, b] = iso(x, y, z); return [this.cx + a * u, this.cy + b * u]; }, g = 0.18, L = p(-e - g, e + g), B = p(e + g, e + g), R = p(e + g, -e - g), T = p(-e - g, -e - g);
    const rock = (from: [number, number], to: [number, number], a: string, b: string, n: number, deep: number) => { c.fillStyle = down(c, from[1], this.cy + u * (e * 2 * K + deep), a, b); c.beginPath(); c.moveTo(...from); c.lineTo(...to); for (let i = 1; i <= n; i++) { const k = i / n, x = to[0] + (from[0] - to[0]) * k, y = to[1] + (from[1] - to[1]) * k; c.lineTo(x + (i % 2 ? u * 0.16 : 0), y + u * (i === n ? 0.35 : (i % 2 ? 1.05 : 0.6) + (1 - k) * deep * 0.55)); } c.closePath(); c.fill(); };
    rock(L, B, '#c98a56', '#8a5a7a', 9, 2.1); rock(R, B, '#a86f45', '#6f4668', 9, 2.1);
    c.fillStyle = '#6fbf5a'; poly(c, [L, B, [B[0], B[1] + u * 0.22], [L[0], L[1] + u * 0.22]]); c.fill(); c.fillStyle = '#5aa94e'; poly(c, [B, R, [R[0], R[1] + u * 0.22], [B[0], B[1] + u * 0.22]]); c.fill();
    c.fillStyle = '#84d46e'; poly(c, [T, R, B, L]); c.fill();
  }
  private air(c: Ctx, w: number, h: number) { c.fillStyle = down(c, 0, h, '#7cc4ff', '#bfe6ff', '#ffe9f3'); c.fillRect(0, 0, w, h); }
}
