// The blocks of the street. Each part of the home page (Arcade, Puzzles…) is a block with its own walls,
// paving, awnings and lanterns, so walking down feels like coming round a corner each time.
import type { CSSProperties } from 'react';
import type { Category } from '../../../components/home/tiles';
import type { LanternColour } from '../art/Lantern';
import { awning, bulbs, bunting, cobbles, jigsaw, roofs, skyline, snowCap, starfield } from '../art/scenery';
import type { AwningCut, Block } from '../art/scenery';
import { N } from '../art/draw';

export interface BlockLook {
  /** On the sign over the street, and on the signpost. */
  sign: string; short: string;
  outline: Block; wall: string; ground: string; paving: string;
  stripes: [string, string]; cut: AwningCut;
  lanterns: LanternColour[]; shape: 'round' | 'tall' | 'cube';
  /** How many stalls stand side by side: on an iPad upright, sideways, and a phone. */
  cols: [number, number, number];
}

export const BLOCKS: Record<Category, BlockLook> = {
  arcade: { sign: 'Arcade Alley', short: 'Arcade', outline: 'alley', wall: '#2b2059', ground: '#3b2a63', paving: '#5b4a8c', stripes: [N.red, N.cream], cut: 'round', lanterns: ['coral', 'gold', 'coral'], shape: 'round', cols: [3, 3, 2] },
  puzzle: { sign: 'Puzzle Lane', short: 'Puzzles', outline: 'lane', wall: '#1b2c66', ground: '#243b78', paving: '#33509a', stripes: [N.mint, N.cream], cut: 'point', lanterns: ['mint', 'blue', 'gold'], shape: 'cube', cols: [3, 5, 2] },
  quiz: { sign: 'Quiz Corner', short: 'Quiz', outline: 'corner', wall: '#3a2360', ground: '#4b2f6b', paving: '#69499a', stripes: [N.lamp, '#8a3b6b'], cut: 'tab', lanterns: ['gold', 'pink', 'gold'], shape: 'tall', cols: [2, 2, 1] },
  party: { sign: 'Party Square', short: 'Party', outline: 'square', wall: '#4b1f55', ground: '#612a5e', paving: '#87458a', stripes: [N.pink, N.cream], cut: 'wave', lanterns: ['pink', 'mint', 'gold'], shape: 'round', cols: [2, 4, 2] },
  create: { sign: 'Craft Corner', short: 'Create', outline: 'craft', wall: '#16404f', ground: '#1f5562', paving: '#33788a', stripes: ['#5b8dff', N.cream], cut: 'round', lanterns: ['blue', 'coral', 'mint'], shape: 'tall', cols: [2, 2, 1] },
  me: { sign: 'My Stuff', short: 'My stuff', outline: 'home', wall: '#2a2566', ground: '#38317a', paving: '#554b9e', stripes: ['#8f6be8', N.cream], cut: 'tab', lanterns: ['gold', 'pink', 'mint'], shape: 'round', cols: [2, 4, 2] },
  teacher: { sign: 'Classroom', short: 'Classroom', outline: 'school', wall: '#1d4038', ground: '#27564a', paving: '#3f7d6c', stripes: [N.leaf, N.cream], cut: 'round', lanterns: ['gold', 'mint', 'gold'], shape: 'cube', cols: [2, 4, 2] },
};

const css = (o: Record<string, string | number>) => o as CSSProperties;
/** Tiles every page of this look shares. */
export const PAGE_TILES = css({ '--sky-line': skyline(), '--stars': starfield(), '--snow': snowCap(), '--bulbs': bulbs(), '--flags': bunting(), '--cobbles': cobbles('#5b4a8c'), '--awn': awning(N.red, N.cream) });

const made = new Map<Category, CSSProperties>();
export function blockStyle(id: Category): CSSProperties {
  let s = made.get(id);
  if (!s) {
    const b = BLOCKS[id];
    s = css({
      '--roofs': roofs(b.outline, b.wall), '--wall': b.wall, '--ground': b.ground, '--awn': awning(b.stripes[0], b.stripes[1], b.cut), '--stripe': b.stripes[0],
      '--paving': id === 'puzzle' ? jigsaw(b.paving) : cobbles(b.paving), '--c-ipad': b.cols[0], '--c-wide': b.cols[1], '--c-phone': b.cols[2],
    });
    made.set(id, s);
  }
  return s;
}
/** The awnings of the first row take turns: mint, gold, pink, blue. */
export const ROW_AWNINGS = [awning(N.mint, N.cream), awning(N.lamp, '#fff7e2'), awning(N.pink, N.cream), awning('#5b8dff', N.cream)];
