import { describe, expect, it } from 'vitest';
import { createRng } from '../../games/engine/rng';
import { CORNERS, GOODIES, HOME, LAST, SAFE, STYLES, TRACK, absOf, act, botAction, danger, homeCount, moves, movesFor, newGame, noChoice, pack, ranking, soloScore, unpack } from './ludoLogic';
import type { Action, Game } from './ludoLogic';
import type { Guest } from './cloudCafeLogic';

const WHO = Object.keys(STYLES) as Guest[];
const seats = (n: number, human = false) => WHO.slice(0, n).map((who, i) => ({ who, name: `P${i}`, human }));
const rng = createRng(7);
/** A plain game with the pieces put where the test wants them. */
const table = (at: number[][], o: Partial<Game> = {}): Game => {
  const g = newGame(seats(at.length), { pieces: at[0].length as 2 | 4, surprises: false, first: 0 }, rng);
  at.forEach((a, i) => { g.players[i].at = a; });
  return { ...g, ...o };
};
const roll = (g: Game, value: number) => act(g, { do: 'roll', value }, rng);
const move = (g: Game, piece: number) => act(g, { do: 'move', piece }, rng);

describe('the board', () => {
  it('has a start and a star for everyone, evenly spread, and one shared track', () => {
    for (const c of [0, 1, 2, 3]) { expect(SAFE).toContain(absOf(c, 0)); expect(SAFE).toContain(absOf(c, 8)); }
    expect(absOf(0, 13)).toBe(absOf(1, 0));
    expect([absOf(2, LAST), absOf(2, LAST + 1), absOf(2, -1), absOf(2, HOME)]).toEqual([(26 + 50) % TRACK, -1, -1, -1]);
    expect(CORNERS[2][0] % 2).toBe(CORNERS[2][1] % 2); // two players sit opposite each other
  });
  it('starts with one piece each on the board', () => {
    for (const pieces of [2, 4] as const) for (const p of newGame(seats(4), { pieces, surprises: true }, rng).players) { expect(p.at).toEqual([0, ...Array(pieces - 1).fill(-1)]); expect(p.wishes).toBe(1); }
  });
});

describe('moving', () => {
  it('only a six brings a piece out, and a six rolls again', () => {
    const g = table([[4, -1], [4, -1]]);
    expect(movesFor(g, 0, 5).map(m => m.piece)).toEqual([0]);
    const r = roll(g, 6);
    expect(moves(r.game).map(m => [m.piece, m.to])).toEqual([[0, 10], [1, 0]]);
    const out = move(r.game, 1);
    expect(out.game.players[0].at).toEqual([4, 0]);
    expect([out.game.turn, out.game.phase]).toEqual([0, 'roll']);
  });
  it('three sixes in a row end the turn', () => {
    let g = table([[4, 20], [4, -1]]);
    g = move(roll(g, 6).game, 0).game; g = move(roll(g, 6).game, 0).game;
    const r = roll(g, 6);
    expect(r.events.map(e => e.t)).toEqual(['roll', 'stuck', 'turn']);
    expect(r.game.turn).toBe(1);
  });
  it('home needs the exact number', () => {
    const g = table([[HOME - 3, HOME], [4, -1]]);
    expect(movesFor(g, 0, 4)).toEqual([]);
    const r = move(roll(g, 3).game, 0);
    expect([r.game.phase, r.game.winner, homeCount(r.game.players[0])]).toEqual(['over', 0, 2]);
    expect(act(r.game, { do: 'roll', value: 1 }, rng).events).toEqual([]);
  });
  it('gives three tries when nobody is on the board, one try otherwise', () => {
    let g = table([[-1, HOME], [4, -1]]);
    for (const left of ['roll', 'roll']) { const r = roll(g, 2); expect([r.game.turn, r.game.phase]).toEqual([0, left]); g = r.game; }
    expect(roll(g, 2).game.turn).toBe(1);
    expect(roll(table([[HOME - 1, -1], [4, -1]]), 3).game.turn).toBe(1);
  });
  it('what is not allowed changes nothing', () => {
    const g = table([[4, -1], [4, -1]]);
    for (const a of [{ do: 'move', piece: 0 }, { do: 'roll', value: 7 }, { do: 'roll', value: 2.5 }, { do: 'wish', value: 6 }] as Action[]) { const r = act(g, a, rng); expect(r.game).toBe(g); expect(r.events).toEqual([]); }
    const m = roll(g, 3).game;
    expect(move(m, 1).game).toBe(m);
    expect(roll(m, 3).game).toBe(m);
  });
  it('sees when there is nothing to choose', () => {
    expect(noChoice(movesFor(table([[9, 9], [4, -1]]), 0, 2))).toBe(true);
    expect(noChoice(movesFor(table([[9, 12], [4, -1]]), 0, 2))).toBe(false);
  });
});

describe('meeting on the track', () => {
  // Player 1 sits opposite: her square n is player 0's square n + 26.
  it('a bump sends the other one home and rolls again', () => {
    const r = move(roll(table([[3 + 26, -1], [6, -1]]), 3).game, 0);
    expect(r.game.players[1].at).toEqual([-1, -1]);
    expect([r.game.players[0].bumps, r.game.turn, r.game.phase]).toEqual([1, 0, 'roll']);
  });
  it('nobody is bumped on a star, and two together let nobody land', () => {
    const star = move(roll(table([[8 + 26 - 2, -1], [8, -1]]), 2).game, 0);
    expect(star.game.players[1].at).toEqual([8, -1]);
    const g = table([[4 + 26, -1], [6, 6]]);
    expect(movesFor(g, 0, 2)).toEqual([]);
    expect(movesFor(g, 0, 3)).toHaveLength(1); // but anyone may jump over them
  });
  it('a bubble saves from one bump', () => {
    const g = table([[3 + 26, 2 + 26], [6, -1]]);
    g.players[1].bubble = [true, false];
    const a = move(roll(g, 3).game, 0);
    expect(a.game.players[1]).toMatchObject({ at: [6, -1], bubble: [false, false] });
    const b = move(roll({ ...a.game, turn: 0 }, 4).game, 1);
    expect(b.game.players[1].at).toEqual([-1, -1]);
  });
  it('knows how dangerous a square is', () => {
    const g = table([[10 + 26, -1], [6, 9]]);
    expect(danger(g, 0, 10 + 26)).toBeCloseTo(2 / 6);
    expect(danger(g, 0, 8 + 26)).toBe(0);
    expect(danger(g, 0, LAST + 2)).toBe(0);
  });
});

describe('surprises', () => {
  const with1 = (kind: (typeof GOODIES)[number]) => { const g = table([[1, -1], [30, -1]]); g.surprises = true; g.goodies = [{ at: absOf(g.players[0].corner, 4), kind }]; return move(roll(g, 3).game, 0); };
  it('each does what it says, and a new one appears somewhere else', () => {
    expect(with1('gift').game.players[0].wishes).toBe(1);
    expect(with1('bubble').game.players[0].bubble[0]).toBe(true);
    expect(with1('again').game).toMatchObject({ turn: 0, phase: 'roll' });
    expect(with1('cloud').game.players[0].at[0]).toBe(8);
    for (const kind of GOODIES) { const r = with1(kind); expect(r.game.goodies).toHaveLength(1); expect(r.events.some(e => e.t === 'spawn' && e.kind === kind)).toBe(true); }
  });
  it('a wish picks the number once, and a wished six doesn’t roll again', () => {
    const g = table([[4, -1], [4, -1]]); g.players[0].wishes = 1;
    const w = act(g, { do: 'wish', value: 6 }, rng).game;
    expect([w.dice, w.players[0].wishes, w.players[0].rolls]).toEqual([6, 0, [0, 0, 0, 0, 0, 0]]);
    expect(move(w, 1).game.turn).toBe(1);
  });
  it('whoever is bumped without a wish gets one', () => {
    const g = table([[3 + 26, -1], [6, -1]]); g.surprises = true;
    expect(move(roll(g, 3).game, 0).game.players[1].wishes).toBe(1);
  });
  it('lie apart on ordinary, empty squares', () => {
    for (let i = 0; i < 200; i++) {
      const g = newGame(seats(4), { pieces: 4, surprises: true }, createRng(i)), at = g.goodies.map(o => o.at);
      expect(new Set(g.goodies.map(o => o.kind)).size).toBe(4);
      for (const a of at) { expect(SAFE).not.toContain(a); for (const b of at) if (a !== b) expect(Math.min((a - b + TRACK) % TRACK, (b - a + TRACK) % TRACK)).toBeGreaterThan(4); }
    }
  });
});

describe('whole games', () => {
  it('always end, and never break a rule on the way', () => {
    const wrong: string[] = [];
    for (let i = 0; i < 60; i++) {
      const r = createRng(i), n = 2 + (i % 3);
      let g = newGame(seats(n), { pieces: i % 2 ? 4 : 2, surprises: i % 4 < 2 }, r), turns = 0;
      while (g.phase !== 'over' && ++turns < 5000) {
        const before = pack(g), a = botAction(g, r), next = act(g, a, r);
        if (pack(g) !== before) wrong.push(`${i}/${turns}: the old game changed`);
        if (!next.events.length) { wrong.push(`${i}/${turns}: nothing happened for ${JSON.stringify(a)}`); break; }
        g = next.game;
        if (g.phase === 'over') break;
        if (turns % 5 === 0 && pack(unpack(pack(g))!) !== pack(g)) wrong.push(`${i}/${turns}: doesn't survive saving`);
        if (g.surprises) continue;
        // Without bubbles two animals never share an ordinary square.
        const on = new Map<number, number>();
        g.players.forEach((p, q) => p.at.forEach(at => { const abs = absOf(p.corner, at); if (abs < 0 || (SAFE as readonly number[]).includes(abs)) return; if (on.has(abs) && on.get(abs) !== q) wrong.push(`${i}/${turns}: two on square ${abs}`); on.set(abs, q); }));
      }
      expect(g.phase, `game ${i}`).toBe('over');
      expect(homeCount(g.players[g.winner])).toBe(g.players[0].at.length);
      expect(ranking(g)[0]).toBe(g.winner);
    }
    expect(wrong).toEqual([]);
  });
  it('the thinking cat beats the silly monkey', () => {
    let wins = 0;
    for (let i = 0; i < 150; i++) {
      const r = createRng(i), s = [{ who: 'cat' as Guest, name: 'c', human: false }, { who: 'monkey' as Guest, name: 'm', human: false }];
      let g = newGame(s, { pieces: 4, surprises: true }, r);
      while (g.phase !== 'over') g = act(g, botAction(g, r), r).game;
      if (g.winner === 0) wins++;
    }
    expect(wins).toBeGreaterThan(95);
  });
  it('pays for everyone behind her, for bumps, and more in the long game', () => {
    const g = table([[HOME, HOME], [4, -1], [9, -1], [2, 3]], { winner: 0, phase: 'over' });
    g.players[0].bumps = 3; g.players[2].bumps = 30;
    expect([soloScore(g, 0), soloScore(g, 2), soloScore(g, 1)]).toEqual([330, 300, 0]);
  });
  it('a broken save is no game', () => {
    const g = newGame(seats(3), { pieces: 2, surprises: true }, rng);
    for (const bad of [null, '', '{}', '[]', 'null', JSON.stringify({ ...g, turn: 9 }), JSON.stringify({ ...g, phase: 'over' }), JSON.stringify({ ...g, goodies: [{ at: 99, kind: 'gift' }] }), JSON.stringify({ ...g, players: [{ ...g.players[0], at: [900, 0] }, ...g.players.slice(1)] })]) expect(unpack(bad)).toBeNull();
  });
});
