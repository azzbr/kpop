import { describe, it, expect } from 'vitest';
import { createRng } from '../../games/engine/rng';
import { GEMS, SIZE, allMoves, createBoard, findRuns, isAdjacent, isMove, play, settle, shuffle, swipeTarget } from './gemMatchLogic';
import type { Board, Cell, Gem, Pos, Power, Step } from './gemMatchLogic';

const LETTER: Record<string, Gem> = { R: 'ruby', A: 'amber', T: 'topaz', E: 'emerald', S: 'sapphire', M: 'amethyst' };
const back = Object.fromEntries(Object.entries(LETTER).map(([l, g]) => [g, l]));
const POWER: Record<string, Power> = { '+': 'beam', '*': 'burst' };

/** A board from letters: R A T E S M, k = key, w = rainbow; + or * after a letter = beam or burst. */
function boardOf(rows: string[], seed = 1): Board {
  let id = 1000;
  const grid = rows.map(row => (row.match(/[A-Zkw][+*]?/g) ?? []).map((t): Cell => {
    if (t[0] === 'k') return { id: id++, gem: 'key' };
    if (t[0] === 'w') return { id: id++, gem: 'rainbow', power: 'rainbow' };
    return { id: id++, gem: LETTER[t[0]], ...(t[1] ? { power: POWER[t[1]] } : {}) };
  }));
  return { size: rows.length, gems: GEMS, grid, frost: rows.map(() => rows.map(() => 0)), rng: createRng(seed), nextId: 1 };
}
const text = (g: Cell[][]) => g.map(r => r.map(c => (c.gem === 'key' ? 'k' : c.gem === 'rainbow' ? 'w' : back[c.gem])).join(''));
const clears = (steps: Step[] | null) => (steps ?? []).filter(s => s.type === 'clear');

describe('gem match boards', () => {
  it('a fresh board has no matches and at least one move, with 4, 5 or 6 kinds of gems', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const b = createBoard(createRng(seed), { gems: 4 + (seed % 3), keys: seed % 4 });
      expect(b.grid.length).toBe(SIZE);
      expect(findRuns(b.grid)).toEqual([]);
      expect(allMoves(b.grid).length).toBeGreaterThan(0);
      expect(b.grid.flat().filter(c => c.gem === 'key')).toHaveLength(seed % 4);
      expect(b.grid.slice(2).flat().some(c => c.gem === 'key')).toBe(false);
    }
  });

  it('a shuffle keeps the same gems, leaves keys and power gems in place, and gives a move', () => {
    const b = createBoard(createRng(4), { keys: 2 });
    b.grid[3][3] = { ...b.grid[3][3], power: 'beam' };
    const before = b.grid;
    shuffle(b);
    expect(b.grid.flat().map(c => c.id).sort()).toEqual(before.flat().map(c => c.id).sort());
    expect(findRuns(b.grid)).toEqual([]);
    expect(allMoves(b.grid).length).toBeGreaterThan(0);
    before.forEach((row, r) => row.forEach((c, i) => { if (c.gem === 'key' || c.power) expect(b.grid[r][i]).toBe(c); }));
  });

  it('a board with no moves shuffles itself', () => {
    const b = boardOf(['RAT', 'ATR', 'TRA']);
    expect(allMoves(b.grid)).toEqual([]);
    const steps = settle(b);
    expect(steps[0].type).toBe('shuffle');
    expect(allMoves(b.grid).length).toBeGreaterThan(0);
  });
});

describe('moves', () => {
  it('a swap needs neighbours and a line; rainbows and two power gems always work; keys only for a line', () => {
    const b = boardOf(['RRAE', 'AERS', 'TwkM', 'S+M*ET']);
    expect(isMove(b.grid, [0, 2], [1, 2])).toBe(true); // R comes up: RRR
    expect(isMove(b.grid, [0, 0], [0, 1])).toBe(false);
    expect(isMove(b.grid, [0, 0], [2, 0])).toBe(false);
    expect(isMove(b.grid, [2, 1], [2, 0])).toBe(true); // rainbow + topaz
    expect(isMove(b.grid, [2, 1], [2, 2])).toBe(false); // rainbow + key
    expect(isMove(b.grid, [3, 0], [3, 1])).toBe(true); // beam + burst
    expect(isMove(b.grid, [0, 0], [-1, 0])).toBe(false);
  });

  it('is null and changes nothing when the swap is no move', () => {
    const b = createBoard(createRng(2));
    const all = allMoves(b.grid).map(m => JSON.stringify(m));
    const bad: [Pos, Pos] = ([[0, 0], [0, 1], [1, 0], [2, 2], [3, 3], [4, 4]] as Pos[]).map((p): [Pos, Pos] => [p, [p[0], p[1] + 1]]).find(m => !all.includes(JSON.stringify(m)))!;
    const before = b.grid;
    expect(play(b, ...bad)).toBeNull();
    expect(b.grid).toBe(before);
  });
});

describe('clearing', () => {
  it('a line of 3 scores 10 a gem, the gems above fall and new ones drop in', () => {
    const b = boardOf(['ATE', 'SMA', 'RRR']);
    const [s] = settle(b);
    expect(s).toMatchObject({ type: 'clear', chain: 1, points: 30, made: [], blasts: [] });
    if (s.type !== 'clear') return;
    expect(text(s.after)[2]).toBe('SMA');
    expect(text(s.after)[1]).toBe('ATE');
  });

  it('a line of 4 leaves a beam at the moved gem, a corner a burst, a line of 5 a rainbow', () => {
    const four = boardOf(['ATEST', 'RRART', 'TARES', 'MSTAM', 'SMSTA']);
    const s4 = play(four, [2, 2], [1, 2])![0];
    expect(s4.type === 'clear' && s4.made).toMatchObject([{ at: [1, 2], cell: { gem: 'ruby', power: 'beam' } }]);
    expect(s4.type === 'clear' && s4.points).toBe(40 + 25);

    const corner = boardOf(['RATES', 'RTEST', 'ARRTM', 'RSMAT', 'TMSMA']);
    const sc = play(corner, [3, 0], [2, 0])![0];
    expect(sc.type === 'clear' && sc.made).toMatchObject([{ at: [2, 0], cell: { gem: 'ruby', power: 'burst' } }]);
    expect(sc.type === 'clear' && sc.points).toBe(50 + 40);

    const five = boardOf(['ATEST', 'RRARR', 'TARES', 'MSTAM', 'SMSTA']);
    const s5 = play(five, [2, 2], [1, 2])![0];
    expect(s5.type === 'clear' && s5.made).toMatchObject([{ at: [1, 2], cell: { gem: 'rainbow', power: 'rainbow' } }]);
  });

  it('a beam takes its row and column, a burst a diamond, and they set each other off', () => {
    const b = boardOf(['ATESTAE', 'TESTAES', 'RRR+ATM*S', 'SMATEAT', 'TESAMTE', 'ESTMATS', 'STAESMT']);
    const s = settle(b)[0];
    if (s.type !== 'clear') throw new Error('expected a clear');
    expect(s.blasts.map(x => x.kind)).toEqual(['beam', 'burst']);
    const at = new Set(s.cleared.map(c => c.at.join()));
    for (let i = 0; i < 7; i++) { expect(at.has(`2,${i}`)).toBe(true); expect(at.has(`${i},2`)).toBe(true); }
    expect(at.has('0,5')).toBe(true);
    expect(at.has('4,5')).toBe(true);
    expect(at.has('3,6')).toBe(true);
    expect(at.has('4,6')).toBe(false);
  });

  it('a rainbow takes the colour it is swapped with; two rainbows take everything but keys', () => {
    const b = boardOf(['RATE', 'wRSM', 'TARS', 'MEAT']);
    const s = play(b, [1, 0], [1, 1])![0];
    expect(s.type === 'clear' && s.cleared.map(c => c.cell.gem).sort()).toEqual(['rainbow', 'ruby', 'ruby', 'ruby']);
    const two = boardOf(['RATE', 'wwSM', 'TkRS', 'MEAT']);
    const all = play(two, [1, 0], [1, 1])![0];
    expect(all.type === 'clear' && all.cleared).toHaveLength(15);
    expect(all.type === 'clear' && all.after[3][1].gem).toBe('key');
  });

  it('frost loses one layer for each gem cleared on it, once a step', () => {
    const b = boardOf(['ATE', 'SMA', 'RRR']);
    b.frost[2] = [1, 2, 0];
    const s = settle(b)[0];
    expect(s.type === 'clear' && s.cracked).toEqual([[2, 0], [2, 1]]);
    expect(b.frost[2].slice(0, 2)).toEqual([0, 1]);
  });

  it('a key falls, is never cleared, and leaves at the bottom', () => {
    const b = boardOf(['AkE', 'SMA', 'RRR']);
    const steps = settle(b);
    expect(steps[0].type === 'clear' && text(steps[0].after)[1][1]).toBe('k');
    const low = boardOf(['ATE', 'SMA', 'TkR']);
    const out = settle(low)[0];
    expect(out).toMatchObject({ type: 'keys', out: [{ at: [2, 1] }] });
    expect(low.grid.flat().some(c => c.gem === 'key')).toBe(false);
  });

  it('cascades pay more each time, and every move ends on a quiet board with a move left', () => {
    let deepest = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const b = createBoard(createRng(seed), { gems: 5, keys: seed % 3 });
      for (let i = 0; i < 25; i++) {
        const moves = allMoves(b.grid);
        const steps = play(b, ...moves[Math.floor(b.rng() * moves.length)])!;
        clears(steps).forEach((s, k) => { if (s.type === 'clear') expect(s.chain).toBe(k + 1); });
        deepest = Math.max(deepest, clears(steps).length);
        expect(findRuns(b.grid)).toEqual([]);
        expect(allMoves(b.grid).length).toBeGreaterThan(0);
        expect(new Set(b.grid.flat().map(c => c.id)).size).toBe(SIZE * SIZE);
        expect(b.grid[SIZE - 1].some(c => c.gem === 'key')).toBe(false);
      }
    }
    expect(deepest).toBeGreaterThan(3);
  });
});

describe('input', () => {
  it('knows neighbours', () => {
    expect(isAdjacent([1, 1], [1, 2])).toBe(true);
    expect(isAdjacent([1, 1], [2, 2])).toBe(false);
  });
  it('turns a swipe into a neighbour, inside the board only', () => {
    expect(swipeTarget([3, 3], 40, 5, 20)).toEqual([3, 4]);
    expect(swipeTarget([3, 3], -5, -40, 20)).toEqual([2, 3]);
    expect(swipeTarget([3, 3], 10, 5, 20)).toBeNull();
    expect(swipeTarget([0, 0], -40, 0, 20)).toBeNull();
  });
});
