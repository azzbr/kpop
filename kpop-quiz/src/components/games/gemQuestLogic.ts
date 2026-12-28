// Gem Match's levels: goals, moves, stars and what is unlocked — pure. The board's own rules are in
// gemMatchLogic.ts, the levels in data/gemLevels.ts.
import type { Rng } from '../../games/engine/rng';
import { GEMS, createBoard, peek, play } from './gemMatchLogic';
import type { Board, Gem, Pos, Step } from './gemMatchLogic';
import { GEM_LEVELS } from '../../data/gemLevels';
import type { GemLevel } from '../../data/gemLevels';

export interface Goal { kind: Gem | 'frost' | 'key'; need: number; have: number }
export interface Quest { level: GemLevel; board: Board; goals: Goal[]; moves: number; allMoves: number; points: number }

/** Two more moves for every try that didn't work, up to six: nobody stays stuck. */
export const helpMoves = (failed: number) => Math.min(6, Math.max(0, failed) * 2);

export function startQuest(level: GemLevel, rng: Rng, failed = 0): Quest {
  const frost = level.frost?.map(row => [...row].map(Number));
  const goals: Goal[] = [
    ...GEMS.filter(g => level.goal.collect?.[g]).map((g): Goal => ({ kind: g, need: level.goal.collect![g]!, have: 0 })),
    ...(frost ? [{ kind: 'frost' as const, need: frost.flat().reduce((a, b) => a + b, 0), have: 0 }] : []),
    ...(level.goal.keys ? [{ kind: 'key' as const, need: level.goal.keys, have: 0 }] : []),
  ];
  const moves = level.moves + helpMoves(failed);
  return { level, board: createBoard(rng, { gems: level.gems, frost, keys: level.goal.keys, keyRow: level.keyRow }), goals, moves, allMoves: moves, points: 0 };
}

/** Plays a swap and uses up a move. The goals are counted step by step, with countStep(). */
export function questMove(q: Quest, from: Pos, to: Pos): Step[] | null {
  if (q.moves <= 0 || isWon(q)) return null;
  const steps = play(q.board, from, to);
  if (steps) q.moves--;
  return steps;
}

/** What one step did for the goals. Returns the goals that moved on. */
export function countStep(goals: Goal[], step: Step): Goal[] {
  const add = (kind: Goal['kind'], n: number) => {
    const g = goals.find(x => x.kind === kind);
    if (!g || !n || g.have >= g.need) return [];
    g.have = Math.min(g.need, g.have + n);
    return [g];
  };
  if (step.type === 'keys') return add('key', step.out.length);
  if (step.type !== 'clear') return [];
  return [...GEMS.flatMap(gem => add(gem, step.cleared.filter(c => c.cell.gem === gem).length)), ...add('frost', step.cracked.length)];
}

export const isWon = (q: { goals: Goal[] }) => q.goals.every(g => g.have >= g.need);

/** ⭐ for finishing, ⭐⭐ with a sixth of the level's own moves left, ⭐⭐⭐ with a third. */
export const starsFor = (level: GemLevel, movesLeft: number) => 1 + [1 / 6, 1 / 3].filter(p => movesLeft >= Math.max(1, Math.round(level.moves * p))).length;
export const movesForStars = (level: GemLevel, stars: 2 | 3) => Math.max(1, Math.round(level.moves * (stars === 2 ? 1 / 6 : 1 / 3)));

/** Score for the best-score list and the stars on the tile: world × 100 for each star. */
export const questScore = (level: GemLevel, stars: number) => level.world * 100 * stars;

export const isUnlocked = (index: number, stars: Record<string, number>) => index === 0 || (stars[GEM_LEVELS[index - 1]?.id] ?? 0) > 0;
export const nextLevel = (id: string): GemLevel | undefined => GEM_LEVELS[GEM_LEVELS.findIndex(l => l.id === id) + 1];

/** A pretend player for the tests and scripts/gemSim.ts: looks at `eyes` random moves and takes the best. */
export function pretendMove(q: Quest, moves: [Pos, Pos][], rng: Rng, eyes: number): [Pos, Pos] {
  const open = q.goals.filter(g => g.have < g.need), { grid, size } = q.board;
  const worth = ([a, b]: [Pos, Pos]) => {
    const step = peek(q.board, a, b);
    if (!step || step.type !== 'clear') return 0;
    let v = step.cleared.length * 0.2 + step.made.length * 2;
    for (const g of open) {
      if (g.kind === 'frost') v += step.cracked.length * 3;
      else if (g.kind === 'key') for (let c = 0; c < size; c++) for (let r = 0; r < size; r++) { if (grid[r][c].gem === 'key') v += step.cleared.filter(x => x.at[1] === c && x.at[0] > r).length * 2.5; }
      else v += step.cleared.filter(x => x.cell.gem === g.kind).length * 2;
    }
    return v;
  };
  const seen = Array.from({ length: Math.min(eyes, moves.length) }, () => moves[Math.floor(rng() * moves.length)]);
  return seen.map(m => ({ m, v: worth(m) })).sort((x, y) => y.v - x.v)[0].m;
}
