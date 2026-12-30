// What happens on a Ludo table, step by step: the throw, every hop, bumps, surprises. It is handed what
// happened (`play`) and keeps where everything is right now; how it looks is up to whoever draws it —
// the 3D stage (three/stage.ts) or the drawn board for devices without 3D (ludoScene.ts).
// It never decides anything: the rules are in ludoLogic.ts.
import type { Game, Goodie, LudoEvent, Move } from '../ludoLogic';
import { HOME } from '../ludoLogic';
import { REDUCED, TAU, clamp, easeOut, lerp } from '../art/kit';
import type { Ctx } from '../art/kit';
import { LANDS, PATH, faceUp, mul, placeOf, spin } from './ludoArt';
import type { M3, Mood } from './ludoArt';
import { throwDice } from './ludoDice';
import type { Throw } from './ludoDice';
import type { TableLayout } from './ludoLayout';

export type Sound = 'shake' | 'knock' | 'hop' | 'out' | 'bump' | 'pop' | 'goodie' | 'ride' | 'home' | 'stuck' | 'turn' | 'win' | 'spawn';
export interface Pawn { x: number; y: number; lift: number; rot: number; size: number; mood: Mood; moodFor: number; bubble: boolean; free: boolean; at: number; /** The way it is going (0 = towards the eye), and how squashed it is after a landing. */ dir: number; land: number }
interface Step { dur: number; start?: () => void; run?: (t: number) => void; end?: () => void }
export interface Spray { n: number; color: string[]; kind: 'star' | 'ring' | 'puff'; speed: number; life: number; size: number }

export const GOLD = '#ffd43b';
const WORDS: Record<Goodie, string> = { gift: '+1 wish', cloud: 'Whoosh!', bubble: 'Safe!', again: 'Roll again!' };

export abstract class LudoShow {
  protected pawns: Pawn[][] = [];
  protected things: { at: number; kind: Goodie; born: number }[] = [];
  private steps: Step[] = []; private into = 0; private begun = false;
  /** The middle of the dice, in squares; `z` is how high it lies over the board. `tray` = the corner whose tray it is in, or -1. */
  protected die = { x: 7.5, y: 7.5, z: 0.5, m: faceUp(6), tray: -1, wished: false, fast: 0 };
  protected game: Game | null = null;
  protected turn = 0;
  protected held = false; private flick: [number, number] = [0, 0];
  options: Move[] = [];
  /** The dice waits for a finger. */
  waiting = false;
  protected party = 0;
  sound: (s: Sound, n?: number) => void = () => {};

  // ── what a drawing has to bring ──
  protected abstract spray(x: number, y: number, o: Spray): void;
  protected abstract say(x: number, y: number, text: string, color: string, size: number): void;
  protected abstract jolt(power: number): void;
  /** The little cloud under a piece that rides along. */
  protected abstract trail(w: Pawn): void;
  /** The middle of a tray, in squares (it lies beside the board). */
  protected abstract trayAt(corner: number): [number, number];
  abstract fit(w: number, h: number, turned: boolean): TableLayout;
  abstract draw(words: Ctx, lay: TableLayout, dpr: number, now: number, rate: number): void;
  /** Where something is on the screen, in pixels. */
  protected abstract pixel(x: number, y: number, up: number): [number, number];
  dispose() {}

  /** Puts everything where it stands in this game, without showing how it got there. */
  set(g: Game) {
    this.game = g; this.steps = []; this.begun = false; this.turn = g.turn; this.options = []; this.party = 0;
    this.pawns = g.players.map(p => p.at.map((at, k) => { const [x, y] = placeOf(p.corner, at, k, p.at.length); return { x, y, lift: 0, rot: 0, size: 1, mood: 'happy' as Mood, moodFor: 0, bubble: p.bubble[k], free: true, at, dir: 0, land: 0 }; }));
    this.things = g.goodies.map(o => ({ ...o, born: 9 }));
    const d = this.die; d.tray = g.phase === 'move' ? -1 : g.players[g.turn].corner; d.x = d.y = 7.5; d.z = 0.5; d.fast = 0;
    if (g.phase === 'move') { d.m = faceUp(g.dice); d.wished = g.wished; }
  }
  get busy() { return this.steps.length > 0; }
  hold(on: boolean) { this.held = on; }
  /** The way her finger went, in pixels a second: a wild throw tumbles longer. */
  throwAs(vx: number, vy: number) { this.flick = [vx, vy]; }

  play(events: LudoEvent[], after: Game, done: () => void) {
    this.options = []; this.waiting = false;
    const add = (...s: Step[]) => this.steps.push(...s), G = after;
    const at = (p: number, k: number) => this.pawns[p][k], spot = (p: number, a: number, k: number) => placeOf(G.players[p].corner, a, k, G.players[p].at.length);
    const say = (x: number, y: number, text: string, color = '#fff', size = 0.8) => this.say(x + 0.5, y - 1, text, color, size);
    for (const e of events) {
      if (e.t === 'roll') add(...this.toss(e.v, e.wished));
      else if (e.t === 'hop') {
        const out = e.from < 0;
        for (let a = out ? 0 : e.from + 1; a <= e.to; a++) {
          let a0: [number, number] = [0, 0]; const [x1, y1] = spot(e.p, a, e.k), nth = a - Math.max(0, e.from);
          add({ dur: out ? 0.42 : 0.155, start: () => { const w = at(e.p, e.k); a0 = [w.x, w.y]; w.free = false; w.bubble = false; w.mood = 'open'; w.dir = Math.atan2(x1 - a0[0], y1 - a0[1]); if (out) this.sound('out'); },
            run: t => { const w = at(e.p, e.k); w.x = lerp(a0[0], x1, t); w.y = lerp(a0[1], y1, t); w.lift = Math.sin(t * Math.PI) * (out ? 1.6 : 0.62); w.size = 1 + Math.sin(t * Math.PI) * 0.08; },
            end: () => { const w = at(e.p, e.k); w.at = a; w.lift = 0; w.size = 1; w.land = 1; this.spray(x1 + 0.5, y1 + 0.75, { n: 3, color: ['#fff'], kind: 'puff', speed: 1.1, life: 0.3, size: 0.12 }); if (!out) this.sound('hop', nth); if (a === e.to) { w.free = true; w.mood = 'happy'; w.dir = 0; } } });
        }
      } else if (e.t === 'bump') {
        let a0: [number, number] = [0, 0]; const [x1, y1] = spot(e.p, -1, e.k);
        add({ dur: 0.62, start: () => { const w = at(e.p, e.k); a0 = [w.x, w.y]; w.free = false; w.mood = 'dizzy'; w.moodFor = 2.6; this.sound('bump'); this.jolt(0.12); say(w.x, w.y, 'Boing!', '#fff', 1); this.spray(w.x + 0.5, w.y + 0.2, { n: 12, color: [GOLD, '#fff', LANDS[G.players[e.p].corner].color], kind: 'star', speed: 5, life: 0.6, size: 0.24 }); },
          run: t => { const w = at(e.p, e.k), s = t * t * (3 - 2 * t); w.x = lerp(a0[0], x1, s); w.y = lerp(a0[1], y1, s); w.lift = Math.sin(t * Math.PI) * 3.2; w.rot = REDUCED() ? 0 : t * TAU * 2; },
          end: () => { const w = at(e.p, e.k); w.at = -1; w.lift = 0; w.rot = 0; w.free = true; w.bubble = false; if (e.star) say(x1, y1, '+1 wish', GOLD, 0.8); } });
      } else if (e.t === 'pop') add({ dur: 0.35, start: () => { const w = at(e.p, e.k); w.bubble = false; w.mood = 'open'; w.moodFor = 1.2; this.sound('pop'); this.spray(w.x + 0.5, w.y, { n: 12, color: ['#d6f1ff', '#8fd3ff'], kind: 'ring', speed: 3.4, life: 0.5, size: 0.2 }); say(w.x, w.y, 'Saved!'); } });
      else if (e.t === 'goodie') add({ dur: 0.5, start: () => { this.things = this.things.filter(o => o.at !== e.at); const [x, y] = PATH[e.at], w = at(e.p, e.k); w.mood = 'open'; w.moodFor = 1.4; if (e.kind === 'bubble') w.bubble = true; this.sound('goodie'); say(x, y, WORDS[e.kind], GOLD, 0.95); this.spray(x + 0.5, y + 0.3, { n: 14, color: [GOLD, '#fff', '#ff8fb8', '#8fd3ff'], kind: 'star', speed: 4, life: 0.7, size: 0.22 }); } });
      else if (e.t === 'spawn') add({ dur: 0.12, start: () => { this.things.push({ at: e.at, kind: e.kind, born: 0 }); this.sound('spawn'); } });
      else if (e.t === 'ride') {
        let a0: [number, number] = [0, 0]; const [x1, y1] = spot(e.p, e.to, e.k);
        add({ dur: 0.85, start: () => { const w = at(e.p, e.k); a0 = [w.x, w.y]; w.free = false; this.sound('ride'); },
          run: t => { const w = at(e.p, e.k), s = t * t * (3 - 2 * t); w.x = lerp(a0[0], x1, s); w.y = lerp(a0[1], y1, s); w.lift = Math.sin(t * Math.PI) * 1.3; this.trail(w); },
          end: () => { const w = at(e.p, e.k); w.at = e.to; w.lift = 0; w.free = true; } });
      } else if (e.t === 'home') add({ dur: 0.6, start: () => { const w = at(e.p, e.k); w.mood = 'open'; w.moodFor = 3; this.sound('home'); say(7, 6.4, 'Home!', GOLD, 1.3); this.spray(7.5, 7.4, { n: 26, color: [GOLD, '#fff', LANDS[G.players[e.p].corner].color], kind: 'star', speed: 7, life: 0.9, size: 0.26 }); } });
      else if (e.t === 'again') add({ dur: 0.3, start: () => { if (e.why === 'six' || e.why === 'try') this.call(e.why === 'six' ? 'Six! Roll again' : 'Try again'); } }, this.back(G.players[e.p].corner));
      else if (e.t === 'stuck') add({ dur: e.why === 'three' ? 0.9 : 0.65, start: () => { this.sound('stuck'); this.call(e.why === 'three' ? 'Three sixes! Turn over' : 'No move'); }, run: t => { this.die.x = 7.5 + Math.sin(t * 26) * 0.12 * (1 - t); } });
      else if (e.t === 'turn') add({ ...this.back(G.players[e.p].corner), start: () => { this.turn = e.p; this.sound('turn'); } });
      else if (e.t === 'win') add({ dur: 2.4, start: () => { this.party = 0.01; this.sound('win'); for (const w of this.pawns[e.p]) { w.mood = 'open'; w.moodFor = 60; } } });
    }
    add({ dur: 0.01, end: () => { this.game = G; this.settle(G); done(); } });
  }
  private call(text: string) { this.say(7.5, 5.4, text, '#fff', 1); }
  /** From the tray to the middle of the board: a real throw (ludoDice.ts), shown as it was worked out. */
  private toss(v: number, wished: boolean): Step[] {
    const d = this.die; let way: Throw | null = null, knocked = 0;
    // How long it takes is only known when it is thrown, so the step is stretched to fit then.
    const step: Step = { dur: 1.2,
      start: () => {
        const from = this.trayAt(d.tray >= 0 ? d.tray : this.game!.players[this.turn].corner), speed = Math.hypot(...this.flick), to: [number, number] = [7.5 + (Math.random() - 0.5) * 0.3, 7.5 + (Math.random() - 0.5) * 0.3];
        way = throwDice(v, from, to, REDUCED() ? 0 : clamp(speed / 1800), Math.random); step.dur = way.poses.length / way.hz;
        this.flick = [0, 0]; this.held = false; d.tray = -1; d.wished = wished; knocked = 0; this.sound('shake');
      },
      run: t => {
        const w = way!, f = t * (w.poses.length - 1), i = Math.floor(f), a = w.poses[i], b = w.poses[Math.min(i + 1, w.poses.length - 1)], k = f - i, far = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) * w.hz;
        d.x = lerp(a.x, b.x, k); d.y = lerp(a.y, b.y, k); d.z = lerp(a.z, b.z, k); d.m = k < 0.5 ? a.m : b.m; d.fast = clamp(far / 14);
        while (knocked < w.knocks.length && w.knocks[knocked].at <= f / w.hz) { const n = w.knocks[knocked++]; this.sound('knock', n.hard); if (n.hard > 0.2) this.spray(d.x, d.y + 0.25, { n: Math.round(3 + n.hard * 9), color: ['#fff6e2'], kind: 'puff', speed: 2.6 * n.hard, life: 0.55, size: 0.24 }); }
      },
      end: () => { const e = way!.poses[way!.poses.length - 1]; d.m = e.m; d.x = e.x; d.y = e.y; d.z = 0.5; d.fast = 0; if (v === 6) this.spray(7.5, 7.2, { n: 10, color: [GOLD, '#fff'], kind: 'star', speed: 4.5, life: 0.5, size: 0.2 }); } };
    return [step, { dur: 0.16 }];
  }
  /** The dice goes to the tray of whoever is next. */
  private back(corner: number): Step {
    let from: [number, number, number] | null = null, m0: M3 = this.die.m; const d = this.die;
    return { dur: 0.3, run: t => { if (!from) { const o = d.tray >= 0 ? this.trayAt(d.tray) : [d.x, d.y]; from = [o[0], o[1], d.z]; m0 = d.m; d.tray = -1; } const [x, y] = this.trayAt(corner), k = easeOut(t); d.x = lerp(from[0], x, k); d.y = lerp(from[1], y, k); d.z = lerp(from[2], 0.5, k) + Math.sin(t * Math.PI) * 1.4; d.m = mul(spin([1, 1, 0], REDUCED() ? 0 : t * TAU), m0); }, end: () => { d.tray = corner; d.z = 0.5; d.wished = false; d.m = m0; } };
  }
  /** After the show everything is exactly where the rules say. */
  private settle(g: Game) {
    g.players.forEach((p, i) => p.at.forEach((a, k) => { const w = this.pawns[i][k], [x, y] = placeOf(p.corner, a, k, p.at.length); Object.assign(w, { x, y, lift: 0, rot: 0, at: a, bubble: p.bubble[k], free: true, size: 1, dir: 0 }); }));
    this.things = g.goodies.map(o => this.things.find(q => q.at === o.at && q.kind === o.kind) ?? { ...o, born: 9 });
    this.turn = g.turn;
  }
  /** Moves the show on. */
  protected step(dt: number, rate: number) {
    let left = dt * rate;
    while (left > 0 && this.steps.length) {
      const s = this.steps[0];
      if (!this.begun) { this.begun = true; this.into = 0; s.start?.(); s.run?.(0); }
      const need = s.dur - this.into;
      if (left < need) { this.into += left; s.run?.(this.into / s.dur); left = 0; } else { left -= need; s.run?.(1); this.steps.shift(); this.begun = false; s.end?.(); }
    }
    if (this.party) this.party += dt;
    for (const o of this.things) o.born += dt;
    for (const l of this.pawns) for (const w of l) { if (w.moodFor > 0 && (w.moodFor -= dt) <= 0) w.mood = 'happy'; w.land = Math.max(0, w.land - dt * 6); }
  }
  /** Shows the rest at once (tests; a tab that was asleep). */
  hurry() { for (let i = 0; i < 4000 && this.steps.length; i++) this.step(0.05, 1); }

  /** The middle of a pawn or of the square it would go to, in pixels. */
  spot(p: number, k: number, at?: number): [number, number] {
    const w = this.pawns[p]?.[k];
    if (!w || !this.game) return [0, 0];
    if (at === undefined) { const [x, y] = this.standing(p, k); return this.pixel(x + 0.5, y + 0.62, 0.7); }
    const [x, y] = placeOf(this.game.players[p].corner, at, k, this.pawns[p].length); return this.pixel(x + 0.5, y + 0.5, 0);
  }
  /** The move nearest to a finger, or nothing when it is far from all of them. */
  moveAt(px: number, py: number, reach: number): Move | null {
    let best: Move | null = null, d = Math.max(30, reach);
    for (const m of this.options) for (const at of [undefined, m.to]) { const [x, y] = this.spot(this.turn, m.piece, at), far = Math.hypot(px - x, py - y); if (far < d) { d = far; best = m; } }
    return best;
  }
  /** Pieces that share a square stand beside each other. */
  protected standing(p: number, k: number): [number, number, number] {
    const w = this.pawns[p][k];
    if (!w.free || w.at < 0 || w.at === HOME) return [w.x, w.y, w.at === HOME ? 0.72 : 1];
    const mates = this.pawns.flatMap((l, i) => l.map((o, n) => ({ i, n, o }))).filter(q => q.o.free && q.o.at >= 0 && q.o.at !== HOME && Math.abs(q.o.x - w.x) < 0.01 && Math.abs(q.o.y - w.y) < 0.01);
    if (mates.length < 2) return [w.x, w.y, 1];
    const n = mates.findIndex(q => q.i === p && q.n === k), row = mates.length > 3 ? 2 : mates.length, col = n % row, line = Math.floor(n / row), rows = Math.ceil(mates.length / row);
    return [w.x + (col - (row - 1) / 2) * 0.44, w.y + (line - (rows - 1) / 2) * 0.36, 0.8];
  }
}
