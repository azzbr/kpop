// Draws Cloud Café: the sky, the counter with the friends and their wishes, the cloud cat and the cup she fills.
import { Bits, REDUCED, Shake, Sprites, Words, backOut, box, canvas, circle, clamp, down, easeOut, light, oval, stamp } from '../art/kit';
import type { Ctx } from '../art/kit';
import { FLAVOURS, SEATS, levelOf } from '../cloudCafeLogic';
import type { Cafe, CafeEvent, Guest } from '../cloudCafeLogic';
import { TEA, cloudCat, drink, guest, wish } from './cafeArt';

export interface Room { w: number; h: number; dpr: number }
interface Gone { seat: number; guest: Guest; happy: boolean; t: number }
const WRONG: Record<string, string> = { empty: 'Pour a drink first!', flavour: 'Another flavour, please!', more: 'A little more, please!', less: 'That is too full!', pearls: 'Look at the pearls!', topping: 'Look at the top!' };

export class CafeScene {
  private art = new Sprites(60); private back: HTMLCanvasElement | null = null; private key = '';
  private bits = new Bits(); private words = new Words(); private shake = new Shake();
  private gone: Gone[] = []; private came = new Map<number, number>(); private last = 0; private clock = 0; private cupPop = 0; private paw = 0; private blinkAt = 0;
  private W = 800; private H = 900;

  reset() { this.gone = []; this.came.clear(); this.bits.list = []; this.words.list = []; }
  /** Where things are: a seat's middle, its size, and the cup. */
  seat(i: number) { const w = this.W / SEATS, r = Math.min(w * 0.3, this.H * 0.115); return { x: w * (i + 0.5), y: this.counter() - r * 1.25, r, w }; }
  private counter() { return this.H * 0.6; }
  cup() { const s = Math.min(this.H * 0.17, this.W * 0.16); return { x: this.W * 0.5, y: this.H - s * 1.12, s }; }

  hear(c: Cafe, events: CafeEvent[]) {
    for (const e of events) {
      if (e.type === 'served') {
        const s = this.seat(e.seat); this.gone.push({ seat: e.seat, guest: e.guest, happy: true, t: 0 }); this.cupPop = 0;
        this.words.add(s.x, s.y - s.r * 1.5, `+${e.points}`, '#fff', s.r * 0.72, 1.3); if (e.perfect) this.words.add(s.x, s.y - s.r * 2.3, 'Perfect!', '#ffe066', s.r * 0.6, 1.4); else if (e.streak > 2) this.words.add(s.x, s.y - s.r * 2.3, `${e.streak} in a row!`, '#ffe066', s.r * 0.5, 1.4);
        this.bits.burst(s.x, s.y, ['#ff8fb3', '#ffd43b', '#fff', '#b197fc'], e.perfect ? 34 : 18, { speed: s.r * 6, size: s.r * 0.13, life: 0.9, kind: 'star', g: s.r * 5, up: s.r * 2 });
      } else if (e.type === 'leave') { this.gone.push({ seat: e.seat, guest: e.guest, happy: false, t: 0 }); }
      else if (e.type === 'wrong') { const s = this.seat(e.seat); this.words.add(clamp(s.x, this.W * 0.22, this.W * 0.78), s.y - s.r * 1.35, WRONG[e.part], '#fff', Math.min(s.r * 0.5, 30), 1.5); }
      else if (e.type === 'pour' && e.exact) { const k = this.cup(); this.bits.burst(k.x, k.y - k.s * 0.4, ['#ffd43b', '#fff'], 14, { speed: k.s * 3, size: k.s * 0.08, kind: 'star', life: 0.6 }); }
      else if (e.type === 'spill') { const k = this.cup(); this.bits.burst(k.x, k.y - k.s, [TEA[FLAVOURS[0]].color, '#fff', '#ffa62b'], 30, { speed: k.s * 4, size: k.s * 0.1, g: k.s * 14, up: k.s * 3 }); this.words.add(k.x, k.y - k.s * 1.2, 'Oops, too full!', '#fff', Math.min(34, k.s * 0.42), 1.3); this.shake.hit(5); this.cupPop = 0; }
    }
    for (const f of c.seats) if (f && !this.came.has(f.id)) this.came.set(f.id, 0);
  }

  draw(c: Ctx, v: Room, g: Cafe | null, running: boolean) {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.clock += dt; const t = this.clock, still = REDUCED();
    this.W = v.w; this.H = v.h; const key = [v.w, v.h, v.dpr].join();
    if (key !== this.key || !this.back) { this.key = key; const k = this.back = canvas(v.w * v.dpr, v.h * v.dpr), b = k.getContext('2d')!; b.scale(v.dpr, v.dpr); this.room(b); this.art.size(this.seat(0).r * v.dpr); }
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); c.drawImage(this.back, 0, 0, v.w, v.h); const [jx, jy] = this.shake.at; c.translate(jx, jy);
    this.bits.step(dt); this.words.step(dt); this.shake.step(dt); this.cupPop = Math.min(1, this.cupPop + dt * 4); this.paw += ((g && g.pouring >= 0 ? 1 : 0) - this.paw) * Math.min(1, dt * 12);
    if (now > this.blinkAt + 150) this.blinkAt = now + 1600 + Math.random() * 2600; const blink = now > this.blinkAt, y0 = this.counter();

    // Friends stand behind the counter.
    c.save(); c.beginPath(); c.rect(-20, -20, v.w + 40, y0 + 20 + 4); c.clip();
    for (const q of this.gone) { q.t += dt; const s = this.seat(q.seat), u = q.t / 0.9, x = s.x + (q.seat === 0 ? -1 : 1) * (q.seat === 1 ? 0 : easeOut(u) * s.w), y = s.y + (q.happy ? -Math.abs(Math.sin(u * 9)) * s.r * 0.35 * (1 - u) : 0) + easeOut(Math.max(0, u - 0.25)) * s.r * 2.8; this.friend(c, q.guest, x, y, s.r, q.happy ? 'open' : 'worried', false, [0, 0]); }
    this.gone = this.gone.filter(q => q.t < 0.9);
    g?.seats.forEach((f, i) => {
      if (!f) return;
      const s = this.seat(i), a = still ? 1 : backOut(this.tick(f.id, dt)), left = f.patience / f.full, shake = f.wrong && !still ? Math.sin(t * 26) * s.r * 0.09 : 0;
      this.friend(c, f.guest, s.x + shake, s.y + (1 - a) * s.r * 2.6 + (still ? 0 : Math.sin(t * 2.2 + i * 2) * s.r * 0.03), s.r, left < 0.28 ? 'worried' : 'happy', blink && i === 1, [clamp((v.w / 2 - s.x) / s.w, -0.7, 0.7), 0.5]);
    });
    c.restore();
    this.bench(c, y0);
    g?.seats.forEach((f, i) => { if (f && this.came.get(f.id)! > 0.5) this.bubble(c, f, i, t); });

    // The cat and the cup
    const k = this.cup(), cat = k.s * 0.92; c.save(); c.translate(k.x - k.s * 1.85, v.h - cat * 1.02 + (still ? 0 : Math.sin(t * 2) * 2)); c.scale(cat, cat); cloudCat(c, { blink, mood: g?.seats.some(f => f?.wrong) ? 'open' : 'happy', look: [0.8, 0.15], paw: this.paw }); c.restore();
    if (g) {
      if (g.pouring >= 0) { const col = TEA[FLAVOURS[g.pouring]].color, sy = k.y - k.s * 1.36, ly = k.y + k.s * (0.95 - levelOf(g.cup) * 1.8); c.strokeStyle = light(col, 0.2); c.lineCap = 'round'; c.lineWidth = k.s * 0.17 + Math.sin(t * 40); c.beginPath(); c.moveTo(k.x, sy); c.lineTo(k.x, ly); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = k.s * 0.05; c.beginPath(); c.moveTo(k.x - k.s * 0.04, sy); c.lineTo(k.x - k.s * 0.04, ly); c.stroke(); this.tap(c, k.x, sy, k.s, col); if (Math.random() < 0.5) this.bits.add({ x: k.x + (Math.random() - 0.5) * k.s * 0.5, y: ly, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 60, g: 400, life: 0.35, size: k.s * 0.05, color: light(col, 0.4) }); }
      const two = g.cup.layers.length > 1 || g.seats.some(f => f && f.order.flavours.length > 1); c.save(); c.translate(k.x, k.y); const z = k.s * (still ? 1 : 0.7 + 0.3 * backOut(this.cupPop)); c.scale(z, z); drink(c, g.cup, { marks: two ? 2 : 1, wave: running ? t * (g.pouring >= 0 ? 14 : 3) : 0 }); c.restore();
    }
    this.bits.draw(c); this.words.draw(c);
  }
  private tick(id: number, dt: number) { const v = Math.min(1, (this.came.get(id) ?? 0) + dt * 2.6); this.came.set(id, v); return v; }
  private friend(c: Ctx, g: Guest, x: number, y: number, r: number, mood: 'happy' | 'open' | 'worried', blink: boolean, look: [number, number]) {
    const l: [number, number] = [Math.round(look[0] * 2) / 2, look[1]];
    stamp(c, this.art.get(`${g}${mood}${blink ? 1 : 0}${l[0]}`, 3.4, 5, q => { q.translate(0, -0.6); guest(q, g, mood, blink, l); }), x, y + 0.6 * r, r);
  }
  private tap(c: Ctx, x: number, y: number, s: number, col: string) { c.fillStyle = down(c, y - s * 0.5, y, '#eef1fb', '#aeb7d3'); c.strokeStyle = '#5c4882'; c.lineWidth = 2.5; box(c, x - s * 0.16, y - s * 0.42, s * 0.32, s * 0.46, s * 0.08); c.fill(); c.stroke(); c.fillStyle = col; circle(c, x, y - s * 0.42, s * 0.24); c.fill(); c.stroke(); }

  private bubble(c: Ctx, f: NonNullable<Cafe['seats'][number]>, i: number, t: number) {
    const s = this.seat(i), left = f.patience / f.full, h = s.r * 2.05, w = Math.min(s.w - 10, s.r * 2.35), x = s.x - w / 2, y = Math.max(6, s.y - s.r * 1.2 - h - s.r * 0.18), hurry = left < 0.28 && !REDUCED() ? Math.sin(t * 10) * 2 : 0;
    c.save(); c.translate(hurry, 0); c.fillStyle = 'rgba(70,40,110,.2)'; box(c, x + 3, y + 6, w, h, 20); c.fill(); c.fillStyle = f.wrong ? '#fff0f3' : '#fff'; c.strokeStyle = f.wrong ? '#ff6b81' : '#c9b8ea'; c.lineWidth = 3; box(c, x, y, w, h, 20); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(s.x - 12, y + h - 2); c.lineTo(s.x, y + h + 13); c.lineTo(s.x + 12, y + h - 2); c.closePath(); c.fill(); c.beginPath(); c.moveTo(s.x - 13, y + h); c.lineTo(s.x, y + h + 14); c.lineTo(s.x + 13, y + h); c.stroke();
    const z = h * 0.335, o = f.order, key = `w${o.flavours.join()}|${o.pearls}|${o.topping}`; stamp(c, this.art.get(key, 1.7, 2.7, q => { q.translate(0, 0.25); drink(q, wish(o), { marks: 0 }); }), s.x, y + h * 0.44 - z * 0.05, z);
    // How long they'll still wait
    const bw = w - 26, by = y + h - 17, col = left > 0.55 ? '#51cf66' : left > 0.28 ? '#fcc419' : '#ff6b6b'; c.fillStyle = '#ece4fa'; box(c, x + 13, by, bw, 9, 5); c.fill(); c.fillStyle = col; box(c, x + 13, by, Math.max(9, bw * left), 9, 5); c.fill();
    c.restore();
  }
  private bench(c: Ctx, y: number) {
    const h = this.H * 0.075; c.fillStyle = 'rgba(70,40,110,.22)'; c.fillRect(0, y + h, this.W, 8); c.fillStyle = down(c, y, y + h, '#ffd9b0', '#f0b47c'); box(c, -10, y, this.W + 20, h, 12); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, y + 4, this.W, 5); c.strokeStyle = '#b87a45'; c.lineWidth = 3; box(c, -10, y, this.W + 20, h, 12); c.stroke();
  }
  private room(c: Ctx) {
    const { W, H } = this, y = this.counter();
    c.fillStyle = down(c, 0, y, '#8fcbff', '#cfe9ff', '#ffe6f1'); c.fillRect(0, 0, W, H);
    const cloud = (x: number, yy: number, s: number, a: number) => { c.fillStyle = `rgba(255,255,255,${a})`; for (const [dx, dy, r] of [[-0.8, 0.1, 0.42], [-0.25, -0.12, 0.6], [0.4, -0.02, 0.5], [0.9, 0.14, 0.34]]) { circle(c, x + dx * s, yy + dy * s, r * s); c.fill(); } c.fillRect(x - s * 0.9, yy, s * 1.9, s * 0.42); };
    cloud(W * 0.14, H * 0.2, W * 0.09, 0.75); cloud(W * 0.86, H * 0.16, W * 0.11, 0.75); cloud(W * 0.55, H * 0.33, W * 0.08, 0.55); cloud(W * 0.3, H * 0.44, W * 0.13, 0.6); cloud(W * 0.95, H * 0.46, W * 0.12, 0.6);
    // Awning
    const n = Math.max(7, Math.round(W / 84)), sw = W / n, ah = Math.min(54, H * 0.055);
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#fff' : '#ff8fb3'; c.fillRect(i * sw, 0, sw + 0.5, ah); c.beginPath(); c.arc((i + 0.5) * sw, ah, sw / 2, 0, Math.PI); c.fill(); } c.fillStyle = 'rgba(90,40,110,.12)'; c.fillRect(0, 0, W, 8);
    // Below the counter: a tiled front of puffy clouds
    c.fillStyle = down(c, y, H, '#f3e8ff', '#dccbf7'); c.fillRect(0, y + 10, W, H - y); c.fillStyle = 'rgba(255,255,255,.55)'; const q = 74; for (let yy = y + 60, r = 0; yy < H + q; yy += q * 0.62, r++) for (let x = (r % 2) * q * 0.5; x < W + q; x += q) { oval(c, x, yy, 13, 8); c.fill(); circle(c, x - 5, yy - 5, 8); c.fill(); circle(c, x + 6, yy - 4, 6.5); c.fill(); }
    // The round mat the cup stands on
    const k = this.cup(); c.fillStyle = 'rgba(120,80,170,.2)'; oval(c, k.x, k.y + k.s * 1.02, k.s * 1.15, k.s * 0.2); c.fill(); c.fillStyle = '#fff'; oval(c, k.x, k.y + k.s * 0.98, k.s * 1.08, k.s * 0.18); c.fill(); c.strokeStyle = '#ff8fb3'; c.lineWidth = 3; c.setLineDash([9, 7]); oval(c, k.x, k.y + k.s * 0.98, k.s * 0.94, k.s * 0.14); c.stroke(); c.setLineDash([]);

  }
}
