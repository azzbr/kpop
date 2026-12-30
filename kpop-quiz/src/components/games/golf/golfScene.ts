// Draws Pocket Golf: the hole once into its own canvas, the ball, the moving blocks and the effects on top.
// Holes are 9 wide and 13 tall; on a wide screen they lie on their side.
import { Bits, REDUCED, Shake, Sprites, TAU, Words, alpha, ball as shine, box, canvas, circle, clamp, dark, down, easeOut, light, oval, shadow, stamp, star } from '../art/kit';
import type { Ctx } from '../art/kit';
import { BALL_R, CUP_R, holeOf, isWall, moverAt } from '../pocketGolfLogic';
import type { GolfEvent, Hole, Round } from '../pocketGolfLogic';

export type CourseId = 'garden' | 'beach' | 'moon';
interface Theme { out: [string, string]; rail: string; green: [string, string]; sand: string; water: [string, string]; slope: string; bump: string }
const THEMES: Record<CourseId, Theme> = {
  garden: { out: ['#5fc06a', '#4fae5e'], rail: '#c98549', green: ['#b7ee86', '#a6e276'], sand: '#f7dc97', water: ['#6ecbf5', '#3fa7e0'], slope: '#7fcf5b', bump: '#ff5d6c' },
  beach: { out: ['#ffe2a3', '#f7d083'], rail: '#e8795a', green: ['#8fe3cf', '#7fd8c2'], sand: '#ffefc4', water: ['#58bdf0', '#2c93d6'], slope: '#55c3ab', bump: '#ff9f43' },
  moon: { out: ['#322a6b', '#2a2159'], rail: '#8d7bea', green: ['#c9c2f4', '#bcb3ee'], sand: '#e9e4ff', water: ['#4338a8', '#2d2380'], slope: '#9c8ce8', bump: '#ff7ac0' },
};
const rand = (a: number, b: number, n = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + n * 74.7) * 43758.5453; return s - Math.floor(s); };

export interface Aim { angle: number; power: number; line: { x: number; y: number }[] }

export class GolfScene {
  cs = 60; turned = false;
  private ox = 0; private oy = 0; private key = ''; private back: HTMLCanvasElement | null = null;
  private art = new Sprites(60); private bits = new Bits(); private words = new Words(); private shake = new Shake();
  private trail: { x: number; y: number; t: number }[] = []; private last = 0; private clock = 0; private came = 0; private sunk = 0; private squash = 0;

  reset() { this.bits.list = []; this.words.list = []; this.trail = []; this.came = 0; this.sunk = 0; }
  arrive() { this.came = 0; this.sunk = 0; this.trail = []; }
  at(x: number, y: number): [number, number] { return this.turned ? [this.ox + y * this.cs, this.oy + x * this.cs] : [this.ox + x * this.cs, this.oy + y * this.cs]; }
  /** A direction on the glass → the same direction in the hole. */
  toHole(dx: number, dy: number) { return this.turned ? Math.atan2(dx, dy) : Math.atan2(dy, dx); }

  hear(r: Round, events: GolfEvent[]) {
    const cs = this.cs;
    for (const e of events) {
      if (e.type === 'wall') { const [x, y] = this.at(e.x, e.y); this.squash = clamp(e.speed / 9); if (e.speed > 3) this.bits.burst(x, y, ['#fff', '#ffe9b0'], 5, { speed: cs * 3, size: cs * 0.06, life: 0.3 }); }
      else if (e.type === 'bump') { const [x, y] = this.at(e.x, e.y); this.bits.ring(x, y, '#fff', cs * 0.8, 0.35); this.bits.burst(x, y, ['#ffe066', '#fff'], 10, { speed: cs * 5, size: cs * 0.08, life: 0.45, kind: 'star' }); this.shake.hit(4); this.bumped.set(`${e.x},${e.y}`, 1); }
      else if (e.type === 'splash') { const [x, y] = this.at(e.x, e.y); this.bits.burst(x, y, ['#fff', '#c5ecff', '#7fd0ff'], 26, { speed: cs * 4.4, size: cs * 0.1, life: 0.8, g: cs * 12, up: cs * 3 }); this.bits.ring(x, y, '#fff', cs, 0.6); this.words.add(x, y - cs * 0.6, 'Splash! Try again', '#fff', Math.max(24, cs * 0.42), 1.4); }
      else if (e.type === 'tunnel') { const [x, y] = this.at(e.x, e.y); this.bits.burst(x, y, ['#b197fc', '#fff'], 14, { speed: cs * 3, size: cs * 0.08 }); }
      else if (e.type === 'sunk') {
        this.sunk = 0.001; const h = holeOf(r), [x, y] = this.at(h.cup.x, h.cup.y), big = e.hits <= h.def.par;
        this.bits.burst(x, y, ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#f783ac', '#fff'], big ? 60 : 26, { speed: cs * 7, size: cs * 0.12, life: 1.3, g: cs * 9, up: cs * 4, kind: 'star' });
        const mx = Math.max(this.mid[0] - this.mid[2] * 0.2, Math.min(this.mid[0] + this.mid[2] * 0.2, x)); this.words.add(mx, y + cs * 1.3, e.label, '#fff', Math.min(62, cs * 0.75), 2.2); this.words.add(mx, y + cs * 2.15, `+${e.points}`, '#ffe066', Math.min(54, cs * 0.65), 2.2);
      } else if (e.type === 'moveOn') this.words.add(this.mid[0], this.mid[1], "Tricky one! Let's go on", '#fff', Math.min(44, cs * 0.5), 2);
    }
  }
  private bumped = new Map<string, number>();
  private mid: [number, number, number] = [0, 0, 0];

  draw(c: Ctx, v: { w: number; h: number; dpr: number; top: number; bottom: number }, r: Round, theme: CourseId, o: { aim: Aim | null; color: string; running: boolean; alpha: number; hint: boolean }) {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.clock += dt;
    const hole = holeOf(r), key = [theme, hole.def.id, v.w, v.h, v.dpr, v.top, v.bottom].join(), t = this.clock, still = REDUCED(), th = THEMES[theme];
    if (key !== this.key || !this.back) {
      this.key = key; this.turned = v.w > v.h * 1.1; const cols = this.turned ? hole.h : hole.w, rows = this.turned ? hole.w : hole.h, room = v.h - v.top - v.bottom;
      this.cs = Math.min((v.w - 8) / (cols - 0.9), room / (rows - 0.9)); this.ox = (v.w - this.cs * cols) / 2; this.oy = v.top + (room - this.cs * rows) / 2; this.mid = [v.w / 2, v.top + room / 2, v.w]; this.art.size(this.cs * v.dpr);
      const k = this.back = canvas(v.w * v.dpr, v.h * v.dpr), b = k.getContext('2d')!; b.scale(v.dpr, v.dpr); this.paint(b, v.w, v.h, hole, theme);
    }
    const cs = this.cs;
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); c.drawImage(this.back, 0, 0, v.w, v.h); const [jx, jy] = this.shake.at; c.translate(jx, jy);
    if (o.running) this.came = Math.min(1, this.came + dt * 2.2);
    this.bits.step(dt); this.words.step(dt); this.shake.step(dt); this.squash = Math.max(0, this.squash - dt * 6);

    // Slopes and water move a little.
    if (!still) this.alive(c, hole, th, t);
    const [cx, cy] = this.at(hole.cup.x, hole.cup.y);
    if (hole.tunnel) for (const [p, col] of [[hole.tunnel.from, '#7048e8'], [hole.tunnel.to, '#f783ac']] as const) { const [x, y] = this.at(p.x, p.y); c.save(); c.translate(x, y); c.rotate(still ? 0 : t * (p === hole.tunnel.from ? 2 : -2)); c.fillStyle = dark(col, 0.5); circle(c, 0, 0, cs * 0.44); c.fill(); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.fillStyle = alpha(col, 0.9); c.beginPath(); c.arc(cs * 0.12, 0, cs * 0.28, 0, Math.PI); c.fill(); } c.fillStyle = dark(col, 0.7); circle(c, 0, 0, cs * 0.14); c.fill(); c.restore(); }

    const b = r.ball, [bx, by] = this.at(b.x, b.y), hidden = r.inTunnel > 0;
    if (r.phase === 'roll' && !hidden && Math.hypot(b.vx, b.vy) > 2) this.trail.push({ x: bx, y: by, t: 0 });
    for (const q of this.trail) { q.t += dt; const k = 1 - q.t / 0.35; if (k > 0) { c.fillStyle = `rgba(255,255,255,${0.35 * k})`; circle(c, q.x, q.y, cs * BALL_R * k); c.fill(); } }
    this.trail = this.trail.filter(q => q.t < 0.35);

    if (o.aim) {
      const a = o.aim, warm = a.power > 0.85 ? '#ff6b6b' : a.power > 0.5 ? '#ffd43b' : '#ffffff';
      a.line.forEach((p, i) => { const [x, y] = this.at(p.x, p.y), k = 1 - i / (a.line.length + 2); c.fillStyle = 'rgba(30,14,56,.35)'; circle(c, x + 1.5, y + 2.5, cs * 0.09 * (0.5 + k * 0.7)); c.fill(); c.fillStyle = warm; circle(c, x, y, cs * 0.09 * (0.5 + k * 0.7)); c.fill(); });
      // The band she pulls back, on the other side of the ball.
      const dx = this.turned ? Math.sin(a.angle) : Math.cos(a.angle), dy = this.turned ? Math.cos(a.angle) : Math.sin(a.angle), len = cs * (0.35 + a.power * 1.5);
      c.strokeStyle = 'rgba(30,14,56,.35)'; c.lineWidth = cs * 0.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - dx * len, by - dy * len); c.stroke();
      c.strokeStyle = warm; c.lineWidth = cs * 0.13; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - dx * len, by - dy * len); c.stroke(); c.fillStyle = warm; circle(c, bx - dx * len, by - dy * len, cs * 0.16); c.fill();
    } else if (r.phase === 'aim' && o.running) {
      const k = still ? 0.5 : (t * 0.9) % 1; c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.lineWidth = 4; circle(c, bx, by, cs * (0.26 + k * 0.4)); c.stroke();
      if (o.hint) { // a finger that shows how
        const g = still ? 0.8 : easeOut(Math.min(1, ((t * 0.55) % 1) * 1.6)), hx = bx, hy = by + (this.turned ? 0 : cs * (0.6 + g * 1.7)), hx2 = this.turned ? bx - cs * (0.6 + g * 1.7) : hx; c.globalAlpha = 0.9; c.fillStyle = '#fff'; c.strokeStyle = '#2b1650'; c.lineWidth = 3; circle(c, hx2, hy, cs * 0.24); c.fill(); c.stroke(); c.globalAlpha = 1;
      }
    }

    // The ball (drops in at the start, sinks at the end)
    if (!hidden) {
      const inCup = r.phase === 'done' && this.sunk > 0; if (inCup) this.sunk = Math.min(1, this.sunk + dt * 4);
      const drop = this.came < 1 && !still ? (1 - easeOut(this.came)) : 0, size = cs * BALL_R * 1.28 * (inCup ? 1 - this.sunk * 0.75 : 1 + drop * 0.6);
      if (!(inCup && this.sunk >= 1)) {
        c.fillStyle = `rgba(20,40,20,${inCup ? 0 : 0.3})`; oval(c, bx + cs * 0.05, by + cs * 0.1 + drop * cs * 0.8, size * 0.95, size * 0.8); c.fill();
        const y = by - drop * cs * 2.2; c.save(); c.translate(bx, y); if (this.squash > 0.05) { const an = this.turned ? Math.atan2(b.vx, b.vy) : Math.atan2(b.vy, b.vx); c.rotate(an); c.scale(1 - this.squash * 0.28, 1 + this.squash * 0.2); }
        c.fillStyle = shine(c, 0, 0, size, '#f7f8ff', 0.6); circle(c, 0, 0, size); c.fill(); c.strokeStyle = 'rgba(43,22,80,.55)'; c.lineWidth = 2; c.stroke();
        const roll = r.rolled * 0.12; c.save(); circle(c, 0, 0, size); c.clip(); c.fillStyle = o.color; star(c, Math.sin(roll) * size * 0.5, Math.cos(roll * 0.8) * size * 0.3, size * 0.55, size * 0.27, 5, roll); c.fill(); c.restore(); c.restore();
      }
    }
    for (const m of hole.movers) this.mover(c, m.kind, moverAt(m, (r.tick + (r.phase === 'roll' && o.running ? o.alpha : 0)) / 60), theme, t);
    for (const p of hole.bumpers) { const k = `${p.x},${p.y}`, hit = this.bumped.get(k) ?? 0; if (hit) this.bumped.set(k, Math.max(0, hit - dt * 4)); const [x, y] = this.at(p.x, p.y); this.bumper(c, x, y, cs * (0.42 + hit * 0.12), theme, hit); }
    this.flag(c, cx, cy, clamp(Math.hypot(bx - cx, by - cy) / cs, 0.35, 1), t);
    this.bits.draw(c); this.words.draw(c);
  }

  private flag(c: Ctx, x: number, y: number, a: number, t: number) {
    const cs = this.cs, h = cs * 1.25, w = REDUCED() ? 0 : Math.sin(t * 4) * cs * 0.05;
    c.globalAlpha = a; c.strokeStyle = '#2b1650'; c.lineWidth = cs * 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = cs * 0.05; c.stroke();
    c.fillStyle = '#ff4d6d'; c.strokeStyle = '#8c1233'; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + cs * 0.35, y - h + w - cs * 0.02, x + cs * 0.66, y - h + cs * 0.22 + w); c.quadraticCurveTo(x + cs * 0.3, y - h + cs * 0.4 - w, x, y - h + cs * 0.44); c.closePath(); c.fill(); c.stroke(); c.globalAlpha = 1;
  }
  private bumper(c: Ctx, x: number, y: number, r: number, theme: CourseId, hit: number) {
    shadow(c, x + r * 0.1, y + r * 0.35, r * 1.05, r * 0.85, 0.28);
    if (theme === 'garden') { c.fillStyle = '#fff3e0'; circle(c, x, y + r * 0.15, r * 0.8); c.fill(); c.fillStyle = shine(c, x, y - r * 0.05, r, '#ff5d6c'); circle(c, x, y - r * 0.05, r); c.fill(); c.strokeStyle = '#a3203a'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#fff'; for (const [a, b, s] of [[-0.4, -0.4, 0.2], [0.35, -0.3, 0.16], [0.05, 0.35, 0.22], [-0.5, 0.25, 0.12]]) { circle(c, x + a * r, y + b * r, s * r); c.fill(); } }
    else if (theme === 'beach') { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#ff9f43'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, (i / 6) * TAU, ((i + 1) / 6) * TAU); c.fill(); } c.strokeStyle = '#b3541e'; c.lineWidth = 2.5; circle(c, x, y, r); c.stroke(); c.fillStyle = '#fff'; circle(c, x, y, r * 0.2); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; oval(c, x - r * 0.35, y - r * 0.45, r * 0.3, r * 0.16, -0.6); c.fill(); }
    else { c.fillStyle = `rgba(255,122,192,${0.35 + hit * 0.5})`; circle(c, x, y, r * 1.35); c.fill(); c.fillStyle = shine(c, x, y, r, '#ff7ac0', 0.8); circle(c, x, y, r); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#fff'; star(c, x, y, r * 0.5, r * 0.24); c.fill(); }
  }
  private mover(c: Ctx, kind: 'mill' | 'slide' | 'lift', s: { ax: number; ay: number; bx: number; by: number; r: number }, theme: CourseId, t: number) {
    const cs = this.cs, [ax, ay] = this.at(s.ax, s.ay), [bx, by] = this.at(s.bx, s.by), mx = (ax + bx) / 2, my = (ay + by) / 2; c.lineCap = 'round';
    if (kind === 'mill') {
      c.strokeStyle = 'rgba(20,20,50,.25)'; c.lineWidth = s.r * 2 * cs; c.beginPath(); c.moveTo(ax + 4, ay + 9); c.lineTo(bx + 4, by + 9); c.stroke();
      const cols = theme === 'moon' ? ['#ffe066', '#ff7ac0'] : ['#ff6b6b', '#fff']; c.strokeStyle = '#2b1650'; c.lineWidth = s.r * 2 * cs + 4; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.strokeStyle = cols[0]; c.lineWidth = s.r * 2 * cs; c.stroke(); c.strokeStyle = cols[1]; c.lineCap = 'butt'; c.setLineDash([cs * 0.22, cs * 0.22]); c.stroke(); c.setLineDash([]);
      c.fillStyle = shine(c, mx, my, cs * 0.3, '#ffd43b'); circle(c, mx, my, cs * 0.28); c.fill(); c.strokeStyle = '#2b1650'; c.lineWidth = 2.5; c.stroke();
      return;
    }
    // A crab on the beach, a little snail-shell cart elsewhere: something friendly that walks to and fro.
    const r = cs * 0.42, walk = Math.sin(t * 14) * r * 0.12; shadow(c, mx, my + r * 0.55, r * 1.2, r * 0.4, 0.28); c.strokeStyle = '#7a1f2b'; c.lineWidth = r * 0.14;
    const body = theme === 'moon' ? '#7ce0c3' : '#ff6f61', ink = theme === 'moon' ? '#1c5a4b' : '#8c2432'; c.strokeStyle = ink;
    for (const q of [-1, 1]) { for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(mx + q * r * 0.6, my + (i - 0.6) * r * 0.3); c.lineTo(mx + q * r * 1.15, my + (i - 0.2) * r * 0.36 + (i % 2 ? walk : -walk)); c.stroke(); } c.fillStyle = body; c.beginPath(); c.arc(mx + q * r * 1.08, my - r * 0.62, r * 0.34, q > 0 ? -0.6 : Math.PI + 1.2, q > 0 ? 4.4 : Math.PI * 2 + 3.7 - 1.8); c.lineTo(mx + q * r * 1.08, my - r * 0.62); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = shine(c, mx, my, r, body); oval(c, mx, my, r * 0.95, r * 0.72); c.fill(); c.stroke();
    for (const q of [-1, 1]) { c.fillStyle = '#fff'; circle(c, mx + q * r * 0.3, my - r * 0.3, r * 0.24); c.fill(); c.lineWidth = r * 0.08; c.stroke(); c.fillStyle = '#2b1650'; circle(c, mx + q * r * 0.3 + walk * 0.4, my - r * 0.27, r * 0.11); c.fill(); }
    c.lineWidth = r * 0.1; c.beginPath(); c.arc(mx, my + r * 0.1, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  }
  private alive(c: Ctx, hole: Hole, th: Theme, t: number) {
    const cs = this.cs;
    for (let y = 0; y < hole.h; y++) for (let x = 0; x < hole.w; x++) {
      const q = hole.cells[y][x];
      if (q === '~') { const [a, b] = this.at(x + 0.5, y + 0.5), k = Math.sin(t * 1.6 + x * 1.7 + y * 2.3); c.strokeStyle = `rgba(255,255,255,${0.28 + k * 0.18})`; c.lineWidth = cs * 0.045; c.lineCap = 'round'; c.beginPath(); c.arc(a + k * cs * 0.1, b, cs * 0.16, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
      else if ('^v<>'.includes(q)) {
        const [dx, dy] = q === '^' ? [0, -1] : q === 'v' ? [0, 1] : q === '<' ? [-1, 0] : [1, 0], u = (t * 0.9) % 1, [a, b] = this.at(x + 0.5 + dx * (u - 0.5), y + 0.5 + dy * (u - 0.5)), [ex, ey] = this.turned ? [dy, dx] : [dx, dy];
        c.globalAlpha = Math.sin(u * Math.PI) * 0.75; c.strokeStyle = light(th.slope, 0.6); c.lineWidth = cs * 0.09; c.lineCap = 'round'; c.lineJoin = 'round'; const s = cs * 0.17; c.beginPath(); c.moveTo(a - ex * s - ey * s, b - ey * s - ex * s); c.lineTo(a, b); c.lineTo(a - ex * s + ey * s, b - ey * s + ex * s); c.stroke(); c.globalAlpha = 1;
      }
    }
  }

  /** Outline of one kind of ground, square by square with the slanted corners cut off. */
  private area(c: Ctx, hole: Hole, is: (q: string) => boolean, grow = 0) {
    c.beginPath(); const g = grow;
    for (let y = 0; y < hole.h; y++) for (let x = 0; x < hole.w; x++) {
      const q = hole.cells[y][x]; if (!is(q)) continue;
      const pts: [number, number][] = q === 'q' ? [[x + 1 + g, y - g], [x + 1 + g, y + 1 + g], [x - g, y + 1 + g]] : q === 'e' ? [[x - g, y - g], [x + 1 + g, y + 1 + g], [x - g, y + 1 + g]] : q === 'z' ? [[x - g, y - g], [x + 1 + g, y - g], [x + 1 + g, y + 1 + g]] : q === 'c' ? [[x - g, y - g], [x + 1 + g, y - g], [x - g, y + 1 + g]] : [[x - g, y - g], [x + 1 + g, y - g], [x + 1 + g, y + 1 + g], [x - g, y + 1 + g]];
      pts.forEach((p, i) => { const [a, b] = this.at(p[0], p[1]); if (i) c.lineTo(a, b); else c.moveTo(a, b); }); c.closePath();
    }
  }
  private paint(c: Ctx, w: number, h: number, hole: Hole, theme: CourseId) {
    const th = THEMES[theme], cs = this.cs, open = (q: string) => !isWall(q);
    c.fillStyle = down(c, 0, h, th.out[0], th.out[1]); c.fillRect(0, 0, w, h);
    // What lies round the hole
    const step = cs * 0.72;
    for (let gy = 0; gy * step < h + step; gy++) for (let gx = 0; gx * step < w + step; gx++) {
      const x = (gx + rand(gx, gy) * 0.9) * step, y = (gy + rand(gx, gy, 1) * 0.9) * step, v = rand(gx, gy, 2);
      const u = this.turned ? (y - this.oy) / cs : (x - this.ox) / cs, k = this.turned ? (x - this.ox) / cs : (y - this.oy) / cs; let near = false; for (const [a, b] of [[0, 0], [0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]]) if (open(hole.cells[Math.floor(k + b)]?.[Math.floor(u + a)] ?? '#')) near = true;
      if (near || v > 0.62) continue;
      this.decor(c, theme, x, y, v, Math.floor(rand(gx, gy, 3) * 7));
    }
    // The rail: a thick wooden edge with a shadow, then the ground inside it.
    c.save(); c.translate(cs * 0.05, cs * 0.17); this.area(c, hole, open, 0); c.lineJoin = 'round'; c.strokeStyle = 'rgba(20,20,50,.28)'; c.lineWidth = cs * 0.56; c.stroke(); c.restore();
    this.area(c, hole, open, 0); c.lineJoin = 'round'; c.strokeStyle = dark(th.rail, 0.35); c.lineWidth = cs * 0.5; c.stroke();
    c.save(); c.translate(0, -cs * 0.07); this.area(c, hole, open, 0); c.strokeStyle = th.rail; c.lineWidth = cs * 0.42; c.stroke(); c.strokeStyle = light(th.rail, 0.35); c.lineWidth = cs * 0.1; c.setLineDash([cs * 0.9, cs * 0.14]); c.stroke(); c.setLineDash([]); c.restore();
    this.area(c, hole, open, 0.004); c.fillStyle = th.green[0]; c.fill();
    c.save(); this.area(c, hole, open, 0.004); c.clip();
    for (let y = 0; y < hole.h; y++) for (let x = 0; x < hole.w; x++) if ((x + y) % 2) { const [a, b] = this.at(x, y); c.fillStyle = th.green[1]; c.fillRect(a, b, cs + 0.5, cs + 0.5); }
    const patch = (is: (q: string) => boolean, edge: string, fill: string | CanvasGradient) => { this.area(c, hole, is, -0.06); c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = cs * 0.34; c.stroke(); c.strokeStyle = fill; c.lineWidth = cs * 0.18; c.stroke(); c.fillStyle = fill; c.fill(); this.area(c, hole, is, 0.02); c.fill(); };
    if (hole.cells.some(q => q.includes('s'))) { patch(q => q === 's', dark(th.sand, 0.14), th.sand); for (let y = 0; y < hole.h; y++) for (let x = 0; x < hole.w; x++) if (hole.cells[y][x] === 's') for (let i = 0; i < 7; i++) { const [a, b] = this.at(x + rand(x, y, i), y + rand(x, y, i + 9)); c.fillStyle = dark(th.sand, 0.16); circle(c, a, b, cs * 0.022); c.fill(); } }
    if (hole.cells.some(q => q.includes('~'))) patch(q => q === '~', theme === 'moon' ? '#a79af0' : '#fff', th.water[0]);
    for (const dir of '^v<>') if (hole.cells.some(q => q.includes(dir))) { this.area(c, hole, q => q === dir, 0.004); c.fillStyle = th.slope; c.fill(); }
    // A soft shadow from the rail.
    c.save(); c.translate(0, cs * 0.05); this.area(c, hole, q => isWall(q), 0); c.shadowColor = 'rgba(20,20,60,.5)'; c.shadowBlur = cs * 0.2; c.shadowOffsetY = cs * 0.08; c.fillStyle = 'rgba(20,20,60,.4)'; c.fill(); c.restore();
    c.restore();
    const [tx, ty] = this.at(hole.tee.x, hole.tee.y); c.fillStyle = 'rgba(255,255,255,.4)'; box(c, tx - cs * 0.46, ty - cs * 0.46, cs * 0.92, cs * 0.92, cs * 0.2); c.fill();
    const [cx, cy] = this.at(hole.cup.x, hole.cup.y); c.fillStyle = 'rgba(255,255,255,.5)'; circle(c, cx, cy, cs * (CUP_R + 0.14)); c.fill(); c.fillStyle = '#1c1233'; circle(c, cx, cy, cs * (CUP_R + 0.02)); c.fill(); c.fillStyle = 'rgba(255,255,255,.14)'; oval(c, cx, cy + cs * 0.12, cs * 0.24, cs * 0.14); c.fill();
  }
  private decor(c: Ctx, theme: CourseId, x: number, y: number, v: number, n: number) {
    const cs = this.cs, draw = (key: string, fn: (q: Ctx) => void, s = 1) => stamp(c, this.art.get(key, 1.2, 1.2, fn), x, y, cs * s);
    if (theme === 'garden') {
      if (v < 0.16) draw(`bush${n % 3}`, q => { shadow(q, 0, 0.3, 0.42, 0.14); const g = ['#2f9e5b', '#3aae66', '#278f52'][n % 3]; for (const [a, b, r] of [[-0.2, 0.05, 0.24], [0.2, 0.05, 0.24], [0, -0.12, 0.3]]) { q.fillStyle = shine(q, a, b, r, g, 0); circle(q, a, b, r); q.fill(); } });
      else draw(`fl${n}`, q => { const col = ['#fff', '#ff8fa8', '#ffd43b', '#b197fc', '#ff922b', '#fff', '#74c0fc'][n]; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; q.fillStyle = col; circle(q, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.08); q.fill(); } q.fillStyle = col === '#ffd43b' ? '#fff' : '#ffc93c'; circle(q, 0, 0, 0.06); q.fill(); });
    } else if (theme === 'beach') {
      if (v < 0.07) draw('palm', q => { shadow(q, 0.1, 0.34, 0.42, 0.14); q.strokeStyle = '#a8683a'; q.lineWidth = 0.1; q.lineCap = 'round'; q.beginPath(); q.moveTo(0.05, 0.34); q.quadraticCurveTo(0.12, 0.05, 0, -0.16); q.stroke(); for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.02 + i * 0.19); q.fillStyle = i % 2 ? '#37b26c' : '#2b9c5b'; q.save(); q.translate(0, -0.16); q.rotate(a); q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(0.26, -0.18, 0.52, 0.06); q.quadraticCurveTo(0.24, 0.02, 0, 0); q.fill(); q.restore(); } });
      else if (v < 0.24) draw(`shell${n % 3}`, q => { const col = ['#ff9f7a', '#ffc2d4', '#fff'][n % 3]; q.fillStyle = col; q.beginPath(); q.moveTo(0, 0.14); q.arc(0, 0, 0.17, 0.75 * Math.PI, 0.25 * Math.PI); q.closePath(); q.fill(); q.strokeStyle = 'rgba(160,80,50,.5)'; q.lineWidth = 0.025; for (const a of [-2.4, -1.57, -0.75]) { q.beginPath(); q.moveTo(0, 0.12); q.lineTo(Math.cos(a) * 0.15, Math.sin(a) * 0.15); q.stroke(); } });
      else if (v < 0.36) draw('starfish', q => { q.fillStyle = '#ff8787'; q.strokeStyle = '#ff8787'; q.lineJoin = 'round'; q.lineWidth = 0.07; star(q, 0, 0, 0.17, 0.08); q.fill(); q.stroke(); q.fillStyle = '#ffd8d8'; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 1.57; circle(q, Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.02); q.fill(); } });
      else { c.fillStyle = 'rgba(190,130,60,.35)'; circle(c, x, y, cs * 0.03); c.fill(); }
    } else if (v < 0.13) draw(`crater${n % 2}`, q => { q.fillStyle = 'rgba(0,0,0,.25)'; oval(q, 0, 0, 0.36, 0.28); q.fill(); q.strokeStyle = 'rgba(190,175,255,.4)'; q.lineWidth = 0.05; q.stroke(); });
    else if (v < 0.17) draw('planet', q => { q.fillStyle = shine(q, 0, 0, 0.2, '#ffa94d'); circle(q, 0, 0, 0.2); q.fill(); q.strokeStyle = '#ffe8cc'; q.lineWidth = 0.045; q.beginPath(); q.ellipse(0, 0, 0.36, 0.1, -0.35, 0, TAU); q.stroke(); });
    else { c.fillStyle = n % 3 ? 'rgba(255,255,255,.7)' : '#ffe066'; if (n % 4) circle(c, x, y, cs * 0.03); else star(c, x, y, cs * 0.1, cs * 0.04); c.fill(); }
  }
}
