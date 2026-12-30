// 🎲 Ludo: the rules, and nothing else (no React, no canvas). The same rules run round one iPad and
// online, so a game is plain data: `act(game, action)` gives the next game and what happened on the way.
//
// A piece's place is how far it has come: -1 in its yard, 0 its start square, 0–50 the track,
// 51–55 its own lane, 56 home. `absOf` turns that into one of the 52 squares everybody shares.
//
// Our house rules, so nobody sits and waits: everybody starts with one piece on the board; with
// nobody on the board you get three tries for a six; the first one home wins. Surprises (optional)
// put four goodies on the track and give everybody one ⭐ wish: choose your number instead of rolling.
import type { Rng } from '../../games/engine/rng';
import type { Guest } from './cloudCafeLogic';
export type { Guest };

export const TRACK = 52, LAST = 50, HOME = 56;
export const SAFE = [0, 8, 13, 21, 26, 34, 39, 47] as const;
export const MAX_WISHES = 2;
export const GOODIES = ['gift', 'cloud', 'bubble', 'again'] as const;
export type Goodie = (typeof GOODIES)[number];

export interface Seat { who: Guest; name: string; human: boolean }
export interface Player extends Seat {
  /** Which corner is hers: 0 top left, then clockwise. Her start is square corner × 13. */
  corner: number;
  at: number[];
  /** A bubble saves a piece from one bump. It goes when the piece moves on. */
  bubble: boolean[];
  wishes: number;
  bumps: number;
  /** How often she rolled a 1, a 2, … (wishes don't count). */
  rolls: number[];
}
export interface Game {
  surprises: boolean;
  players: Player[];
  turn: number;
  phase: 'roll' | 'move' | 'over';
  dice: number;
  /** The number was wished for, not rolled. */
  wished: boolean;
  sixes: number;
  tries: number;
  goodies: { at: number; kind: Goodie }[];
  winner: number;
}
export type Action = { do: 'roll'; value: number } | { do: 'wish'; value: number } | { do: 'move'; piece: number };
export type LudoEvent =
  | { t: 'roll'; p: number; v: number; wished: boolean }
  | { t: 'hop'; p: number; k: number; from: number; to: number }
  | { t: 'ride'; p: number; k: number; from: number; to: number }
  | { t: 'bump'; p: number; k: number; from: number; by: number; star: boolean }
  | { t: 'pop'; p: number; k: number }
  | { t: 'goodie'; p: number; k: number; kind: Goodie; at: number }
  | { t: 'spawn'; kind: Goodie; at: number }
  | { t: 'home'; p: number; k: number }
  | { t: 'again'; p: number; why: 'six' | 'bump' | 'home' | 'goodie' | 'try' }
  | { t: 'stuck'; p: number; why: 'none' | 'three' }
  | { t: 'turn'; p: number }
  | { t: 'win'; p: number };
export interface Move { piece: number; from: number; to: number; bumps: [number, number][]; safe: boolean; goodie?: Goodie }

export const absOf = (corner: number, at: number) => (at >= 0 && at <= LAST ? (corner * 13 + at) % TRACK : -1);
const isSafe = (abs: number) => (SAFE as readonly number[]).includes(abs);

/** Who sits where: two play across the table, three and four go round it. Seat one is bottom left. */
export const CORNERS: Record<number, number[]> = { 2: [3, 1], 3: [3, 0, 1], 4: [3, 0, 1, 2] };

export function newGame(seats: Seat[], o: { pieces: 2 | 4; surprises: boolean; first?: number }, rng: Rng): Game {
  const corners = CORNERS[seats.length];
  const g: Game = {
    surprises: o.surprises,
    players: seats.map((s, i) => ({ ...s, corner: corners[i], at: Array.from({ length: o.pieces }, (_, k) => (k ? -1 : 0)), bubble: Array(o.pieces).fill(false), wishes: o.surprises ? 1 : 0, bumps: 0, rolls: [0, 0, 0, 0, 0, 0] })),
    turn: o.first ?? Math.floor(rng() * seats.length), phase: 'roll', dice: 0, wished: false, sixes: 0, tries: 0, goodies: [], winner: -1,
  };
  if (o.surprises) for (const kind of GOODIES) spawn(g, kind, rng);
  return g;
}

/** Puts a goodie on a free, ordinary square, away from the others. */
function spawn(g: Game, kind: Goodie, rng: Rng): number {
  const taken = new Set(g.players.flatMap(p => p.at.map(a => absOf(p.corner, a))));
  const gap = (a: number, b: number) => Math.min((a - b + TRACK) % TRACK, (b - a + TRACK) % TRACK);
  const free = Array.from({ length: TRACK }, (_, i) => i).filter(i => !isSafe(i) && !taken.has(i) && g.goodies.every(o => gap(o.at, i) > 4));
  if (!free.length) return -1;
  const at = free[Math.floor(rng() * free.length)];
  g.goodies.push({ at, kind });
  return at;
}

const piecesOn = (g: Game, p: number, abs: number) => g.players[p].at.flatMap((a, k) => (absOf(g.players[p].corner, a) === abs ? [k] : []));
/** Two of a kind stand together: nobody else can land there. */
const isTower = (g: Game, me: number, abs: number) => !isSafe(abs) && g.players.some((_, q) => q !== me && piecesOn(g, q, abs).length > 1);

/** Everything the player may do with this number. */
export function movesFor(g: Game, p: number, dice: number): Move[] {
  const me = g.players[p], out: Move[] = [];
  me.at.forEach((from, piece) => {
    if (from === HOME || (from < 0 && dice !== 6)) return;
    const to = from < 0 ? 0 : from + dice;
    if (to > HOME) return;
    const abs = absOf(me.corner, to);
    if (abs >= 0 && isTower(g, p, abs)) return;
    const bumps: [number, number][] = abs < 0 || isSafe(abs) ? [] : g.players.flatMap((q, i) => (i === p ? [] : piecesOn(g, i, abs).filter(k => !q.bubble[k]).map(k => [i, k] as [number, number])));
    out.push({ piece, from, to, bumps, safe: abs < 0 || isSafe(abs), goodie: g.goodies.find(o => o.at === abs)?.kind });
  });
  return out;
}
export const moves = (g: Game) => (g.phase === 'move' ? movesFor(g, g.turn, g.dice) : []);
/** True when it makes no difference which piece goes. */
export const noChoice = (list: Move[]) => list.length > 0 && list.every(m => m.from === list[0].from);

const nextTurn = (g: Game, ev: LudoEvent[]) => { g.turn = (g.turn + 1) % g.players.length; g.phase = 'roll'; g.sixes = 0; g.tries = 0; g.dice = 0; g.wished = false; ev.push({ t: 'turn', p: g.turn }); };

/** The next star or start square ahead, or the lane if there is none. */
const nextSafe = (corner: number, at: number) => { for (let a = at + 1; a <= LAST; a++) if (isSafe(absOf(corner, a))) return a; return LAST + 1; };

/** Does the action if it is allowed. The old game is left as it was. */
export function act(old: Game, a: Action, rng: Rng): { game: Game; events: LudoEvent[] } {
  const ev: LudoEvent[] = [];
  if (old.phase === 'over') return { game: old, events: ev };
  const g = structuredClone(old), p = g.turn, me = g.players[p];

  if (a.do === 'move') {
    const m = moves(g).find(x => x.piece === a.piece);
    if (!m) return { game: old, events: ev };
    const k = m.piece;
    let again: 'six' | 'bump' | 'home' | 'goodie' | null = g.dice === 6 && !g.wished ? 'six' : null;
    me.bubble[k] = false;
    me.at[k] = m.to;
    ev.push({ t: 'hop', p, k, from: m.from, to: m.to });
    const abs = absOf(me.corner, m.to);
    if (abs >= 0 && !isSafe(abs)) {
      g.players.forEach((q, i) => {
        if (i === p) return;
        for (const n of piecesOn(g, i, abs)) {
          if (q.bubble[n]) { q.bubble[n] = false; ev.push({ t: 'pop', p: i, k: n }); continue; }
          const star = g.surprises && q.wishes === 0;
          if (star) q.wishes = 1;
          ev.push({ t: 'bump', p: i, k: n, from: q.at[n], by: p, star });
          q.at[n] = -1; me.bumps++; again = 'bump';
        }
      });
      const found = g.goodies.findIndex(o => o.at === abs);
      if (found >= 0) {
        const { kind } = g.goodies[found];
        g.goodies.splice(found, 1);
        ev.push({ t: 'goodie', p, k, kind, at: abs });
        if (kind === 'gift') me.wishes = Math.min(MAX_WISHES, me.wishes + 1);
        else if (kind === 'bubble') me.bubble[k] = true;
        else if (kind === 'again') again ??= 'goodie';
        else { const to = nextSafe(me.corner, m.to); ev.push({ t: 'ride', p, k, from: m.to, to }); me.at[k] = to; }
        const at = spawn(g, kind, rng);
        if (at >= 0) ev.push({ t: 'spawn', kind, at });
      }
    }
    if (m.to === HOME) { ev.push({ t: 'home', p, k }); again = 'home'; }
    if (me.at.every(x => x === HOME)) { g.phase = 'over'; g.winner = p; ev.push({ t: 'win', p }); return { game: g, events: ev }; }
    if (again) { g.phase = 'roll'; g.tries = 0; if (g.dice !== 6 || g.wished) g.sixes = 0; g.dice = 0; g.wished = false; ev.push({ t: 'again', p, why: again }); } else nextTurn(g, ev);
    return { game: g, events: ev };
  }

  if (g.phase !== 'roll' || !Number.isInteger(a.value) || a.value < 1 || a.value > 6) return { game: old, events: ev };
  const wished = a.do === 'wish';
  if (wished) { if (me.wishes < 1) return { game: old, events: ev }; me.wishes--; } else me.rolls[a.value - 1]++;
  g.dice = a.value; g.wished = wished;
  ev.push({ t: 'roll', p, v: a.value, wished });
  if (a.value === 6 && !wished && ++g.sixes === 3) { ev.push({ t: 'stuck', p, why: 'three' }); nextTurn(g, ev); return { game: g, events: ev }; }
  if (movesFor(g, p, a.value).length) { g.phase = 'move'; return { game: g, events: ev }; }
  const waiting = me.at.every(x => x < 0 || x === HOME);
  if (waiting && ++g.tries < 3) ev.push({ t: 'again', p, why: 'try' });
  else if (a.value === 6 && !wished) ev.push({ t: 'again', p, why: 'six' });
  else { ev.push({ t: 'stuck', p, why: 'none' }); nextTurn(g, ev); return { game: g, events: ev }; }
  g.dice = 0; g.wished = false;
  return { game: g, events: ev };
}

// ── how it stands ──
export const steps = (p: Player) => p.at.reduce((n, a) => n + a + 1, 0);
export const homeCount = (p: Player) => p.at.filter(a => a === HOME).length;
/** Players from first to last: the winner, then whoever has come furthest. */
export const ranking = (g: Game) => g.players.map((_, i) => i).sort((a, b) => Number(b === g.winner) - Number(a === g.winner) || homeCount(g.players[b]) - homeCount(g.players[a]) || steps(g.players[b]) - steps(g.players[a]));
/** Points for one person against the computer: 100 for everyone behind her, 10 a bump (ten at most), and half as much again for the long game. */
export const soloScore = (g: Game, p: number) => { const r = ranking(g), behind = r.length - 1 - r.indexOf(p); return Math.round((behind * 100 + Math.min(10, g.players[p].bumps) * 10) * (g.players[p].at.length > 2 ? 1.5 : 1)); };

// ── the computer players: every animal plays in its own way ──
interface Style { says: string; bump: number; care: number; front: number; goodie: number; whim: number }
export const STYLES: Record<Guest, Style> = {
  cat: { says: 'thinks before every move', bump: 1, care: 1, front: 0, goodie: 1, whim: 0 },
  fox: { says: 'loves to bump', bump: 2.6, care: 0.35, front: 0, goodie: 1, whim: 4 },
  frog: { says: 'races with one piece', bump: 0.7, care: 0.4, front: 0.6, goodie: 1, whim: 4 },
  panda: { says: 'plays it safe', bump: 0.6, care: 2.2, front: 0, goodie: 0.8, whim: 4 },
  monkey: { says: 'does whatever is funny', bump: 1, care: 0.2, front: 0, goodie: 1.5, whim: 45 },
  unicorn: { says: 'runs after surprises', bump: 0.6, care: 0.7, front: 0, goodie: 4, whim: 6 },
};
/** How likely a piece standing here is bumped before its next turn (0–1, roughly). */
export function danger(g: Game, p: number, at: number): number {
  const abs = absOf(g.players[p].corner, at);
  if (abs < 0 || isSafe(abs)) return 0;
  let calm = 1;
  g.players.forEach((q, i) => {
    if (i === p) return;
    const hits = new Set<number>();
    for (const a of q.at) { if (a < 0 || a > LAST) continue; const d = (abs - absOf(q.corner, a) + TRACK) % TRACK; if (d >= 1 && d <= 6 && a + d <= LAST) hits.add(d); }
    calm *= 1 - hits.size / 6;
  });
  return 1 - calm;
}
const worth = (at: number) => at + 8;
function rate(g: Game, p: number, m: Move, s: Style): number {
  const me = g.players[p], mates = me.at.filter((a, i) => i !== m.piece && a === m.to && a >= 0 && a <= LAST).length;
  let v = (m.to - Math.max(0, m.from)) * 0.6;
  if (m.from < 0) v += 26;
  if (m.to === HOME) v += 45; else if (m.to > LAST) v += 12; else if (m.safe) v += 5 * s.care;
  for (const [q, k] of m.bumps) v += s.bump * (14 + g.players[q].at[k] * 0.8);
  if (m.goodie && g.surprises) v += s.goodie * 9;
  const before = m.from >= 0 && !me.bubble[m.piece] ? danger(g, p, m.from) * worth(m.from) : 0;
  const after = mates ? 0 : danger(g, p, m.to) * worth(m.to) * (m.goodie === 'bubble' || m.goodie === 'cloud' ? 0.1 : 1);
  return v + (before - after) * s.care + s.front * m.to;
}
/** What a computer player does now. */
export function botAction(g: Game, rng: Rng): Action {
  const p = g.turn, me = g.players[p], s = STYLES[me.who];
  const best = (dice: number, whim = 0) => movesFor(g, p, dice).map(m => [rate(g, p, m, s) + rng() * whim, m] as const).sort((a, b) => b[0] - a[0])[0];
  if (g.phase === 'move') return { do: 'move', piece: best(g.dice, s.whim)[1].piece };
  if (me.wishes > 0) {
    // A wish is for something special: a bump, home, or getting back on the board.
    const all = [1, 2, 3, 4, 5, 6].map(v => best(v)?.[0] ?? 0), top = Math.max(...all), usual = all.reduce((a, b) => a + b, 0) / 6;
    if (top - usual > (me.wishes > 1 ? 18 : 26)) return { do: 'wish', value: all.indexOf(top) + 1 };
  }
  return { do: 'roll', value: 1 + Math.floor(rng() * 6) };
}

// ── a game kept for later ──
export const pack = (g: Game) => JSON.stringify(g);
/** Reads a kept game; anything that doesn't add up is no game. */
export function unpack(raw: string | null): Game | null {
  try {
    const g = JSON.parse(raw ?? 'null') as Game | null;
    if (!g || !Array.isArray(g.players) || !CORNERS[g.players.length] || g.phase === 'over' || !['roll', 'move'].includes(g.phase)) return null;
    const ok = g.players.every((p, i) => STYLES[p.who] && typeof p.name === 'string' && p.corner === CORNERS[g.players.length][i] && Array.isArray(p.at) && (p.at.length === 2 || p.at.length === 4)
      && p.at.every(a => Number.isInteger(a) && a >= -1 && a <= HOME) && p.bubble?.length === p.at.length && p.rolls?.length === 6 && p.wishes >= 0 && p.wishes <= MAX_WISHES);
    if (!ok || !g.players[g.turn] || !Array.isArray(g.goodies) || !g.goodies.every(o => GOODIES.includes(o.kind) && o.at >= 0 && o.at < TRACK)) return null;
    if (g.phase === 'move' && !movesFor(g, g.turn, g.dice).length) return null;
    return g;
  } catch { return null; }
}
