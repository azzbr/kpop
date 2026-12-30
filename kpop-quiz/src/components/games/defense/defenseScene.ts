// Draws Quiz Tower Defense: the landscape once into its own canvas, everything that moves on top.
// The board is 12 × 8 tiles; on a tall screen it is turned (8 × 12), so it always fills the room there is.
import { Bits, REDUCED, Shake, Sprites, TAU, Words, alpha, backOut, box, canvas, circle, clamp, easeOut, lerp, light, oval, stamp } from '../art/kit';
import type { Ctx } from '../art/kit';
import { COLS, ENEMIES, ROWS, TOWERS, coverage, enemyPos, pickTarget, posAt, towerStats } from '../towerDefenseLogic';
import type { EnemyKind, GameEvent, MapDef, Pt, TowerKind, World } from '../towerDefenseLogic';
import { THEMES, arrow, burrow, castle, critter, towerBase, towerTop, tree, tuft } from './defenseArt';

export type Selection = { type: 'tile'; x: number; y: number; preview: TowerKind | null } | { type: 'tower'; id: number } | null;
export interface Room { w: number; h: number; dpr: number; top: number; right: number; bottom: number; turned: boolean }
interface Shot { kind: TowerKind; from: Pt; hits: Pt[]; t: number; life: number }
interface Away { kind: EnemyKind; x: number; y: number; t: number; size: number }

const rand = (a: number, b: number, n = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + n * 74.7) * 43758.5453; return s - Math.floor(s); };
const RAINBOW = ['#ff6b6b', '#ff922b', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc'];

export class DefenseScene {
  cs = 40;
  private ox = 0; private oy = 0; private turned = false;
  private art = new Sprites(40);
  private back: HTMLCanvasElement | null = null;
  private key = '';
  private shots: Shot[] = [];
  private away: Away[] = [];
  private bits = new Bits();
  private words = new Words();
  private shake = new Shake();
  private aim = new Map<number, number>();
  private kick = new Map<number, number>();
  private hurt = new Map<number, number>();
  private born = new Map<number, number>();
  private facing = new Map<number, number>();
  private rainbow = 1;
  private last = 0; private clock = 0;

  reset() { this.shots = []; this.away = []; this.bits.list = []; this.words.list = []; for (const m of [this.aim, this.kick, this.hurt, this.born, this.facing]) m.clear(); this.rainbow = 1; }

  /** Tile coordinates → screen. */
  private at(p: Pt): [number, number] { return this.turned ? [this.ox + p.y * this.cs, this.oy + p.x * this.cs] : [this.ox + p.x * this.cs, this.oy + p.y * this.cs]; }
  tileAt(sx: number, sy: number): Pt | null {
    const a = Math.floor((sx - this.ox) / this.cs), b = Math.floor((sy - this.oy) / this.cs), p = this.turned ? { x: b, y: a } : { x: a, y: b };
    return p.x < 0 || p.y < 0 || p.x >= COLS || p.y >= ROWS ? null : p;
  }
  /** The middle of a tile on the screen (tests tap there). */
  spot(x: number, y: number) { return this.at({ x: x + 0.5, y: y + 0.5 }); }

  hear(w: World, events: GameEvent[]) {
    for (const e of events) {
      if (e.type === 'shot') { this.shots.push({ kind: e.kind, from: e.from, hits: e.hits, t: 0, life: e.kind === 'archer' ? 0.13 : e.kind === 'zapper' ? 0.24 : 0.46 }); this.kick.set(e.towerId, 1); }
      else if (e.type === 'pop') {
        const kind = (Object.keys(ENEMIES) as EnemyKind[]).find(k => ENEMIES[k].emoji === e.emoji)!, [x, y] = this.at(e), cs = this.cs;
        this.away.push({ kind, x, y, t: 0, size: ENEMIES[kind].size });
        this.bits.burst(x, y, ['#fff', '#d9f3ff', '#ffe066'], e.boss ? 26 : 9, { speed: cs * (e.boss ? 5 : 2.8), size: cs * 0.08, life: 0.5, kind: e.boss ? 'star' : 'dot' });
        if (e.boss) this.words.add(x, y - cs * 0.8, 'The big one is out!', '#ffe066', Math.max(22, cs * 0.4), 1.6);
      } else if (e.type === 'leak') { const [x, y] = this.at(e); this.words.add(x, y - this.cs * 0.9, `-${e.hearts} heart${e.hearts > 1 ? 's' : ''}`, '#ff8787', Math.max(22, this.cs * 0.38), 1.4); this.shake.hit(9); }
      else if (e.type === 'rainbow') { this.rainbow = 0; for (const h of e.hits) { const [x, y] = this.at(h); this.bits.burst(x, y, RAINBOW, 10, { speed: this.cs * 3.4, size: this.cs * 0.09, kind: 'star' }); } }
      else if (e.type === 'waveClear') { const end = w.map.waypoints[w.map.waypoints.length - 1], [x, y] = this.at({ x: end.x + 0.5, y: end.y + 0.5 }); this.bits.burst(x, y - this.cs * 0.4, RAINBOW, 34, { speed: this.cs * 5, size: this.cs * 0.1, life: 1.1, g: this.cs * 7, up: this.cs * 3 }); }
    }
  }
  built(x: number, y: number) { const [sx, sy] = this.spot(x, y); this.bits.burst(sx, sy + this.cs * 0.3, ['#fff', '#e9e2d0'], 14, { speed: this.cs * 2.6, size: this.cs * 0.16, kind: 'puff', life: 0.5 }); }

  draw(c: Ctx, room: Room, w: World | null, map: MapDef, o: { alpha: number; sel: Selection; running: boolean; speed: number; hint: boolean }) {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.clock += dt;
    const go = o.running ? dt * o.speed : 0, t = this.clock, still = REDUCED();
    this.arrange(room, map);
    const cs = this.cs, k = room.dpr;
    c.setTransform(k, 0, 0, k, 0, 0); c.drawImage(this.back!, 0, 0, room.w, room.h);
    const [jx, jy] = this.shake.at; c.translate(jx, jy);
    this.bits.step(dt); this.words.step(dt); this.shake.step(dt);

    if (this.rainbow < 1) { this.rainbow = Math.min(1, this.rainbow + dt / 0.95); this.wash(c, map, this.rainbow); }
    const end = map.waypoints[map.waypoints.length - 1], [ex, ey] = this.at({ x: end.x + 0.5, y: end.y + 0.5 });
    const things: { y: number; paint: () => void }[] = [{ y: ey + cs * 0.3, paint: () => stamp(c, this.sprite(`castle${w ? (w.hearts > 6 ? 9 : w.hearts > 3 ? 5 : 1) : 9}`, 2, 2.6, q => castle(q, w ? w.hearts : 10)), ex, ey - cs * 0.12, cs * 0.92) }];

    const s = o.sel;
    if (w && s) {
      const at = s.type === 'tile' ? s : w.towers.find(q => q.id === s.id);
      const kind = s.type === 'tile' ? s.preview : w.towers.find(q => q.id === s.id)?.kind;
      if (at) {
        const [x, y] = this.spot(at.x, at.y);
        if (kind) { const r = (s.type === 'tile' ? TOWERS[kind].levels[0] : towerStats(w.towers.find(q => q.id === s.id)!)).range * cs; c.fillStyle = alpha(TOWERS[kind].color, 0.2); c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = still ? 0 : -t * 18; circle(c, x, y, r); c.fill(); c.stroke(); c.setLineDash([]); }
        const g = cs * (0.46 + (still ? 0 : 0.02 * Math.sin(t * 6))); c.strokeStyle = '#ffd43b'; c.lineWidth = 4; box(c, x - g, y - g, g * 2, g * 2, cs * 0.18); c.stroke(); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill();
        if (s.type === 'tile' && s.preview) { const p = s.preview; c.globalAlpha = 0.75; things.push({ y: y + cs * 0.2, paint: () => { c.globalAlpha = 0.72; this.tower(c, p, 1, x, y, -0.4, 0, t); c.globalAlpha = 1; } }); c.globalAlpha = 1; }
      }
    }
    if (w && o.hint && !s) this.best(c, w, t);

    if (w) {
      for (const q of w.towers) {
        const [x, y] = this.spot(q.x, q.y), target = pickTarget(w, q);
        if (target) { const p = this.at(enemyPos(w, target)); let d = Math.atan2(p[1] - (y - cs * 0.3), p[0] - x) - (this.aim.get(q.id) ?? -0.6); d = Math.atan2(Math.sin(d), Math.cos(d)); this.aim.set(q.id, (this.aim.get(q.id) ?? -0.6) + d * Math.min(1, dt * 16)); }
        const kick = Math.max(0, (this.kick.get(q.id) ?? 0) - go * 7); this.kick.set(q.id, kick);
        if (!this.born.has(q.id)) this.born.set(q.id, t);
        const up = still ? 1 : backOut((t - this.born.get(q.id)!) / 0.3);
        things.push({ y: y + cs * 0.2, paint: () => this.tower(c, q.kind, q.level, x, y, this.aim.get(q.id) ?? -0.6, kick, t + q.id, up) });
      }
      for (const e of w.enemies) {
        const [x, y] = this.at(enemyPos(w, e, o.alpha)), [nx] = this.at(posAt(w.map, e.dist + 0.12)), [px] = this.at(posAt(w.map, e.dist));
        if (Math.abs(nx - px) > 0.5) this.facing.set(e.id, nx > px ? 1 : -1);
        const size = ENEMIES[e.kind].size * 1.05, was = this.hurt.get(e.id) ?? e.maxHp;
        const hit = clamp((was - e.hp) / Math.max(1, e.maxHp) * 6); this.hurt.set(e.id, was + (e.hp - was) * Math.min(1, dt * 9));
        things.push({ y: e.kind === 'balloon' ? y + cs : y + cs * 0.24, paint: () => this.enemy(c, e.kind, x, y - (e.kind === 'balloon' ? cs * (0.28 + (still ? 0 : 0.05 * Math.sin(t * 4 + e.id))) : 0), size * (1 + hit * 0.12), this.facing.get(e.id) ?? 1, still ? 0 : (e.dist * (e.kind === 'slug' ? 1.3 : 2.2) + e.id * 0.3) % 1, e.slowTicks > 0, e.hp / e.maxHp) });
      }
    }
    things.sort((a, b) => a.y - b.y).forEach(q => q.paint());

    for (const q of this.away) {
      q.t += dt; const u = q.t / 1.1, y = q.y - easeOut(u) * cs * 1.5, r = cs * q.size * 0.72 * backOut(Math.min(1, q.t / 0.2));
      c.globalAlpha = Math.min(1, (1 - u) * 2.2); this.critter(c, q.kind, q.x, y, q.size * 0.8, 1, 0, 'dizzy');
      c.fillStyle = 'rgba(190,235,255,.4)'; circle(c, q.x, y, r); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.arc(q.x, y, r * 0.78, 1.1 * Math.PI, 1.42 * Math.PI); c.lineWidth = 4; c.stroke();
    }
    c.globalAlpha = 1; this.away = this.away.filter(q => q.t < 1.1);
    for (const q of this.shots) { q.t += go; this.shot(c, q); }
    this.shots = this.shots.filter(q => q.t < q.life);
    this.bits.draw(c); this.words.draw(c);
  }

  // ── pieces ──
  private sprite(key: string, w: number, h: number, draw: (c: Ctx) => void) { return this.art.get(key, w, h, draw); }
  private tower(c: Ctx, kind: TowerKind, level: number, x: number, y: number, aim: number, kick: number, t: number, up = 1) {
    const cs = this.cs, z = cs * (1.02 + level * 0.05) * up, y0 = y + cs * 0.06;
    stamp(c, this.sprite(`b${kind}${level}`, 1.2, 1.2, q => towerBase(q, kind, level)), x, y0, z);
    const top = this.sprite(`t${kind}${level}`, 1.3, 1.3, q => towerTop(q, kind, level));
    if (kind === 'archer' || kind === 'bubble') { const back = kick * 0.09 * cs, ty = y0 - z * (kind === 'archer' ? 0.32 : 0.24); stamp(c, top, x - Math.cos(aim) * back, ty - Math.sin(aim) * back, z, aim); }
    else { const bob = REDUCED() ? 0 : Math.sin(t * 2.6) * 0.03, s = 1 + kick * 0.25; stamp(c, top, x, y0 - z * (kind === 'freeze' ? 0.34 : 0.46) + bob * cs, z * s); }
  }
  private critter(c: Ctx, kind: EnemyKind, x: number, y: number, size: number, dir: number, step: number, mood: 'happy' | 'dizzy' = 'happy') {
    const f = Math.floor(step * 6) % 6, s = this.sprite(`e${kind}${f}${mood}`, 1.5, 1.5, q => critter(q, kind, f / 6, mood));
    if (dir > 0) stamp(c, s, x, y, this.cs * size); else { c.save(); c.translate(x, y); c.scale(-1, 1); stamp(c, s, 0, 0, this.cs * size); c.restore(); }
  }
  private enemy(c: Ctx, kind: EnemyKind, x: number, y: number, size: number, dir: number, step: number, cold: boolean, life: number) {
    const cs = this.cs;
    this.critter(c, kind, x, y - cs * 0.06, size, dir, step);
    if (cold) { c.fillStyle = 'rgba(150,216,255,.42)'; circle(c, x, y - cs * 0.04, cs * size * 0.5); c.fill(); c.strokeStyle = '#eaf8ff'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4, px = x + Math.cos(a) * cs * size * 0.46, py = y + Math.sin(a) * cs * size * 0.4; c.beginPath(); for (let j = 0; j < 3; j++) { const b = (j / 3) * Math.PI; c.moveTo(px - Math.cos(b) * 4, py - Math.sin(b) * 4); c.lineTo(px + Math.cos(b) * 4, py + Math.sin(b) * 4); } c.stroke(); } }
    if (life < 0.999) { const bw = cs * Math.max(0.5, size * 0.62), bh = Math.max(5, cs * 0.1), bx = x - bw / 2, by = y - cs * size * 0.56 - bh; c.fillStyle = 'rgba(40,20,60,.75)'; box(c, bx - 1.5, by - 1.5, bw + 3, bh + 3, bh); c.fill(); c.fillStyle = life > 0.5 ? '#51cf66' : life > 0.25 ? '#fcc419' : '#ff6b6b'; box(c, bx, by, Math.max(bh, bw * life), bh, bh / 2); c.fill(); }
  }
  private shot(c: Ctx, q: Shot) {
    const cs = this.cs, u = clamp(q.t / q.life), [fx, fy0] = this.at(q.from), fy = fy0 - cs * 0.3, [hx, hy] = this.at(q.hits[0]);
    if (q.kind === 'archer') { const x = lerp(fx, hx, u), y = lerp(fy, hy, u) - Math.sin(u * Math.PI) * cs * 0.12; stamp(c, this.sprite('arrow', 0.8, 0.4, arrow), x, y, cs, Math.atan2(hy - fy, hx - fx)); }
    else if (q.kind === 'zapper') {
      for (const [wide, col] of [[9, 'rgba(178,140,255,.5)'], [4, '#fff6b0']] as const) {
        c.strokeStyle = col; c.lineWidth = wide * (1 - u * 0.6); c.lineJoin = 'round'; c.beginPath(); c.moveTo(fx, fy - cs * 0.12); let lx = fx, ly = fy;
        for (const h of q.hits) { const [x, y] = this.at(h); for (let i = 1; i <= 4; i++) { const v = i / 4, j = i < 4 ? (rand(i, h.x, Math.floor(q.t * 30)) - 0.5) * cs * 0.34 : 0; c.lineTo(lerp(lx, x, v) + j, lerp(ly, y, v) - j); } lx = x; ly = y; }
        c.stroke();
      }
    } else {
      const fly = 0.42, icy = q.kind === 'freeze';
      if (u < fly) { const v = u / fly, x = lerp(fx, hx, v), y = lerp(fy, hy, v) - Math.sin(v * Math.PI) * cs * 0.35, r = cs * 0.13; c.fillStyle = icy ? 'rgba(200,240,255,.95)' : 'rgba(255,170,212,.9)'; circle(c, x, y, r); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
      else { const v = (u - fly) / (1 - fly); c.globalAlpha = 1 - v; const r = cs * (icy ? 0.75 : 0.9) * easeOut(v); c.fillStyle = icy ? 'rgba(170,226,255,.5)' : 'rgba(255,150,204,.42)'; circle(c, hx, hy, r); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + hx, d = r * (0.6 + rand(i, hx) * 0.5); c.fillStyle = icy ? '#eefaff' : '#ffd0e6'; circle(c, hx + Math.cos(a) * d, hy + Math.sin(a) * d, cs * 0.06); c.fill(); } c.globalAlpha = 1; }
    }
  }
  private road(c: Ctx, map: MapDef) { c.beginPath(); map.waypoints.forEach((p, i) => { const [x, y] = this.at({ x: p.x + 0.5, y: p.y + 0.5 }); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); }
  private wash(c: Ctx, map: MapDef, u: number) {
    const cs = this.cs; c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.globalAlpha = Math.min(1, (1 - u) * 2.5);
    const len = map.waypoints.slice(1).reduce((n, p, i) => n + Math.abs(p.x - map.waypoints[i].x) + Math.abs(p.y - map.waypoints[i].y), 0) * cs;
    c.setLineDash([len * easeOut(u * 1.4), len * 2]);
    RAINBOW.forEach((col, i) => { c.strokeStyle = col; c.lineWidth = cs * 0.9 * (1 - i / RAINBOW.length); this.road(c, map); c.stroke(); });
    c.restore();
  }
  /** Before the first tower: a friendly mark on a tile that sees a lot of road. */
  private best(c: Ctx, w: World, t: number) {
    let top = { n: -1, x: 0, y: 0 };
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) if (!w.road.has(y * COLS + x)) { const n = coverage(w, x, y, 2.5); if (n > top.n) top = { n, x, y }; }
    const [x, y] = this.spot(top.x, top.y), r = this.cs * (0.36 + (REDUCED() ? 0 : 0.04 * Math.sin(t * 5)));
    c.fillStyle = 'rgba(255,255,255,.55)'; c.strokeStyle = '#fff'; c.lineWidth = 4; circle(c, x, y, r); c.fill(); c.stroke();
    c.strokeStyle = '#7048e8'; c.lineWidth = this.cs * 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r * 0.45, y); c.lineTo(x + r * 0.45, y); c.moveTo(x, y - r * 0.45); c.lineTo(x, y + r * 0.45); c.stroke();
  }

  // ── the landscape ──
  private arrange(r: Room, map: MapDef) {
    const key = [map.id, r.w, r.h, r.dpr, r.top, r.right, r.bottom, r.turned].join();
    if (key === this.key && this.back) return;
    this.key = key; this.turned = r.turned;
    const cols = r.turned ? ROWS : COLS, rows = r.turned ? COLS : ROWS, aw = r.w - r.right - 12, ah = r.h - r.top - r.bottom - 12;
    // Half a tile more where the critters come in, so their burrow is in the picture.
    const inX = r.turned ? 0 : 0.5, inY = r.turned ? 0.4 : 0;
    this.cs = Math.max(12, Math.min(aw / (cols + inX), ah / (rows + inY)));
    this.ox = 6 + (aw - this.cs * (cols + inX)) / 2 + this.cs * inX; this.oy = r.top + 6 + (ah - this.cs * (rows + inY)) / 2 + this.cs * inY;
    const cs = this.cs, th = THEMES[map.theme]; this.art.size(cs * r.dpr);
    const back = this.back = canvas(r.w * r.dpr, r.h * r.dpr), c = back.getContext('2d')!; c.scale(r.dpr, r.dpr);
    c.fillStyle = th.grass[1]; c.fillRect(0, 0, r.w, r.h);
    for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? alpha(th.edge, 0.13) : 'rgba(255,255,255,.12)'; oval(c, rand(i, 1) * r.w, rand(i, 2) * r.h, 30 + rand(i, 3) * 90, 14 + rand(i, 4) * 34); c.fill(); }
    // The board: soft squares you can build on.
    const road = new Set<string>(); for (let d = 0, n = 200; d <= n; d++) { const p = posAt(map, (d / n) * 80); road.add(`${Math.floor(p.x)},${Math.floor(p.y)}`); }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (road.has(`${x},${y}`)) continue;
      const [a, b] = this.spot(x, y), g = cs * 0.47; c.fillStyle = (x + y) % 2 ? light(th.grass[0], 0.16) : th.grass[0]; box(c, a - g, b - g, g * 2, g * 2, cs * 0.16); c.fill();
      if (rand(x, y, 5) < 0.55) stamp(c, this.sprite(`tuft${map.theme}${(x * 7 + y * 3) % 6}`, 0.4, 0.4, q => tuft(q, th, (x * 7 + y * 3) % 6)), a + (rand(x, y, 6) - 0.5) * cs * 0.6, b + (rand(x, y, 7) - 0.5) * cs * 0.6, cs);
    }
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (const [wide, col, dy] of [[1.02, alpha(th.edge, 0.6), 0.07], [0.94, th.roadEdge, 0], [0.76, th.road, 0]] as const) { c.save(); c.translate(0, dy * cs); c.strokeStyle = col; c.lineWidth = wide * cs; this.road(c, map); c.stroke(); c.restore(); }
    for (let d = 0.3, i = 0; d < 70; d += 0.37, i++) { const p = posAt(map, d), q = posAt(map, d + 0.01); if (p.x === q.x && p.y === q.y) break; const [a, b] = this.at({ x: p.x + (rand(i, 8) - 0.5) * 0.5, y: p.y + (rand(i, 9) - 0.5) * 0.5 }); c.fillStyle = th.dots; if (map.theme === 'creek') { c.strokeStyle = th.dots; c.lineWidth = cs * 0.035; c.beginPath(); c.arc(a, b, cs * 0.09, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); } else { oval(c, a, b, cs * (0.03 + rand(i, 3) * 0.04), cs * 0.03); c.fill(); } }
    // Trees round the board, the far ones first.
    const trees: [number, number, number][] = [], step = cs * 0.78, bw = cs * cols, bh = cs * rows;
    for (let gy = -1; gy * step < r.h + step; gy++) for (let gx = -1; gx * step < r.w + step; gx++) {
      const x = (gx + rand(gx, gy, 11) * 0.8) * step, y = (gy + rand(gx, gy, 12) * 0.8) * step, m = cs * 0.42;
      if (x > this.ox - m && x < this.ox + bw + m && y > this.oy - m * 0.6 && y < this.oy + bh + cs * 0.75) continue;
      if (rand(gx, gy, 13) < 0.82) trees.push([x, y, Math.floor(rand(gx, gy, 14) * 6)]);
    }
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, y, n]) => stamp(c, this.sprite(`tree${map.theme}${n % 3}`, 1.3, 1.3, q => tree(q, th.tree, n)), x, y, cs * (0.95 + (n % 4) * 0.08)));
    const first = map.waypoints[0], [bx, by] = this.at({ x: first.x + (map.waypoints[1].x > first.x ? 0.95 : 0.5), y: first.y + 0.5 });
    stamp(c, this.sprite(`burrow${map.theme}`, 1.7, 1.5, q => burrow(q, th)), bx, by, cs);
  }
}
