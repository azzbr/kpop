// The drawn Ludo board, for devices without 3D. What happens is in ludoShow.ts; this only draws it.
import type { Game } from '../ludoLogic';
import { HOME } from '../ludoLogic';
import { Bits, REDUCED, Shake, Sprites, Words, alpha, backOut, box, canvas, circle, clamp, light, oval, paintAt, shadow, stamp, star } from '../art/kit';
import type { Ctx } from '../art/kit';
import { LANDS, PATH, board, bubble, crown, dice, goodie, mul, pawn, placeOf, spin } from './ludoArt';
import { GOLD, LudoShow } from './ludoShow';
import type { Pawn, Spray } from './ludoShow';
import { tableLayout } from './ludoLayout';
import type { TableLayout } from './ludoLayout';

export class LudoScene extends LudoShow {
  private art = new Sprites(2);
  private ground: HTMLCanvasElement | null = null; private groundKey = '';
  private bits = new Bits(); private words = new Words(); private shake = new Shake();
  private lay: TableLayout = tableLayout(300, 400, false);
  private time = 0; private last = 0; private fired = 0;

  fit(w: number, h: number, turned: boolean) { return tableLayout(w, h, turned); }
  protected trayAt(corner: number): [number, number] { const [x, y] = this.lay.trays[corner] ?? [0, 0]; return [(x - this.lay.x) / this.lay.u, (y - this.lay.y) / this.lay.u]; }
  protected pixel(x: number, y: number, up: number): [number, number] { return [this.lay.x + x * this.lay.u, this.lay.y + (y - up) * this.lay.u]; }
  protected jolt(power: number) { this.shake.hit(power); }
  protected trail(w: Pawn) { this.bits.add({ x: (w.x + 0.5) * 100, y: (w.y + 0.6 - w.lift) * 100, vy: 40, life: 0.4, size: 26, color: '#fff', kind: 'puff' }); }
  protected say(x: number, y: number, text: string, color: string, size: number) { this.words.add(x * 100, y * 100, text, color, size * 100, 1.15); }
  /** The kit counts in pixels, so everything flies on a hundred times finer grid. */
  protected spray(x: number, y: number, o: Spray) { this.bits.burst(x * 100, y * 100, o.color, o.n, { speed: o.speed * 100, size: o.size * 100, life: o.life, kind: o.kind }); }

  private paintGround(g: Game) {
    const { u } = this.lay, dpr = Math.min(3, window.devicePixelRatio || 1), corners = g.players.map(p => p.corner), key = `${u.toFixed(2)}/${dpr}/${corners.join('')}/${g.players[0].at.length}`;
    if (this.ground && this.groundKey === key) return;
    this.groundKey = key; const size = Math.ceil(16.4 * u * dpr); this.ground = canvas(size, size);
    const c = this.ground.getContext('2d')!; c.scale(u * dpr, u * dpr); c.translate(0.6, 0.55); board(c, corners, g.players[0].at.length);
    this.art = new Sprites(u * dpr);
  }

  draw(c: Ctx, lay: TableLayout, dpr: number, now: number, rate: number) {
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0); this.last = now; this.time += dt; this.lay = lay;
    this.step(dt, rate);
    this.bits.step(dt); this.words.step(dt); this.shake.step(dt);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, lay.w, lay.h);
    const g = this.game; if (!g || !this.pawns.length) return;
    this.paintGround(g);
    const { u } = lay, T = this.time, calm = REDUCED(), [sx, sy] = this.shake.at;
    c.save(); c.translate(lay.x + sx * u, lay.y + sy * u); c.scale(u, u);
    c.drawImage(this.ground!, -0.6, -0.55, 16.4, 16.4);
    for (const p of g.players) { const [tx, ty] = this.trayAt(p.corner), r = lay.tray / 2 / u; c.fillStyle = 'rgba(10,4,40,.4)'; circle(c, tx, ty, r); c.fill(); c.strokeStyle = LANDS[p.corner].color; c.lineWidth = 0.12; circle(c, tx, ty, r - 0.06); c.stroke(); }
    this.glow(c, g, T);
    for (const o of this.things) { const [x, y] = PATH[o.at], k = backOut(clamp(o.born / 0.35)), up = calm ? 0 : Math.sin(T * 2.4 + o.at) * 0.05; stamp(c, this.art.get(`g/${o.kind}`, 1, 1, q => goodie(q, o.kind)), x + 0.5, y + 0.45 + up, 0.95 * k); }
    this.targets(c, T);
    const order = this.pawns.flatMap((l, p) => l.map((w, k) => ({ p, k, w, s: this.standing(p, k) }))).sort((a, b) => a.s[1] - b.s[1] + (a.w.free ? 0 : 0.02) - (b.w.free ? 0 : 0.02));
    for (const { p, k, w, s } of order) if (w.free) this.piece(c, g, p, k, w, s, T, calm);
    for (const { p, k, w, s } of order) if (!w.free) this.piece(c, g, p, k, w, s, T, calm);
    c.save(); c.scale(0.01, 0.01); this.bits.draw(c); c.restore();
    this.cube(c, T, calm);
    c.save(); c.scale(0.01, 0.01); this.words.draw(c, 90); c.restore();
    if (this.party) this.fireworks(c, g, dt);
    c.restore();
  }
  private glow(c: Ctx, g: Game, T: number) {
    const [x, y] = [[0, 0], [9, 0], [9, 9], [0, 9]][g.players[this.turn].corner], a = 0.55 + 0.35 * Math.sin(T * 4);
    c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 0.16; c.beginPath(); c.roundRect(x + 0.2, y + 0.18, 5.6, 5.52, 0.68); c.stroke();
  }
  private targets(c: Ctx, T: number) {
    const g = this.game!;
    for (const m of this.options) {
      const L = LANDS[g.players[this.turn].corner], [x, y] = placeOf(g.players[this.turn].corner, m.to, m.piece, this.pawns[this.turn].length), k = 1 + Math.sin(T * 6) * 0.07;
      c.fillStyle = alpha(L.color, 0.35); circle(c, x + 0.5, y + 0.48, 0.56 * k); c.fill(); c.strokeStyle = L.deep; c.lineWidth = 0.1; c.setLineDash([0.22, 0.16]); c.lineDashOffset = -T * 0.8; c.stroke(); c.setLineDash([]);
      if (m.bumps.length) { c.fillStyle = GOLD; c.strokeStyle = '#a33'; c.lineWidth = 0.05; star(c, x + 0.95, y + 0.05, 0.36, 0.2, 9, T); c.fill(); c.stroke(); c.fillStyle = '#7a1c1c'; box(c, x + 0.905, y - 0.13, 0.09, 0.22, 0.045); c.fill(); circle(c, x + 0.95, y + 0.17, 0.05); c.fill(); }
    }
  }
  private piece(c: Ctx, g: Game, p: number, k: number, w: Pawn, [x, y, size]: [number, number, number], T: number, calm: boolean) {
    const can = p === this.turn && this.options.some(m => m.piece === k), beat = T * 5.5 + k * 0.7, jump = can && !calm ? Math.abs(Math.sin(beat)) * 0.32 : this.party && p === g.winner ? Math.abs(Math.sin(T * 7 + k)) * 0.7 : 0;
    const land = g.players[p].corner, blink = (T + p * 1.7 + k * 0.9) % 4.3 < 0.13, scale = size * w.size * (w.at < 0 && this.pawns[p].length > 2 ? 0.94 : 1), foot = y + (w.at === HOME ? 0.62 : 0.74);
    shadow(c, x + 0.5, foot, 0.36 * scale * (1 - Math.min(0.5, (w.lift + jump) * 0.2)), 0.13 * scale, 0.28);
    if (can) { c.strokeStyle = '#fff'; c.lineWidth = 0.1; oval(c, x + 0.5, foot, 0.48 + Math.sin(T * 6) * 0.04, 0.24); c.stroke(); }
    const s = this.art.get(`p/${g.players[p].who}/${land}/${w.mood}/${blink}`, 1.5, 1.9, q => { q.translate(0, 0.72); pawn(q, g.players[p].who, land, w.mood, blink); });
    const lift = w.lift + jump, tall = can && !calm ? 1 + Math.cos(beat * 2) * 0.03 : 1;
    if (w.rot) stamp(c, s, x + 0.5, foot - 0.72 * scale - lift, scale, w.rot); else stamp(c, s, x + 0.5, foot - 0.72 * scale * tall - lift, scale, 0, tall);
    if (w.bubble) stamp(c, this.art.get('bubble', 1.9, 1.9, q => { q.translate(0, 0.7); bubble(q); }), x + 0.5, foot - 0.7 * scale - lift, scale * (1 + Math.sin(T * 2.2 + p) * 0.02));
  }
  private cube(c: Ctx, T: number, calm: boolean) {
    const d = this.die, tray = d.tray >= 0; let [x, y] = tray ? this.trayAt(d.tray) : [d.x, d.y], lift = Math.max(0, d.z - 0.5), m = d.m;
    const small = (this.lay.tray * 0.27) / this.lay.u, near = clamp(1 - Math.hypot(x - 7.5, y - 7.5) / 6), size = tray ? small : small + (0.62 - small) * near;
    if (tray && this.held) { m = mul(spin([Math.sin(T * 31), Math.cos(T * 27), Math.sin(T * 19)], calm ? 0 : 0.5), m); x += Math.sin(T * 60) * 0.06; y += Math.cos(T * 53) * 0.06; } else if (tray && this.waiting && !calm) { lift = Math.abs(Math.sin(T * 3.4)) * 0.3; m = mul(spin([0, 0, 1], Math.sin(T * 3.4) * 0.12), m); }
    shadow(c, x + 0.05, y + size * 1.1, size * (1.35 - Math.min(0.5, lift * 0.12)), size * 0.5, 0.3 - Math.min(0.16, lift * 0.05));
    paintAt(c, x, y - lift, () => dice(c, m, LANDS[this.game!.players[this.turn].corner].color, d.wished), size * (1 + lift * 0.07));
  }
  private fireworks(c: Ctx, g: Game, dt: number) {
    void dt;
    if (Math.floor(this.party * 4) !== this.fired && this.party < 3) { this.fired = Math.floor(this.party * 4); const L = LANDS[g.players[Math.max(0, g.winner)].corner]; this.spray(2 + Math.random() * 11, 2 + Math.random() * 9, { n: 22, color: [L.color, light(L.color, 0.5), GOLD, '#fff'], kind: 'star', speed: 6, life: 1, size: 0.3 }); }
    paintAt(c, 7.5, 7.1 - Math.sin(this.party * 3) * 0.12, () => crown(c), 2.4 * backOut(clamp(this.party / 0.5)));
  }
}
