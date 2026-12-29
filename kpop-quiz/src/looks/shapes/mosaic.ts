// The rhythm of the blocks: large, wide, tall and small ones that together always fill the row, for any
// number of games. A "brick" is one such group; a longer list is a pile of bricks, never the same twice in
// a row. No React here, so mosaic.test.ts can prove there is no hole and no overlap.

/** Where a block sits: column, row, columns wide, rows high (from 0). */
export interface Place { c: number; r: number; w: number; h: number }
export type Shape = 'small' | 'wide' | 'tall' | 'big';
export type Columns = 2 | 4 | 6;

type Brick = [c: number, r: number, w: number, h: number][];

// Each list: the bricks for that many games, in the order they take turns. In reading order, so the
// order on the page is the order for the keyboard and for screen readers.
const BRICKS: Record<Columns, Record<number, Brick[]>> = {
  2: {
    1: [[[0, 0, 2, 1]]],
    2: [[[0, 0, 1, 1], [1, 0, 1, 1]], [[0, 0, 2, 1], [0, 1, 2, 1]]],
    3: [[[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1]], [[0, 0, 1, 2], [1, 0, 1, 1], [1, 1, 1, 1]], [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 2, 1]], [[0, 0, 1, 1], [1, 0, 1, 2], [0, 1, 1, 1]]],
  },
  4: {
    1: [[[0, 0, 4, 1]]],
    2: [[[0, 0, 2, 1], [2, 0, 2, 1]]],
    3: [[[0, 0, 2, 2], [2, 0, 2, 1], [2, 1, 2, 1]], [[0, 0, 2, 1], [2, 0, 2, 2], [0, 1, 2, 1]]],
    4: [[[0, 0, 2, 2], [2, 0, 2, 1], [2, 1, 1, 1], [3, 1, 1, 1]], [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 2, 2], [0, 1, 2, 1]]],
    5: [[[0, 0, 2, 2], [2, 0, 1, 1], [3, 0, 1, 1], [2, 1, 1, 1], [3, 1, 1, 1]], [[0, 0, 2, 1], [2, 0, 1, 1], [3, 0, 1, 2], [0, 1, 1, 1], [1, 1, 2, 1]], [[0, 0, 1, 2], [1, 0, 2, 1], [3, 0, 1, 1], [1, 1, 1, 1], [2, 1, 2, 1]]],
  },
  6: {
    1: [[[0, 0, 6, 1]]],
    2: [[[0, 0, 3, 1], [3, 0, 3, 1]]],
    3: [[[0, 0, 2, 1], [2, 0, 2, 1], [4, 0, 2, 1]]],
    4: [[[0, 0, 2, 1], [2, 0, 1, 1], [3, 0, 1, 1], [4, 0, 2, 1]]],
    5: [[[0, 0, 2, 2], [2, 0, 2, 1], [4, 0, 2, 1], [2, 1, 2, 1], [4, 1, 2, 1]]],
    6: [[[0, 0, 2, 2], [2, 0, 1, 1], [3, 0, 1, 1], [4, 0, 2, 1], [2, 1, 2, 1], [4, 1, 2, 1]], [[0, 0, 2, 1], [2, 0, 2, 1], [4, 0, 2, 2], [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 2, 1]]],
    7: [[[0, 0, 2, 2], [2, 0, 1, 1], [3, 0, 2, 1], [5, 0, 1, 1], [2, 1, 2, 1], [4, 1, 1, 1], [5, 1, 1, 1]], [[0, 0, 1, 1], [1, 0, 2, 1], [3, 0, 1, 1], [4, 0, 2, 2], [0, 1, 2, 1], [2, 1, 1, 1], [3, 1, 1, 1]]],
    8: [[[0, 0, 2, 2], [2, 0, 1, 1], [3, 0, 1, 1], [4, 0, 1, 1], [5, 0, 1, 1], [2, 1, 1, 1], [3, 1, 1, 1], [4, 1, 2, 1]], [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 2, 2], [4, 0, 1, 1], [5, 0, 1, 1], [0, 1, 2, 1], [4, 1, 1, 1], [5, 1, 1, 1]]],
  },
};

/** How many games go into each brick: as even as possible, the fuller ones first. */
export function split(n: number, most: number): number[] {
  const piles = Math.ceil(n / most);
  return Array.from({ length: piles }, (_, i) => Math.floor(n / piles) + (i < n % piles ? 1 : 0));
}

/** Two games with a whole room for themselves: one under the other, side by side when the screen is wide. */
const PAIR: Record<Columns, Brick> = { 2: [[0, 0, 2, 1], [0, 1, 2, 1]], 4: [[0, 0, 4, 1], [0, 1, 4, 1]], 6: [[0, 0, 3, 1], [3, 0, 3, 1]] };

export function mosaic(n: number, columns: Columns, roomy = false): Place[] {
  if (roomy && n === 2) return PAIR[columns].map(([c, r, w, h]) => ({ c, r, w, h }));
  const bricks = BRICKS[columns], turn: Record<number, number> = {};
  const out: Place[] = [];
  let row = 0;
  for (const size of split(n, Math.max(...Object.keys(bricks).map(Number)))) {
    const kinds = bricks[size], brick = kinds[(turn[size] = (turn[size] ?? -1) + 1) % kinds.length];
    for (const [c, r, w, h] of brick) out.push({ c, r: row + r, w, h });
    row += Math.max(...brick.map(([, r, , h]) => r + h));
  }
  return out;
}

export const shapeOf = (p: Place): Shape => (p.w > 1 ? (p.h > 1 ? 'big' : 'wide') : p.h > 1 ? 'tall' : 'small');
export const areaOf = (p: Place) => `${p.r + 1} / ${p.c + 1} / span ${p.h} / span ${p.w}`;
