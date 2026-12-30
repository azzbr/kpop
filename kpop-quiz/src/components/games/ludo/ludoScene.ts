// The moving picture of a Ludo game. It is handed what happened (`play`) and shows it step by step:
// the throw, every hop, bumps, surprises. It never decides anything — the rules are in ludoLogic.ts.
import type { Game, LudoEvent, Move } from '../ludoLogic';
import { HOME } from '../ludoLogic';
import type { Goodie } from '../ludoLogic';
import { Bits, REDUCED, Shake, Sprites, TAU, Words, alpha, backOut, box, canvas, circle, clamp, easeOut, lerp, light, oval, paintAt, shadow, stamp, star } from '../art/kit';
import type { Ctx } from '../art/kit';
import { LANDS, PATH, board, bubble, crown, dice, faceUp, goodie, mul, pawn, placeOf, spin } from './ludoArt';
import type { M3, Mood } from './ludoArt';

export interface Layout { w: number; h: number; u: number; x: number; y: number; trays: Record<number, [number, number]>; tray: number }
export type Sound = 'shake' | 'knock' | 'hop' | 'out' | 'bump' | 'pop' | 'goodie' | 'ride' | 'home' | 'stuck' | 'turn' | 'win' | 'spawn';
interface Pawn { x: number; y: number; lift: number; rot: number; size: number; mood: Mood; moodFor: number; bubble: boolean; free: boolean; at: number }
interface Step { dur: number; start?: () => void; run?: (t: number) => void; end?: () => void }

const GOLD = '#ffd43b';
const WORDS: Record<Goodie, string> = { gift: '+1 wish', cloud: 'Whoosh!', bubble: 'Safe!', again: 'Roll again!' };

export class LudoScene {
  private art = new Sprites(2);
  private ground: HTMLCanvasElement | null = null; private groundKey = '';
  private bits = new Bits(); private words = new Words(); private shake = new Shake();
  private pawns: Pawn[][] = [];
  private things: { at: number; kind: Goodie; born: number }[] = [];
  private steps: Step[] = []; private into = 0; private begun = false;
  private die = { x: 0, y: 0, lift: 0, m: faceUp(6), tray: -1, wished: false, size: 1 };
  private lay: Layout = { w: 1, h: 1, u: 20, x: 0, y: 0, trays: {}, tray: 90 };
  private game: Game | null = null;
  private time = 0; private last = 0; private turn = 0;
  private held = 0; private flick: [number, number] = [0, 0];
  options: Move[] = [];
  /** The dice waits for a finger. */
  waiting = false;
  party = 0;
  sound: (s: Sound, n?: number) => void = () => {};

  /** Puts everything where it stands in this game, without showing how it got there. */
  set(g: Game) {
    this.game = g; this.steps = []; this.begun = false; this.turn = g.turn; this.options = []; this.party = 0;
    this.pawns = g.players.map(p => p.at.map((at, k) => { const [x, y] = placeOf(p.corner, at, k, p.at.length); return { x, y, lift: 0, rot: 0, size: 1, mood: 'happy' as Mood, moodFor: 0, bubble: p.bubble[k], free: true, at }; }));
    this.things = g.goodies.map(o => ({ ...o, born: 9 }));
    this.die.tray = g.phase === 'move' ? -1 : g.players[g.turn].corner;
    if (g.phase === 'move') { this.die.m = faceUp(g.dice); this.die.wished = g.wished; }
  }
  get busy() { return this.steps.length > 0; }
  hold(on: boolean) { this.held = on ? 1 : 0; }
  /** The way her finger went, in pixels a second: a wild throw tumbles longer. */
  throwAs(vx: number, vy: number) { this.flick = [vx, vy]; }

  play(events: LudoEvent[], after: Game, done: () => void) {
    this.options = []; this.waiting = false;
    const add = (...s: Step[]) => this.steps.push(...s), G = after;
    const at = (p: number, k: number) => this.pawns[p][k], spot = (p: number, a: number, k: number) => placeOf(G.players[p].corner, a, k, G.players[p].at.length);
    const say = (x: number, y: number, text: string, color = '#fff', size = 0.8) => this.words.add((x + 0.5) * 100, (y - 1) * 100, text, color, size * 100, 1.1);
    for (const e of events) {
      if (e.t === 'roll') add(...this.toss(e.v, e.wished));
      else if (e.t === 'hop') {
        const out = e.from < 0;
        for (let a = out ? 0 : e.from + 1; a <= e.to; a++) {
          let a0: [number, number] = [0, 0]; const [x1, y1] = spot(e.p, a, e.k), nth = a - Math.max(0, e.from);
          add({ dur: out ? 0.42 : 0.155, start: () => { const w = at(e.p, e.k); a0 = [w.x, w.y]; w.free = false; w.bubble = false; w.mood = 'open'; if (out) this.sound('out'); },
            run: t => { const w = at(e.p, e.k); w.x = lerp(a0[0], x1, t); w.y = lerp(a0[1], y1, t); w.lift = Math.sin(t * Math.PI) * (out ? 1.6 : 0.62); w.size = 1 + Math.sin(t * Math.PI) * 0.08; },
            end: () => { const w = at(e.p, e.k); w.at = a; w.lift = 0; w.size = 1; this.spray(x1 + 0.5, y1 + 0.75, { n: 3, color: ['#fff'], kind: 'puff', speed: 1.1, life: 0.3, size: 0.12 }); if (!out) this.sound('hop', nth); if (a === e.to) { w.free = true; w.mood = 'happy'; } } });
        }
      } else if (e.t === 'bump') {
        let a0: [number, number] = [0, 0]; const [x1, y1] = spot(e.p, -1, e.k);
        add({ dur: 0.62, start: () => { const w = at(e.p, e.k); a0 = [w.x, w.y]; w.free = false; w.mood = 'dizzy'; w.moodFor = 2.6; this.sound('bump'); this.shake.hit(0.12); say(w.x, w.y, 'Boing!', '#fff', 1); this.spray(w.x + 0.5, w.y + 0.2, { n: 12, color: [GOLD, '#fff', LANDS[G.players[e.p].corner].color], kind: 'star', speed: 5, life: 0.6, size: 0.24 }); },
          run: t => { const w = at(e.p, e.k), s = t * t * (3 - 2 * t); w.x = lerp(a0[0], x1, s); w.y = lerp(a0[1], y1, s); w.lift = Math.sin(t * Math.PI) * 3.2; w.rot = REDUCED() ? 0 : t * TAU * 2; },
          end: () => { const w = at(e.p, e.k); w.at = -1; w.lift = 0; w.rot = 0; w.free = true; w.bubble = false; if (e.star) say(x1, y1, '+1 wish', GOLD, 0.8); } });
      } else if (e.t === 'pop') add({ dur: 0.35, start: () => { const w = at(e.p, e.k); w.bubble = false; w.mood = 'open'; w.moodFor = 1.2; this.sound('pop'); this.spray(w.x + 0.5, w.y, { n: 12, color: ['#d6f1ff', '#8fd3ff'], kind: 'ring', speed: 3.4, life: 0.5, size: 0.2 }); say(w.x, w.y, 'Saved!'); } });
      else if (e.t === 'goodie') add({ dur: 0.5, start: () => { this.things = this.things.filter(o => o.at !== e.at); const [x, y] = PATH[e.at], w = at(e.p, e.k); w.mood = 'open'; w.moodFor = 1.4; if (e.kind === 'bubble') w.bubble = true; this.sound('goodie'); say(x, y, WORDS[e.kind], GOLD, 0.95); this.spray(x + 0.5, y + 0.3, { n: 14, color: [GOLD, '#fff', '#ff8fb8', '#8fd3ff'], kind: 'star', speed: 4, life: 0.7, size: 0.22 }); } });
      else if (e.t === 'spawn') add({ dur: 0.12, start: () => { this.things.push({ at: e.at, kind: e.kind, born: 0 }); this.sound('spawn'); } });
      else if (e.t === 'ride') {
        let a0: [number, number] = [0, 0]; const [x1, y1] = spot(e.p, e.to, e.k);
        add({ dur: 0.85, start: () => { const w = at(e.p, e.k); a0 = [w.x, w.y]; w.free = false; this.sound('ride'); },
          run: t => { const w = at(e.p, e.k), s = t * t * (3 - 2 * t); w.x = lerp(a0[0], x1, s); w.y = lerp(a0[1], y1, s); w.lift = Math.sin(t * Math.PI) * 1.3; this.bits.add({ x: (w.x + 0.5) * 100, y: (w.y + 0.6 - w.lift) * 100, vy: 40, life: 0.4, size: 26, color: '#fff', kind: 'puff' }); },
          end: () => { const w = at(e.p, e.k); w.at = e.to; w.lift = 0; w.free = true; } });
      } else if (e.t === 'home') add({ dur: 0.6, start: () => { const w = at(e.p, e.k); w.mood = 'open'; w.moodFor = 3; this.sound('home'); say(7, 6.4, 'Home!', GOLD, 1.3); this.spray(7.5, 7.4, { n: 26, color: [GOLD, '#fff', LANDS[G.players[e.p].corner].color], kind: 'star', speed: 7, life: 0.9, size: 0.26 }); } });
      else if (e.t === 'again') add({ dur: 0.3, start: () => { if (e.why === 'six' || e.why === 'try') this.say(e.why === 'six' ? 'Six! Roll again' : 'Try again'); } }, this.back(G.players[e.p].corner));
      else if (e.t === 'stuck') add({ dur: e.why === 'three' ? 0.9 : 0.65, start: () => { this.sound('stuck'); this.say(e.why === 'three' ? 'Three sixes! Turn over' : 'No move'); }, run: t => { this.die.x = Math.sin(t * 26) * 0.12 * (1 - t); } });
      else if (e.t === 'turn') add({ ...this.back(G.players[e.p].corner), start: () => { this.turn = e.p; this.sound('turn'); } });
      else if (e.t === 'win') add({ dur: 2.4, start: () => { this.party = 0.01; this.sound('win'); for (const w of this.pawns[e.p]) { w.mood = 'open'; w.moodFor = 60; } } });
    }
    add({ dur: 0.01, end: () => { this.game = G; this.settle(G); done(); } });
  }
  /** After the show everything is exactly where the rules say. */
  private settle(g: Game) {
    g.players.forEach((p, i) => p.at.forEach((a, k) => { const w = this.pawns[i][k], [x, y] = placeOf(p.corner, a, k, p.at.length); Object.assign(w, { x, y, lift: 0, rot: 0, at: a, bubble: p.bubble[k], free: true, size: 1 }); }));
    this.things = g.goodies.map(o => this.things.find(q => q.at === o.at && q.kind === o.kind) ?? { ...o, born: 9 });
    this.turn = g.turn;
  }
  private say(text: string) { this.words.add(750, 540, text, '#fff', 100, 1.2); }
  /** Sparks, measured in squares (the kit counts in pixels, so everything flies on a hundred times finer grid). */
  private spray(x: number, y: number, o: { n: number; color: string[]; kind: 'star' | 'ring' | 'puff'; speed: number; life: number; size: number }) { this.bits.burst(x * 100, y * 100, o.color, o.n, { speed: o.speed * 100, size: o.size * 100, life: o.life, kind: o.kind }); }
  /** From the tray to the middle of the board, tumbling, landing with the number on top. */
  private toss(v: number, wished: boolean): Step[] {
    const d = this.die; let from: [number, number] = [0, 0], axis: [number, number, number] = [1, 0, 0], turns = 0, to: [number, number] = [0, 0], knocked = 0, end: M3 = d.m;
    return [{ dur: 0.92,
      start: () => {
        const c = this.lay.trays[this.die.tray] ?? [this.lay.w / 2, this.lay.h / 2], speed = Math.hypot(...this.flick);
        from = this.toBoard(c[0], c[1]); to = [7.5 + (Math.random() - 0.5) * 0.7, 7.5 + (Math.random() - 0.5) * 0.5];
        const way: [number, number] = speed > 250 ? this.flick : [to[0] - from[0], to[1] - from[1]];
        axis = [-way[1], way[0], (Math.random() - 0.5) * 40]; turns = REDUCED() ? 0 : (1.6 + clamp(speed / 1400) * 2.2 + Math.random() * 0.5) * TAU;
        end = mul(spin([0, 0, 1], (Math.random() - 0.5) * 0.7), faceUp(v)); this.flick = [0, 0]; this.held = 0; d.tray = -1; d.wished = wished; knocked = 0; this.sound('shake');
      },
      run: t => {
        const e = easeOut(t); d.x = lerp(from[0] - 7.5, to[0] - 7.5, e); d.y = lerp(from[1] - 7.5, to[1] - 7.5, e);
        d.lift = t < 0.5 ? Math.sin((t / 0.5) * Math.PI) * 3 : t < 0.78 ? Math.sin(((t - 0.5) / 0.28) * Math.PI) * 1.1 : t < 0.93 ? Math.sin(((t - 0.78) / 0.15) * Math.PI) * 0.35 : 0;
        d.m = mul(spin(axis, turns * (1 - e) ** 1.2), end);
        const now = t > 0.93 ? 3 : t > 0.78 ? 2 : t > 0.5 ? 1 : 0; if (now > knocked) { knocked = now; this.sound('knock', now); }
      },
      end: () => { d.m = end; d.lift = 0; if (v === 6) this.spray(7.5, 7.2, { n: 10, color: [GOLD, '#fff'], kind: 'star', speed: 4.5, life: 0.5, size: 0.2 }); } },
    { dur: 0.22 }];
  }
  private back(corner: number): Step {
    let from: [number, number] = [0, 0], m0: M3 = this.die.m;
    return { dur: 0.3, run: t => { const d = this.die; if (t === 0 || d.tray === -1) { from = [d.x, d.y]; m0 = d.m; d.tray = -2; } const c = this.lay.trays[corner]; if (!c) return; const [x, y] = this.toBoard(c[0], c[1]); d.x = lerp(from[0], x - 7.5, easeOut(t)); d.y = lerp(from[1], y - 7.5, easeOut(t)); d.lift = Math.sin(t * Math.PI) * 1.2; d.m = mul(spin([1, 1, 0], REDUCED() ? 0 : t * TAU), m0); }, end: () => { this.die.tray = corner; this.die.lift = 0; this.die.wished = false; this.die.m = m0; } };
  }
  private toBoard = (px: number, py: number): [number, number] => [(px - this.lay.x) / this.lay.u, (py - this.lay.y) / this.lay.u];
  /** The middle of a pawn or of the square it would go to, in pixels. */
  spot(p: number, k: number, at?: number): [number, number] {
    const l = this.lay, w = this.pawns[p]?.[k];
    if (!w || !this.game) return [0, 0];
    const [x, y] = at === undefined ? this.standing(p, k) : placeOf(this.game.players[p].corner, at, k, this.pawns[p].length);
    return [l.x + (x + 0.5) * l.u, l.y + (y + (at === undefined ? 0.1 : 0.5)) * l.u];
  }
  /** The move nearest to a finger, or nothing when it is far from all of them. */
  moveAt(px: number, py: number): Move | null {
    let best: Move | null = null, d = Math.max(30, this.lay.u * 1.5);
    for (const m of this.options) for (const at of [undefined, m.to]) { const [x, y] = this.spot(this.turn, m.piece, at), far = Math.hypot(px - x, py - y); if (far < d) { d = far; best = m; } }
    return best;
  }
  /** Pieces that share a square stand beside each other. */
  private standing(p: number, k: number): [number, number, number] {
    const w = this.pawns[p][k];
    if (!w.free || w.at < 0 || w.at === HOME) return [w.x, w.y, w.at === HOME ? 0.72 : 1];
    const mates = this.pawns.flatMap((l, i) => l.map((o, n) => ({ i, n, o }))).filter(q => q.o.free && q.o.at >= 0 && q.o.at !== HOME && Math.abs(q.o.x - w.x) < 0.01 && Math.abs(q.o.y - w.y) < 0.01);
    if (mates.length < 2) return [w.x, w.y, 1];
    const n = mates.findIndex(q => q.i === p && q.n === k), row = mates.length > 3 ? 2 : mates.length, col = n % row, line = Math.floor(n / row), rows = Math.ceil(mates.length / row);
    return [w.x + (col - (row - 1) / 2) * 0.44, w.y + (line - (rows - 1) / 2) * 0.36, 0.8];
  }

  private paintGround(g: Game) {
    const { u } = this.lay, dpr = Math.min(3, window.devicePixelRatio || 1), corners = g.players.map(p => p.corner), key = `${u.toFixed(2)}/${dpr}/${corners.join('')}/${g.players[0].at.length}`;
    if (this.ground && this.groundKey === key) return;
    this.groundKey = key; const size = Math.ceil(16.4 * u * dpr); this.ground = canvas(size, size);
    const c = this.ground.getContext('2d')!; c.scale(u * dpr, u * dpr); c.translate(0.6, 0.55); board(c, corners, g.players[0].at.length);
    this.art = new Sprites(u * dpr);
  }

  draw(c: Ctx, lay: Layout, dpr: number, now: number, rate: number) {
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0); this.last = now; this.time += dt; this.lay = lay;
    let left = dt * rate;
    while (left > 0 && this.steps.length) {
      const s = this.steps[0];
      if (!this.begun) { this.begun = true; this.into = 0; s.start?.(); s.run?.(0); }
      const need = s.dur - this.into;
      if (left < need) { this.into += left; s.run?.(this.into / s.dur); left = 0; } else { left -= need; s.run?.(1); this.steps.shift(); this.begun = false; s.end?.(); }
    }
    this.bits.step(dt); this.words.step(dt); this.shake.step(dt);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, lay.w, lay.h);
    const g = this.game; if (!g || !this.pawns.length) return;
    this.paintGround(g);
    const { u } = lay, T = this.time, calm = REDUCED(), [sx, sy] = this.shake.at;
    c.save(); c.translate(lay.x + sx * u, lay.y + sy * u); c.scale(u, u);
    c.drawImage(this.ground!, -0.6, -0.55, 16.4, 16.4);
    this.glow(c, g, T);
    for (const o of this.things) { o.born += dt; const [x, y] = PATH[o.at], k = backOut(clamp(o.born / 0.35)), up = calm ? 0 : Math.sin(T * 2.4 + o.at) * 0.05; stamp(c, this.art.get(`g/${o.kind}`, 1, 1, q => goodie(q, o.kind)), x + 0.5, y + 0.45 + up, 0.95 * k); }
    this.targets(c, T);
    const order = this.pawns.flatMap((l, p) => l.map((w, k) => ({ p, k, w, s: this.standing(p, k) }))).sort((a, b) => a.s[1] - b.s[1] + (a.w.free ? 0 : 0.02) - (b.w.free ? 0 : 0.02));
    for (const { p, k, w, s } of order) if (w.free) this.piece(c, g, p, k, w, s, T, dt, calm);
    for (const { p, k, w, s } of order) if (!w.free) this.piece(c, g, p, k, w, s, T, dt, calm);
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
  private piece(c: Ctx, g: Game, p: number, k: number, w: Pawn, [x, y, size]: [number, number, number], T: number, dt: number, calm: boolean) {
    if (w.moodFor > 0) { w.moodFor -= dt; if (w.moodFor <= 0) w.mood = 'happy'; }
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
    const d = this.die, g = this.game!; let x = d.x + 7.5, y = d.y + 7.5, lift = d.lift, m = d.m, size = 0.62;
    if (d.tray >= 0) {
      const at = this.lay.trays[d.tray]; if (!at) return;
      [x, y] = this.toBoard(at[0], at[1]); d.x = x - 7.5; d.y = y - 7.5; size = (this.lay.tray * 0.27) / this.lay.u;
      if (this.held) { m = mul(spin([Math.sin(T * 31), Math.cos(T * 27), Math.sin(T * 19)], calm ? 0 : 0.5), m); x += Math.sin(T * 60) * 0.06; y += Math.cos(T * 53) * 0.06; } else if (this.waiting && !calm) { lift = Math.abs(Math.sin(T * 3.4)) * 0.3; m = mul(spin([0, 0, 1], Math.sin(T * 3.4) * 0.12), m); }
    } else if (d.tray === -2) size = lerp(0.62, (this.lay.tray * 0.27) / this.lay.u, 0.6);
    shadow(c, x + 0.05, y + size * 1.1, size * (1.35 - Math.min(0.5, lift * 0.12)), size * 0.5, 0.3 - Math.min(0.16, lift * 0.05));
    paintAt(c, x, y - lift, () => dice(c, m, LANDS[g.players[this.turn].corner].color, d.wished), size * (1 + lift * 0.07));
  }
  private fireworks(c: Ctx, g: Game, dt: number) {
    const before = this.party; this.party += dt;
    if (Math.floor(before * 4) !== Math.floor(this.party * 4) && this.party < 3) { const L = LANDS[g.players[Math.max(0, g.winner)].corner]; this.spray(2 + Math.random() * 11, 2 + Math.random() * 9, { n: 22, color: [L.color, light(L.color, 0.5), GOLD, '#fff'], kind: 'star', speed: 6, life: 1, size: 0.3 }); }
    paintAt(c, 7.5, 7.1 - Math.sin(this.party * 3) * 0.12, () => crown(c), 2.4 * backOut(clamp(this.party / 0.5)));
  }
  /** Where the die is now (for tests). */
  get state() { return { busy: this.busy, options: this.options.length, tray: this.die.tray }; }
}
