import { describe, expect, it } from 'vitest';
import { mosaic, shapeOf, split } from './mosaic';
import type { Columns } from './mosaic';
import { hasArt } from './art';
import { INSIDE, TILES } from '../../components/home/tiles';

describe.each([2, 4, 6] as Columns[])('blocks in %i columns', columns => {
  it.each([false, true])('fill every row, without holes or overlaps, for 1 to 30 games (a room of their own: %s)', roomy => {
    for (let n = 1; n <= 30; n++) {
      const places = mosaic(n, columns, roomy);
      expect(places).toHaveLength(n);
      const taken = new Set<string>();
      for (const p of places) for (let x = 0; x < p.w; x++) for (let y = 0; y < p.h; y++) {
        expect(p.c + x, `${n} games`).toBeLessThan(columns);
        const cell = `${p.c + x},${p.r + y}`;
        expect(taken.has(cell), `${n} games: ${cell} is used twice`).toBe(false);
        taken.add(cell);
      }
      const rows = Math.max(...places.map(p => p.r + p.h));
      expect(taken.size, `${n} games leave a hole`).toBe(rows * columns);
    }
  });
  it('are in reading order, and never all the same size', () => {
    for (let n = 3; n <= 30; n++) {
      const places = mosaic(n, columns);
      for (let i = 1; i < n; i++) expect(places[i].r > places[i - 1].r || (places[i].r === places[i - 1].r && places[i].c > places[i - 1].c), `${n} games, block ${i}`).toBe(true);
      if (n > 3) expect(new Set(places.map(shapeOf)).size, `${n} games`).toBeGreaterThan(1);
    }
  });
});

it('shares the games out evenly', () => {
  expect(split(15, 5)).toEqual([5, 5, 5]);
  expect(split(7, 5)).toEqual([4, 3]);
  expect(split(20, 8)).toEqual([7, 7, 6]);
  expect(split(1, 8)).toEqual([1]);
});

it('has a drawing and a colour for every game', () => {
  expect([...TILES, ...INSIDE].map(t => t.id).filter(id => !hasArt(id))).toEqual([]);
});
