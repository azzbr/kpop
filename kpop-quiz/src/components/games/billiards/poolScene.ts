// The table as a drawing, seen from straight above: for devices that can't draw it in 3D.
import { REDUCED, alpha, box, canvas, circle, dark, down, light, mix, poly, TAU } from '../art/kit';
import type { Ctx } from '../art/kit';
import { BAULK, HALF_L, HALF_W, POCKETS, SPOT, WALLS } from './poolPhysics';
import { CLOTHS, drawBall } from './poolShow';
import type { PoolPicture, PoolShow, View } from './poolShow';

const EDGE = 5.4; // cushion and wood
export class PoolScene implements PoolPicture {
  private c: Ctx; private el: HTMLCanvasElement; private kept: HTMLCanvasElement | null = null; private key = ''; private s = 1; private ox = 0; private oy = 0; private side = false;
  constructor(el: HTMLCanvasElement) { this.el = el; this.c = el.getContext('2d')!; }
  /** Upright on a tall screen, lying on a wide one (its near end on the right). */
  private lay(v: View) { const { room: r } = v, side = r.rw > r.rh, W = 2 * ((side ? HALF_L : HALF_W) + EDGE), H = 2 * ((side ? HALF_W : HALF_L) + EDGE); this.side = side; this.s = Math.min(r.rw / W, r.rh / H); this.ox = r.x + r.rw / 2; this.oy = r.y + r.rh / 2; }
  on(x: number, y: number): [number, number] { return this.side ? [this.ox + y * this.s, this.oy - x * this.s] : [this.ox + x * this.s, this.oy + y * this.s]; }
  at(px: number, py: number): [number, number] { const a = (px - this.ox) / this.s, b = (py - this.oy) / this.s; return this.side ? [-b, a] : [a, b]; }
  private table(v: View): HTMLCanvasElement {
    const { room } = v, key = [room.w, room.h, room.dpr, room.x, room.y, room.rw, room.rh, v.cloth].join(); if (this.kept && key === this.key) return this.kept; this.key = key;
    const k = canvas(room.w * room.dpr, room.h * room.dpr), c = k.getContext('2d')!, cloth = CLOTHS.find(q => q.id === v.cloth)!, s = this.s; c.scale(room.dpr, room.dpr);
    c.fillStyle = down(c, 0, room.h, '#150f2e', '#0b0819'); c.fillRect(0, 0, room.w, room.h); const g = c.createRadialGradient(this.ox, this.oy, 40, this.ox, this.oy, Math.max(room.w, room.h) * 0.62); g.addColorStop(0, alpha(cloth.glow, 0.34)); g.addColorStop(1, alpha(cloth.glow, 0)); c.fillStyle = g; c.fillRect(0, 0, room.w, room.h);
    c.save(); c.translate(this.ox, this.oy); if (this.side) c.rotate(-Math.PI / 2); c.scale(s, s);
    // wood
    c.shadowColor = alpha(cloth.glow, 0.9); c.shadowBlur = 26 * room.dpr; c.fillStyle = '#2a1520'; box(c, -HALF_W - EDGE, -HALF_L - EDGE, 2 * (HALF_W + EDGE), 2 * (HALF_L + EDGE), 3); c.fill(); c.shadowBlur = 0;
    const w = c.createLinearGradient(-HALF_W - EDGE, 0, HALF_W + EDGE, 0); ['#7a4326', '#4a2516', '#5a2f1c', '#4a2516', '#7a4326'].forEach((q, i) => w.addColorStop(i / 4, q)); c.fillStyle = w; box(c, -HALF_W - EDGE + 0.25, -HALF_L - EDGE + 0.25, 2 * (HALF_W + EDGE) - 0.5, 2 * (HALF_L + EDGE) - 0.5, 2.8); c.fill();
    c.save(); c.clip(); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(${i % 2 ? '255,200,150' : '20,5,5'},.06)`; c.lineWidth = 0.12; const x = -HALF_W - EDGE + ((i * 0.618) % 1) * 2 * (HALF_W + EDGE); c.beginPath(); c.moveTo(x, -40); c.bezierCurveTo(x + Math.sin(i) * 0.5, -10, x - Math.sin(i * 2) * 0.5, 12, x, 40); c.stroke(); } c.restore();
    c.fillStyle = '#e9e2d0'; for (const e of [-1, 1]) { for (let i = -3; i <= 3; i++) if (i) this.gem(c, e * (HALF_W + 3.9), i * 7.5); for (const i of [-1, 0, 1]) this.gem(c, i * 7.5, e * (HALF_L + 3.9)); }
    // cushions under the edge of the cloth
    c.fillStyle = light(cloth.color, 0.08); box(c, -HALF_W - 2.3, -HALF_L - 2.3, 2 * HALF_W + 4.6, 2 * HALF_L + 4.6, 0.8); c.fill();
    const bed = c.createRadialGradient(0, 0, 4, 0, 0, HALF_L * 1.15); bed.addColorStop(0, light(cloth.color, 0.17)); bed.addColorStop(0.6, cloth.color); bed.addColorStop(1, dark(cloth.color, 0.34)); c.fillStyle = bed; c.fillRect(-HALF_W, -HALF_L, 2 * HALF_W, 2 * HALF_L);
    for (const [x1, y1, x2, y2] of WALLS) { if (Math.abs(x1 - x2) > 0.01 && Math.abs(y1 - y2) > 0.01) continue; const nx = x1 === x2 ? -Math.sign(x1) : 0, ny = y1 === y2 ? -Math.sign(y1) : 0, q = c.createLinearGradient(x1, y1, x1 + nx * 1.5, y1 + ny * 1.5); q.addColorStop(0, 'rgba(4,2,20,.42)'); q.addColorStop(1, 'rgba(4,2,20,0)'); c.fillStyle = q; poly(c, [[x1, y1], [x2, y2], [x2 + nx * 1.5, y2 + ny * 1.5], [x1 + nx * 1.5, y1 + ny * 1.5]]); c.fill(); c.strokeStyle = alpha(light(cloth.color, 0.45), 0.7); c.lineWidth = 0.16; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 0.12; c.beginPath(); c.moveTo(-HALF_W, BAULK); c.lineTo(HALF_W, BAULK); c.stroke(); c.fillStyle = 'rgba(255,255,255,.4)'; for (const y of [SPOT, BAULK]) { circle(c, 0, y, 0.22); c.fill(); }
    for (const p of POCKETS) { const r = p.corner ? 2.5 : 2.2; c.fillStyle = '#0d0a12'; circle(c, p.x, p.y, r + 0.55); c.fill(); c.strokeStyle = '#8d8796'; c.lineWidth = 0.22; c.stroke(); const h = c.createRadialGradient(p.x, p.y - 0.4, 0.2, p.x, p.y, r); h.addColorStop(0, '#000'); h.addColorStop(0.7, '#050308'); h.addColorStop(1, '#231a2b'); c.fillStyle = h; circle(c, p.x, p.y, r); c.fill(); }
    c.restore(); this.kept = k; return k;
  }
  private gem(c: Ctx, x: number, y: number) { poly(c, [[x, y - 0.42], [x + 0.26, y], [x, y + 0.42], [x - 0.26, y]]); c.fill(); }
  draw(v: View, show: PoolShow) {
    const { room } = v, c = this.c; if (!room.w) return; const W = Math.round(room.w * room.dpr), H = Math.round(room.h * room.dpr); if (this.el.width !== W || this.el.height !== H) { this.el.width = W; this.el.height = H; } this.lay(v);
    const t = this.table(v); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t, 0, 0); const j = REDUCED() || v.calm ? 0 : show.shake * 3; c.setTransform(room.dpr, 0, 0, room.dpr, Math.sin(v.time * 90) * j * room.dpr, 0); const s = this.s, glow = CLOTHS.find(q => q.id === v.cloth)!.glow;
    const seat = v.balls.filter(b => !b.down).map(b => ({ b, p: this.on(...show.place(b, v.alpha)) }));
    if (v.hand === 'line') { const [x1, y1] = this.on(-HALF_W, BAULK), [x2, y2] = this.on(HALF_W, HALF_L); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); }
    for (const { p } of seat) { c.fillStyle = 'rgba(4,2,18,.42)'; c.beginPath(); c.ellipse(p[0] + s * 0.28, p[1] + s * 0.42, s * 1.04, s * 0.98, 0, 0, TAU); c.fill(); }
    if (v.aim && !v.aim.quiet) for (const { b, p } of seat) if (v.mine.includes(b.n)) { c.strokeStyle = alpha(glow, 0.35 + 0.2 * Math.sin(v.time * 3)); c.lineWidth = s * 0.16; circle(c, p[0], p[1], s * 1.32); c.stroke(); }
    if (v.aim && !v.aim.quiet) this.lines(v, show);
    for (const f of show.falls) { const q = POCKETS[f.pocket], t2 = Math.min(1, f.t * 1.6), [x, y] = this.on(f.x + (q.x - f.x) * t2, f.y + (q.y - f.y) * t2); c.globalAlpha = 1 - f.t; drawBall(c, f.n, x, y, s * (1 - f.t * 0.45), show.turn[f.n]); c.globalAlpha = 1; }
    for (const { b, p } of seat) { const q = show.turn[b.n]; drawBall(c, b.n, p[0], p[1], s * (b.n === 0 && v.held ? 1.18 : 1), this.side && q ? spun(q) : q); }
    if (v.hand) { const w = seat.find(q => q.b.n === 0); if (w) { c.strokeStyle = `rgba(255,255,255,${0.55 + 0.35 * Math.sin(v.time * 5)})`; c.lineWidth = s * 0.18; c.setLineDash([s * 0.7, s * 0.5]); circle(c, w.p[0], w.p[1], s * 1.75); c.stroke(); c.setLineDash([]); } }
    this.cue(v, show);
  }
  private lines(v: View, show: PoolShow) {
    const c = this.c, s = this.s, a = v.aim!, w = v.balls.find(b => b.n === 0)!, [wx, wy] = show.place(w, 1), g = a.sight, far = (x: number, y: number, r: number, l: number) => this.on(x + Math.cos(r) * l, y + Math.sin(r) * l), line = (p: [number, number], q: [number, number], color: string, k: number, dash = false) => { c.strokeStyle = color; c.lineWidth = s * k; c.lineCap = 'round'; if (dash) c.setLineDash([s * 0.9, s * 0.9]); c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); c.setLineDash([]); };
    line(far(wx, wy, a.angle, 1.3), this.on(g.x, g.y), 'rgba(255,255,255,.85)', 0.15, true); const [gx, gy] = this.on(g.x, g.y); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = s * 0.13; circle(c, gx, gy, s * 0.96); c.stroke(); c.fillStyle = 'rgba(255,255,255,.13)'; c.fill();
    if (g.n !== null) { const b = v.balls.find(q => q.n === g.n)!, ok = v.mine.includes(g.n); line(far(b.x, b.y, g.to, 1.1), far(b.x, b.y, g.to, 1.1 + 9 * g.full), ok ? '#fff27a' : '#ff6b7f', 0.2); if (g.keep > 0.08) line(far(g.x, g.y, g.on, 1.1), far(g.x, g.y, g.on, 1.1 + 6 * g.keep), 'rgba(255,255,255,.45)', 0.13); }
    else line(this.on(g.x, g.y), far(g.x, g.y, g.on, 7), 'rgba(255,255,255,.4)', 0.13);
  }
  private cue(v: View, show: PoolShow) {
    const c = this.c, s = this.s, w = v.balls.find(b => b.n === 0)!; let x: number, y: number, angle: number, back: number; if (v.aim) { [x, y] = show.place(w, 1); angle = v.aim.angle; back = 1.5 + v.aim.power * 7; } else if (show.struck > 0) { ({ x, y, angle } = show.strike); back = 1.2 - (1 - show.struck) * 1.5; c.globalAlpha = Math.min(1, show.struck * 2); } else return;
    const [px, py] = this.on(x, y), [qx, qy] = this.on(x - Math.cos(angle), y - Math.sin(angle)), dir = Math.atan2(qy - py, qx - px); c.save(); c.translate(px + 3, py + 6); c.rotate(dir); c.fillStyle = 'rgba(4,2,18,.3)'; poly(c, [[back * s, -s * 0.24], [(back + 40) * s, -s * 0.55], [(back + 40) * s, s * 0.55], [back * s, s * 0.24]]); c.fill(); c.restore();
    c.save(); c.translate(px, py); c.rotate(dir); const part = (from: number, to: number, a: number, b: number, col: string) => { c.fillStyle = down(c, -s * b, s * b, light(col, 0.4), col, dark(col, 0.5)); poly(c, [[(back + from) * s, -s * a], [(back + to) * s, -s * b], [(back + to) * s, s * b], [(back + from) * s, s * a]]); c.fill(); }; part(0, 0.5, 0.2, 0.21, '#3f7fd0'); part(0.5, 1.3, 0.21, 0.22, '#f4efe2'); part(1.3, 24, 0.22, 0.4, '#e2b878'); part(24, 25, 0.4, 0.41, CLOTHS.find(q => q.id === v.cloth)!.glow); part(25, 40, 0.41, 0.55, mix('#241a38', '#000000', 0.2)); c.restore(); c.globalAlpha = 1;
  }
  dispose() { this.kept = null; }
}
/** The table lies on its side: so do the balls on it (a quarter turn to the left). */
const spun = (q: [number, number, number, number]): [number, number, number, number] => { const h = Math.SQRT1_2, [x, y, z, w] = q; return [h * x + h * y, h * y - h * x, h * z - h * w, h * w + h * z]; };
