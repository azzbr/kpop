import { describe, it, expect } from 'vitest';
import { GARDEN_LEVELS } from '../../data/wordGarden';
import { isRude } from '../../online/rudeWords';
import { JAR, LEVELS, PER_GARDEN, GARDENS, cellsOf, gardenOf, hint, isDone, isOpen, isWord, nextOpen, plant, scoreFor, starsFor, tryWord } from './wordGardenLogic';

describe('the 48 levels', () => {
  it('four gardens of twelve, every wheel once', () => {
    expect(LEVELS).toBe(GARDENS.length * PER_GARDEN);
    expect(new Set(GARDEN_LEVELS.map(l => l.wheel)).size).toBe(LEVELS);
    expect(GARDEN_LEVELS.every(l => l.wheel.length === 5 || l.wheel.length === 6)).toBe(true);
  });
  it.each(GARDEN_LEVELS.map((l, i) => [i + 1, l] as const))('level %i: real, kind words from the wheel that cross neatly', (n, l) => {
    const g = plant(n);
    expect(new Set(l.words.map(w => w[0])).size).toBe(l.words.length);
    expect(l.words.map(w => w[0])).toContain(l.wheel);
    const at = new Map<string, string>();
    for (const [word, x, y, down] of l.words) {
      expect(isWord(word), word).toBe(true);
      expect(isRude(word), word).toBe(false);
      expect(word.length).toBeGreaterThanOrEqual(3);
      const left = [...l.wheel];
      for (const c of word) { const k = left.indexOf(c); expect(k, `${word} from ${l.wheel}`).toBeGreaterThanOrEqual(0); left.splice(k, 1); }
      [...word].forEach((c, k) => { const key = `${x + (down ? 0 : k)},${y + (down ? k : 0)}`; expect(at.get(key) ?? c).toBe(c); at.set(key, c); });
      // Nothing touches the ends of a word.
      expect(at.has(`${x - (down ? 0 : 1)},${y - (down ? 1 : 0)}`)).toBe(false);
    }
    expect(g.cells.size).toBe(at.size);
    expect(g.w).toBeLessThanOrEqual(9);
    expect(g.h).toBeLessThanOrEqual(9);
    // Every run of two or more squares is one of the words.
    const words = new Set(l.words.map(w => w[0]));
    for (const down of [false, true]) for (let a = 0; a < 9; a++) { let run = ''; for (let b = 0; b <= 9; b++) { const c = at.get(down ? `${a},${b}` : `${b},${a}`); if (c) run += c; else { if (run.length > 1) expect(words.has(run), run).toBe(true); run = ''; } } }
  });
});

describe('playing a level', () => {
  it('finds words, says when one was there already, counts extra words and shrugs at the rest', () => {
    const g = plant(1), [word] = g.level.words[0];
    expect(tryWord(g, word)).toMatchObject({ kind: 'found', index: 0 });
    expect(tryWord(g, word)).toEqual({ kind: 'again', index: 0 });
    expect(tryWord(g, 'he')).toEqual({ kind: 'short' });
    expect(tryWord(g, 'zzz')).toEqual({ kind: 'no' });
    expect(tryWord(g, 'hat')).toEqual({ kind: 'extra' });
    expect(tryWord(g, 'hat')).toEqual({ kind: 'extraAgain' });
    expect(cellsOf(g, 0).every(k => g.open.has(k))).toBe(true);
  });
  it('hints open letters of the shortest word; enough of them finish the level', () => {
    const g = plant(7);
    expect(hint(g, true)).not.toBeNull();
    expect(g.hints).toBe(0);
    let n = 0;
    while (!isDone(g)) { expect(hint(g)).not.toBeNull(); n++; }
    expect(g.open.size).toBe(g.cells.size);
    expect(g.hints).toBe(n);
    expect(hint(g)).toBeNull();
  });
  it('every level can be finished with its words', () => {
    for (let n = 1; n <= LEVELS; n++) { const g = plant(n); for (const [w] of g.level.words) tryWord(g, w); expect(isDone(g)).toBe(true); expect(g.extra.size).toBe(0); }
  });
});

describe('stars and gardens', () => {
  it('stars, scores and which levels are open', () => {
    expect([0, 1, 2, 3, 9].map(starsFor)).toEqual([3, 2, 2, 1, 1]);
    expect([scoreFor(1, 1), scoreFor(12, 3), scoreFor(13, 3), scoreFor(48, 3)]).toEqual([100, 300, 600, 1200]);
    expect([1, 12, 13, 48].map(gardenOf)).toEqual([1, 1, 2, 4]);
    expect(isOpen(1, {})).toBe(true);
    expect(isOpen(2, {})).toBe(false);
    expect(isOpen(2, { 1: 1 })).toBe(true);
    const eight = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, 1]));
    expect(isOpen(13, eight)).toBe(true);
    expect(isOpen(13, { ...eight, 8: 0 })).toBe(false);
    expect(nextOpen({ 1: 3, 2: 1 })).toBe(3);
    expect(JAR).toBe(5);
  });
});
