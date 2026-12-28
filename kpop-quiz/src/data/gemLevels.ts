// 💎 Gem Match's levels. Every try gets a new random board, so a level is never "the unlucky one";
// the moves were set by a pretend player (npx tsx scripts/gemSim.ts) and data/gemLevels.test.ts
// checks that each level can be won. Level ids are saved — never rename them.
import type { Gem } from '../components/games/gemMatchLogic';

export interface GemGoal { collect?: Partial<Record<Gem, number>>; frost?: true; keys?: number }
export interface GemLevel {
  id: string; world: 1 | 2 | 3; n: number;
  /** Kinds of gems on the board: fewer means more and longer chains. */
  gems: 4 | 5 | 6;
  moves: number;
  goal: GemGoal;
  /** Frost, row by row: a digit is the number of layers. */
  frost?: string[];
  /** The row the keys start in (0 = top). */
  keyRow?: number;
}

export const GEM_WORLDS = [
  { world: 1, name: 'Crystal Cave', intro: 'Collect gems' },
  { world: 2, name: 'Frost Falls', intro: 'Melt all the frost' },
  { world: 3, name: 'Key Castle', intro: 'Bring down the keys' },
] as const;

const level = (world: 1 | 2 | 3, n: number, gems: 4 | 5 | 6, moves: number, goal: GemGoal, more: Pick<GemLevel, 'frost' | 'keyRow'> = {}): GemLevel =>
  ({ id: `${'cfk'[world - 1]}${n}`, world, n, gems, moves, goal, ...more });

const F = {
  puddle: ['0000000', '0000000', '0011100', '0011100', '0011100', '0000000', '0000000'],
  cross: ['0001000', '0001000', '0001000', '1111111', '0001000', '0001000', '0001000'],
  corners: ['1100011', '1000001', '0000000', '0000000', '0000000', '0100010', '1100011'],
  ring: ['0000000', '0111110', '0100010', '0100010', '0100010', '0111110', '0000000'],
  stripes: ['1111111', '0000000', '0000000', '1111111', '0000000', '0000000', '1111111'],
  heart: ['0110110', '1111111', '1111111', '1111111', '0111110', '0011100', '0001000'],
  floor: ['0000000', '0000000', '0000000', '0000000', '1111111', '1111111', '1111111'],
  deep: ['0000000', '0000000', '0022200', '0022200', '0022200', '0000000', '0000000'],
  checks: ['1010101', '0101010', '1010101', '0101010', '1010101', '0101010', '1010101'],
  lake: ['0000000', '0222220', '0222220', '0222220', '0222220', '0111110', '0000000'],
};

export const GEM_LEVELS: GemLevel[] = [
  level(1, 1, 5, 10, { collect: { ruby: 9 } }),
  level(1, 2, 5, 11, { collect: { sapphire: 10, topaz: 10 } }),
  level(1, 3, 5, 13, { collect: { emerald: 16 } }),
  level(1, 4, 5, 13, { collect: { ruby: 14, amber: 14 } }),
  level(1, 5, 5, 13, { collect: { ruby: 12, topaz: 12, sapphire: 12 } }),
  level(1, 6, 6, 16, { collect: { amethyst: 14 } }),
  level(1, 7, 6, 20, { collect: { emerald: 14, sapphire: 14 } }),
  level(1, 8, 6, 18, { collect: { amber: 12, topaz: 12, amethyst: 12 } }),
  level(1, 9, 6, 24, { collect: { ruby: 22 } }),
  level(1, 10, 6, 19, { collect: { ruby: 12, amber: 12, topaz: 12, emerald: 12 } }),

  level(2, 1, 5, 11, { frost: true }, { frost: F.puddle }),
  level(2, 2, 5, 18, { frost: true }, { frost: F.cross }),
  level(2, 3, 5, 18, { frost: true }, { frost: F.ring }),
  level(2, 4, 5, 25, { frost: true }, { frost: F.stripes }),
  level(2, 5, 5, 28, { frost: true }, { frost: F.floor }),
  level(2, 6, 5, 26, { frost: true }, { frost: F.corners }),
  level(2, 7, 5, 16, { frost: true }, { frost: F.deep }),
  level(2, 8, 5, 29, { frost: true }, { frost: F.checks }),
  level(2, 9, 5, 25, { frost: true }, { frost: F.heart }),
  level(2, 10, 5, 28, { frost: true }, { frost: F.lake }),

  level(3, 1, 4, 10, { keys: 1 }, { keyRow: 2 }),
  level(3, 2, 4, 13, { keys: 2 }, { keyRow: 2 }),
  level(3, 3, 5, 22, { keys: 1, collect: { topaz: 14 } }, { keyRow: 2 }),
  level(3, 4, 4, 14, { keys: 2 }),
  level(3, 5, 4, 16, { keys: 3 }),
  level(3, 6, 4, 15, { keys: 2, frost: true }, { frost: F.puddle }),
  level(3, 7, 5, 28, { keys: 2, collect: { sapphire: 16, ruby: 16 } }, { keyRow: 2 }),
  level(3, 8, 4, 18, { keys: 2, frost: true }, { frost: F.cross }),
  level(3, 9, 4, 18, { keys: 4 }),
  level(3, 10, 4, 22, { keys: 3, frost: true }, { frost: F.lake }),
];
