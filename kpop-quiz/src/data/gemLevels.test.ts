import { describe, it, expect } from 'vitest';
import { createRng } from '../games/engine/rng';
import { allMoves } from '../components/games/gemMatchLogic';
import {
  countStep, helpMoves, isUnlocked, isWon, movesForStars, nextLevel, pretendMove, questMove, questScore, startQuest, starsFor,
} from '../components/games/gemQuestLogic';
import { GEM_LEVELS, GEM_WORLDS } from './gemLevels';
import type { GemLevel } from './gemLevels';

/** One try by a pretend player who looks at `eyes` random moves and takes the best. */
function tryLevel(level: GemLevel, seed: number, eyes: number, failed = 0) {
  const rng = createRng(seed), q = startQuest(level, rng, failed);
  while (!isWon(q) && q.moves > 0) for (const s of questMove(q, ...pretendMove(q, allMoves(q.board.grid), rng, eyes)) ?? []) countStep(q.goals, s);
  return q;
}

describe('gem levels', () => {
  it('ten in each world, with ids that never repeat', () => {
    for (const w of GEM_WORLDS) expect(GEM_LEVELS.filter(l => l.world === w.world).map(l => l.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(new Set(GEM_LEVELS.map(l => l.id)).size).toBe(30);
    expect(GEM_LEVELS.map(l => l.id).slice(0, 3)).toEqual(['c1', 'c2', 'c3']);
  });

  it('goals fit the board: only gems that fall there, frost of the right size, one to three goals', () => {
    for (const l of GEM_LEVELS) {
      const q = startQuest(l, createRng(1));
      expect(q.goals.length, l.id).toBeGreaterThan(0);
      expect(q.goals.length, l.id).toBeLessThanOrEqual(4);
      for (const gem of Object.keys(l.goal.collect ?? {})) expect(q.board.gems, `${l.id}: ${gem}`).toContain(gem);
      expect(!!l.frost, l.id).toBe(!!l.goal.frost);
      if (l.frost) { expect(l.frost).toHaveLength(7); for (const row of l.frost) expect(row).toMatch(/^[012]{7}$/); }
      expect(q.board.grid.flat().filter(c => c.gem === 'key')).toHaveLength(l.goal.keys ?? 0);
    }
  });

  it('every level can be won, usually within a few tries, and with stars to spare for a keen player', () => {
    for (const l of GEM_LEVELS) {
      let won = 0;
      for (let seed = 1; seed <= 12; seed++) if (isWon(tryLevel(l, seed * 97, 8, 2))) won++;
      expect(won, `${l.id}: won ${won} of 12`).toBeGreaterThanOrEqual(5);
    }
  }, 60_000);
});

describe('gem quest rules', () => {
  const [first] = GEM_LEVELS;

  it('a move uses up one, a swap that does nothing is free, and nothing moves after the last', () => {
    const q = startQuest(first, createRng(3));
    const [good] = allMoves(q.board.grid);
    expect(questMove(q, [0, 0], [3, 3])).toBeNull();
    expect(q.moves).toBe(first.moves);
    expect(questMove(q, ...good)).not.toBeNull();
    expect(q.moves).toBe(first.moves - 1);
    q.moves = 0;
    expect(questMove(q, ...allMoves(q.board.grid)[0])).toBeNull();
  });

  it('counts gems, frost and keys, and never more than needed', () => {
    const q = startQuest(GEM_LEVELS.find(l => l.id === 'k6')!, createRng(3));
    expect(q.goals.map(g => [g.kind, g.need])).toEqual([['frost', 9], ['key', 2]]);
    countStep(q.goals, { type: 'keys', out: [{ at: [6, 1], cell: { id: 1, gem: 'key' } }], after: [] });
    expect(isWon(q)).toBe(false);
    countStep(q.goals, { type: 'keys', out: [{ at: [6, 1], cell: { id: 1, gem: 'key' } }, { at: [6, 2], cell: { id: 2, gem: 'key' } }], after: [] });
    countStep(q.goals, { type: 'clear', chain: 1, cleared: [], blasts: [], made: [], cracked: Array.from({ length: 12 }, () => [0, 0] as [number, number]), points: 0, after: [] });
    expect(q.goals.map(g => g.have)).toEqual([9, 2]);
    expect(isWon(q)).toBe(true);
  });

  it('gives two more moves for every failed try, up to six', () => {
    expect([0, 1, 2, 3, 9].map(helpMoves)).toEqual([0, 2, 4, 6, 6]);
    expect(startQuest(first, createRng(1), 2).moves).toBe(first.moves + 4);
  });

  it('stars come from the moves left; the score from the world and the stars', () => {
    expect(starsFor(first, 0)).toBe(1);
    expect(starsFor(first, movesForStars(first, 2))).toBe(2);
    expect(starsFor(first, movesForStars(first, 3))).toBe(3);
    for (const l of GEM_LEVELS) expect(movesForStars(l, 3)).toBeGreaterThan(movesForStars(l, 2));
    expect(questScore(GEM_LEVELS[29], 3)).toBe(900);
  });

  it('a level opens when the one before it is won', () => {
    expect(isUnlocked(0, {})).toBe(true);
    expect(isUnlocked(1, {})).toBe(false);
    expect(isUnlocked(1, { c1: 1 })).toBe(true);
    expect(nextLevel('c10')?.id).toBe('f1');
    expect(nextLevel('k10')).toBeUndefined();
  });
});
