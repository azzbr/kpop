// Draws a round of Snake Arena. It only reads the world; effects (bits, words, bulges) live here.
import { Bits, REDUCED, Shake, Sprites, TAU, Words, alpha, box, circle, clamp, dark, light, oval, poly, stamp } from '../art/kit';
import type { Ctx } from '../art/kit';
import { WORLD_R, has, isGhost, radiusOf } from '../snakeArenaLogic';
import type { PowerKind, Snake, SnakeEvent, SnakeWorld } from '../snakeArenaLogic';
import { BOT_SKIN, DECOR, MY_SKIN, POWER_LOOK, blanket, fruit, golden, goody, head, hedge, lawn, mark, orb } from './snakeArt';
import type { Decor } from './snakeArt';

const CELL = 130;
const PATCHES: { x: number; y: number; r: number; fill: string; edge: string; decor: Decor[] }[] = [
  { x: -980, y: 520, r: 420, fill: '#ffe6ab', edge: '#f7d183', decor: ['shell', 'stone', 'shell'] },
  { x: 900, y: -760, r: 460, fill: '#8fe08a', edge: '#7bd179', decor: ['tulip', 'daisy', 'tulip', 'bud'] },
  { x: 720, y: 940, r: 430, fill: '#f3c983', edge: '#e6b566', decor: ['leaf', 'mushroom', 'leaf'] },
  { x: -820, y: -860, r: 440, fill: '#a8d9b0', edge: '#93cb9e', decor: ['bud', 'clover', 'bud'] },
];
const rand = (x: number, y: number, n = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return s - Math.floor(s); };

export interface View { w: number; h: number; dpr: number }

export class SnakeScene {
  private art = new Sprites(2);
  private grass: CanvasPattern | null = null;
  private zoom = 0;
  private bits = new Bits();
  private words = new Words();
  private shake = new Shake();
  private bulges: { snake: number; at: number }[] = [];
  private blinkAt = 0;
  private last = 0;
  private cam = { x: 0, y: 0 };

  reset() { this.zoom = 0; this.bits.list = []; this.words.list = []; this.bulges = []; }

  /** Once per tick, with what just happened. */
  hear(w: SnakeWorld, events: SnakeEvent[]) {
    const me = w.snakes[0], h = me.segs[0], r = radiusOf(me.len);
    for (const b of this.bulges) b.at += 2.2;
    this.bulges = this.bulges.filter(b => b.at < (w.snakes[b.snake]?.segs.length ?? 0));
    for (const e of events) {
      const s = w.snakes[e.snakeId - 1];
      if (e.type === 'eat' && s && this.bulges.length < 40) this.bulges.push({ snake: e.snakeId - 1, at: 1 });
      if (e.type === 'eat' && e.snakeId === 1) this.bits.burst(h.x, h.y, ['#fff', '#ffe066', '#ff8fa3'], 4, { speed: 110, size: 3, life: 0.35 });
      if (e.type === 'death' && s) {
        this.bits.burst(s.segs[0].x, s.segs[0].y, [s.color, light(s.color, 0.5), '#fff'], 30, { speed: 330, size: 9, life: 0.9, kind: 'star' });
        this.bits.ring(s.segs[0].x, s.segs[0].y, '#fff', 130);
        if (e.snakeId === 1) this.shake.hit(14);
        else if (e.byId === 1) { this.words.add(h.x, h.y - r - 34, `${s.name} bumped you!`, '#ffe066', 26, 1.6); this.shake.hit(5); }
      }
      if (e.type === 'saved' && e.snakeId === 1) { this.bits.burst(h.x, h.y, ['#d9f6ff', '#8fdcff', '#fff'], 26, { speed: 300, size: 8 }); this.bits.ring(h.x, h.y, '#c9f2ff', 110); this.words.add(h.x, h.y - r - 34, 'Saved!', '#a5e9ff', 34, 1.2); this.shake.hit(7); }
      if (e.type === 'power' && e.power) { this.bits.burst(h.x, h.y, [POWER_LOOK[e.power].color, '#fff'], 18, { speed: 240, size: 6, kind: 'star' }); this.words.add(h.x, h.y - r - 34, POWER_LOOK[e.power].label + '!', '#fff', 30, 1.1); }
      if (e.type === 'goldenOut') this.words.add(h.x, h.y - r - 60, 'A golden apple!', '#ffd43b', 32, 2);
      if (e.type === 'golden' && s) { this.bits.burst(e.x!, e.y!, ['#ffd43b', '#fff3bf', '#ff922b'], 40, { speed: 380, size: 9, life: 1, kind: 'star' }); this.words.add(e.x!, e.y! - 40, e.snakeId === 1 ? `+${e.value} You got it!` : `${s.name} got it!`, '#ffd43b', 32, 1.6); }
    }
  }

  draw(c: Ctx, view: View, w: SnakeWorld | null, a: number, running: boolean) {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    if (!w) { c.fillStyle = '#6fcb6a'; c.fillRect(0, 0, view.w, view.h); return; }
    if (running) { this.bits.step(dt); this.words.step(dt); this.shake.step(dt); }
    const me = w.snakes[0], mh = me.segs[0], r0 = radiusOf(me.len), still = REDUCED();
    this.cam.x = mh.px + (mh.x - mh.px) * a; this.cam.y = mh.py + (mh.y - mh.py) * a;
    const want = (Math.min(view.w, view.h * 1.1) / 720) * (1.5 - Math.min(0.55, (r0 - 10) * 0.036));
    this.zoom = this.zoom ? this.zoom + (want - this.zoom) * 0.05 : want;
    const z = this.zoom, [jx, jy] = this.shake.at;
    this.art.size(z * view.dpr);
    const hw = view.w / 2 / z, hh = view.h / 2 / z, x0 = this.cam.x - hw, y0 = this.cam.y - hh;
    c.setTransform(view.dpr * z, 0, 0, view.dpr * z, view.dpr * (view.w / 2 - this.cam.x * z + jx), view.dpr * (view.h / 2 - this.cam.y * z + jy));
    const seen = (x: number, y: number, pad = 0) => Math.abs(x - this.cam.x) < hw + pad && Math.abs(y - this.cam.y) < hh + pad;

    this.floor(c, x0, y0, hw * 2, hh * 2, seen);
    const t = now / 1000, bob = still ? 0 : 1;
    for (const f of w.food) {
      if (!seen(f.x, f.y, 24)) continue;
      const pulse = 1 + 0.08 * bob * Math.sin(t * 4 + f.id);
      if (f.big) stamp(c, this.art.get(`o${f.color}`, 3.6 * 10, 3.6 * 10, k => { k.scale(10, 10); orb(k, f.color); }), f.x, f.y, (f.r / 10) * 1.25 * pulse);
      else stamp(c, this.art.get(`f${f.color}${f.id % 3}`, 2.9 * 8, 2.9 * 8, k => { k.scale(8, 8); fruit(k, f.color, f.id % 3); }), f.x, f.y, (f.r / 8) * 1.95 * pulse, ((f.id * 37) % 60 - 30) / 60);
    }
    for (const p of w.powers) if (seen(p.x, p.y, 50)) {
      const y = p.y + bob * Math.sin(t * 2.4 + p.id) * 4;
      c.fillStyle = alpha(POWER_LOOK[p.kind].color, 0.22); circle(c, p.x, y, 34 + bob * Math.sin(t * 3 + p.id) * 4); c.fill();
      stamp(c, this.power(p.kind), p.x, y);
    }
    if (w.golden && seen(w.golden.x, w.golden.y, 90)) {
      const g = w.golden; c.save(); c.translate(g.x, g.y); c.rotate(still ? 0 : t * 0.5); c.fillStyle = 'rgba(255,243,160,.4)';
      for (let i = 0; i < 9; i++) { c.rotate(TAU / 9); poly(c, [[0, 0], [-9, 78], [9, 78]]); c.fill(); } c.restore();
      stamp(c, this.art.get('gold', 4.4 * 20, 4.4 * 20, k => { k.scale(20, 20); golden(k); }), g.x, g.y, 1.2 + bob * 0.07 * Math.sin(t * 5));
    }
    this.edge(c, seen);
    if (now > this.blinkAt + 160) this.blinkAt = now + 1800 + Math.random() * 2600;
    for (const s of [...w.snakes.slice(1), me]) if (s.alive || (s === me && s.segs.length)) this.snake(c, w, s, a, seen, now > this.blinkAt, t);
    this.bits.draw(c); this.words.draw(c);

    // On the glass: where the golden apple is, and the little map.
    c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    if (w.golden && !seen(w.golden.x, w.golden.y, -20)) this.pointer(c, view, Math.atan2(w.golden.y - this.cam.y, w.golden.x - this.cam.x), t);
    this.map(c, view, w);
  }

  private power(kind: PowerKind) { return this.art.get(`p${kind}`, 2.7 * 22, 2.7 * 22, k => { k.scale(22, 22); goody(k, kind); }); }

  private floor(c: Ctx, x: number, y: number, w: number, h: number, seen: (x: number, y: number, pad?: number) => boolean) {
    if (!this.grass) { this.grass = c.createPattern(lawn(2), 'repeat'); this.grass?.setTransform(new DOMMatrix().scale(0.5)); }
    c.fillStyle = this.grass ?? '#6fcb6a'; c.fillRect(x - 20, y - 20, w + 40, h + 40);
    for (const p of PATCHES) {
      if (!seen(p.x, p.y, p.r + 40)) continue;
      for (const [k, f] of [[26, p.edge], [0, p.fill]] as const) {
        c.fillStyle = f; c.beginPath();
        for (let i = 0; i <= 40; i++) { const an = (i / 40) * TAU, rr = p.r + k + Math.sin(an * 5 + p.x) * 22 + Math.sin(an * 3) * 18; c.lineTo(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr); }
        c.fill();
      }
    }
    if (seen(0, 0, 340)) stamp(c, this.art.get('blanket', 620, 620, blanket), 0, 0);
    for (let gx = Math.floor((x - 30) / CELL); gx <= (x + w + 30) / CELL; gx++) for (let gy = Math.floor((y - 30) / CELL); gy <= (y + h + 30) / CELL; gy++) {
      const px = (gx + rand(gx, gy, 1)) * CELL, py = (gy + rand(gx, gy, 2)) * CELL, d = Math.hypot(px, py);
      if (d > WORLD_R - 40 || d < 340) continue;
      const p = PATCHES.find(q => Math.hypot(px - q.x, py - q.y) < q.r - 30), v = rand(gx, gy, 3);
      const kind: Decor = p ? p.decor[Math.floor(v * p.decor.length)] : v < 0.32 ? 'daisy' : v < 0.72 ? 'clover' : v < 0.82 ? 'stone' : v < 0.9 ? 'mushroom' : 'bud';
      stamp(c, this.art.get(kind, 44, 44, DECOR[kind]), px, py, 0.8 + rand(gx, gy, 4) * 0.5, rand(gx, gy, 5) * TAU);
    }
  }

  private edge(c: Ctx, seen: (x: number, y: number, pad?: number) => boolean) {
    const d = Math.hypot(this.cam.x, this.cam.y), reach = 1400;
    if (d + reach < WORLD_R) return;
    const mid = Math.atan2(this.cam.y, this.cam.x), n = 250, span = d < 300 ? n : Math.ceil((n * Math.min(1, 2.4 * (reach / WORLD_R))) / 2);
    c.strokeStyle = '#1f7a45'; c.lineWidth = 900; circle(c, 0, 0, WORLD_R + 490); c.stroke();
    for (const [ring, off] of [[96, 1], [44, 0]] as const) for (let k = -span; k <= span; k++) {
      const i = ((Math.round((mid / TAU) * n) + k) % n + n) % n, an = ((i + off * 0.5) / n) * TAU, x = Math.cos(an) * (WORLD_R + ring), y = Math.sin(an) * (WORLD_R + ring);
      if (seen(x, y, 70)) stamp(c, this.art.get(`h${i % 3}`, 124, 124, q => hedge(q, i % 3)), x, y, 1.05, an);
    }
  }

  private snake(c: Ctx, w: SnakeWorld, s: Snake, a: number, seen: (x: number, y: number, pad?: number) => boolean, blink: boolean, t: number) {
    const segs = s.segs, r = radiusOf(s.len), n = segs.length;
    let on = false;
    for (let i = 0; i < n && !on; i += 4) on = seen(segs[i].x, segs[i].y, r + 40);
    if (!on && !seen(segs[n - 1].x, segs[n - 1].y, r + 40)) return;
    const skin = s.isHuman ? MY_SKIN : BOT_SKIN[s.name] ?? MY_SKIN, X = new Float32Array(n), Y = new Float32Array(n);
    for (let i = 0; i < n; i++) { X[i] = segs[i].px + (segs[i].x - segs[i].px) * a; Y[i] = segs[i].py + (segs[i].y - segs[i].py) * a; }
    const ghost = isGhost(w, s) && s.alive, color = s.color;
    const line = (dx = 0, dy = 0, to = n) => { c.beginPath(); c.moveTo(X[0] + dx, Y[0] + dy); for (let i = 1; i < to; i++) c.lineTo(X[i] + dx, Y[i] + dy); };
    /** The body gets thin towards the tail. */
    const tail = Math.min(n - 1, 9), body = Math.max(2, n - tail);
    const stroke = (wide: number, fill: string) => {
      c.strokeStyle = fill; c.lineWidth = wide * 2; line(0, 0, body); c.stroke();
      for (let i = body - 1; i < n - 1; i++) { c.lineWidth = Math.max(1, wide * 2 * (1 - ((i - body + 2) / (tail + 1)) * 0.86)); c.beginPath(); c.moveTo(X[i], Y[i]); c.lineTo(X[i + 1], Y[i + 1]); c.stroke(); }
    };
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    if (ghost) c.globalAlpha = 0.62 + 0.22 * Math.sin(t * 12);
    c.strokeStyle = 'rgba(12,60,34,.26)'; c.lineWidth = r * 2; line(r * 0.35, r * 0.6, body + 2); c.stroke();
    if (s.boosting) { c.globalAlpha *= 0.5; stroke(r + 6 + Math.sin(t * 30) * 2, light(color, 0.55)); c.globalAlpha /= 0.5; }
    stroke(r + 1.8, dark(color, 0.5));
    for (const b of this.bulges) if (w.snakes[b.snake] === s) { const i = Math.floor(b.at); if (i < n - 6) { c.fillStyle = dark(color, 0.5); circle(c, X[i], Y[i], r * 1.13 + 1.8); c.fill(); } }
    stroke(r, color);
    for (const b of this.bulges) if (w.snakes[b.snake] === s) { const i = Math.floor(b.at); if (i < n - 6) { c.fillStyle = color; circle(c, X[i], Y[i], r * 1.13); c.fill(); } }
    const m = this.art.get(`m${s.name}${color}`, 22, 22, k => { k.scale(10, 10); mark(k, skin, color); });
    for (let i = 5; i < n - 5; i += 5) if (seen(X[i], Y[i], 30)) stamp(c, m, X[i], Y[i], r / 10, Math.atan2(Y[i - 1] - Y[i + 1], X[i - 1] - X[i + 1]));
    c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = r * 0.3; line(-r * 0.3, -r * 0.42, body); c.stroke();

    // Head, tongue, bubble, name
    const hx = X[0], hy = Y[0], hr = r * 1.42, mood = !s.alive ? 'dizzy' : this.bulges.some(b => w.snakes[b.snake] === s && b.at < 8) ? 'open' : 'happy';
    if (s.alive && skin.animal === 'snake' && Math.sin(t * 2.1) > 0.75) { c.strokeStyle = '#ff4d6d'; c.lineWidth = 2.4; const ca = Math.cos(s.angle), sa = Math.sin(s.angle), e = hr * 1.75; c.beginPath(); c.moveTo(hx + ca * hr, hy + sa * hr); c.lineTo(hx + ca * e, hy + sa * e); for (const k of [-0.5, 0.5]) { c.moveTo(hx + ca * e, hy + sa * e); c.lineTo(hx + Math.cos(s.angle + k) * (e + 7), hy + Math.sin(s.angle + k) * (e + 7)); } c.stroke(); }
    const way = Math.round((s.angle / TAU) * 12), wa = (way / 12) * TAU, shut = blink || mood === 'dizzy';
    stamp(c, this.art.get(`H${s.name}${color}${mood}${blink ? 1 : 0}${shut ? '' : way}`, 3.5 * 16, 3.5 * 16, k => { k.scale(16, 16); head(k, color, skin, mood, blink, shut ? [0, 0] : [Math.cos(wa), Math.sin(wa)]); }), hx, hy, hr / 16);
    if (!s.alive) for (let i = 0; i < 4; i++) { const an = t * 4 + (i / 4) * TAU; c.fillStyle = '#ffe066'; circle(c, hx + Math.cos(an) * hr * 1.6, hy - hr * 0.4 + Math.sin(an) * hr * 0.6, 4.5); c.fill(); }
    if (has(w, s, 'bubble')) { const left = (s.until.bubble - w.tick) / 30, br = hr * 1.75 + Math.sin(t * 4) * 2; c.fillStyle = 'rgba(170,232,255,.3)'; circle(c, hx, hy, br); c.fill(); c.strokeStyle = left < 3 && Math.sin(t * 16) > 0 ? 'rgba(255,255,255,.35)' : '#e3f8ff'; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(hx, hy, br - 7, 1.1 * Math.PI, 1.4 * Math.PI); c.stroke(); }
    if (has(w, s, 'magnet')) { c.strokeStyle = 'rgba(255,93,115,.55)'; c.lineWidth = 3; for (let i = 0; i < 2; i++) { const k = 1 - ((t * 1.3 + i / 2) % 1); c.globalAlpha = 1 - k; circle(c, hx, hy, 40 + k * 170); c.stroke(); } c.globalAlpha = 1; }
    c.restore();
    if (s.alive) {
      const tag = `${s.emoji} ${s.isHuman ? 'You' : s.name}`, k = clamp(1 / this.zoom, 0.66, 1.3), size = 15 * k;
      c.font = `700 ${size}px Nunito, "Apple Color Emoji", "Noto Color Emoji", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const tw = c.measureText(tag).width + 16 * k, ty = hy - hr * 1.2 - 16 * k;
      c.fillStyle = s.isHuman ? 'rgba(255,255,255,.95)' : 'rgba(24,40,40,.55)'; box(c, hx - tw / 2, ty - 11 * k, tw, 22 * k, 11 * k); c.fill();
      c.fillStyle = s.isHuman ? '#2b1650' : '#fff'; c.fillText(tag, hx, ty + 1);
    }
  }

  private pointer(c: Ctx, v: View, an: number, t: number) {
    const rx = v.w / 2 - 54, ry = v.h / 2 - 64, k = Math.min(rx / Math.max(0.001, Math.abs(Math.cos(an))), ry / Math.max(0.001, Math.abs(Math.sin(an))));
    const x = v.w / 2 + Math.cos(an) * k, y = v.h / 2 + Math.sin(an) * k, p = 1 + (REDUCED() ? 0 : 0.06 * Math.sin(t * 6));
    c.save(); c.translate(x, y); c.scale(p, p);
    c.save(); c.rotate(an); c.fillStyle = '#ffd43b'; poly(c, [[24, -13], [44, 0], [24, 13]]); c.fill(); c.restore();
    c.fillStyle = 'rgba(28,14,52,.86)'; circle(c, 0, 0, 25); c.fill(); c.strokeStyle = '#ffd43b'; c.lineWidth = 3; c.stroke();
    c.scale(13, 13); golden(c); c.restore();
  }

  private map(c: Ctx, v: View, w: SnakeWorld) {
    const r = Math.min(56, Math.min(v.w, v.h) * 0.11), x = 14 + r, y = v.h - 14 - r;
    c.fillStyle = 'rgba(28,14,52,.72)'; circle(c, x, y, r + 4); c.fill(); c.fillStyle = '#58b765'; circle(c, x, y, r); c.fill();
    for (const p of PATCHES) { c.fillStyle = p.fill; oval(c, x + (p.x / WORLD_R) * r, y + (p.y / WORLD_R) * r, (p.r / WORLD_R) * r, (p.r / WORLD_R) * r); c.fill(); }
    if (w.golden) { c.fillStyle = '#ffd43b'; circle(c, x + (w.golden.x / WORLD_R) * r, y + (w.golden.y / WORLD_R) * r, 4.5); c.fill(); }
    for (const s of [...w.snakes.slice(1), w.snakes[0]]) { if (!s.alive) continue; const h = s.segs[0]; c.fillStyle = s.color; circle(c, x + (h.x / WORLD_R) * r, y + (h.y / WORLD_R) * r, s.isHuman ? 5 : 3.4); c.fill(); if (s.isHuman) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); } }
  }
}
