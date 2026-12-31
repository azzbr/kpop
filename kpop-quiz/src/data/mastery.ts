// Mastery stars: 1–3 ⭐ per solo game, from the best score (no extra save data — existing best
// scores light up straight away). Thresholds are in each game's own finishRound units (see the
// score notes in each game's code). 2★ is about the daily-challenge target, 3★ is reachable in one
// great round and never above the game's maximum. These are first guesses: tune them after
// watching her play. A new solo game needs an entry here (data/mastery.test.ts checks).
import type { GameState } from '../store';
import { retiredStars } from './retiredGames';

export interface Mastery {
  /** Scores for 1★, 2★ and 3★. */
  stars: [number, number, number];
  /** Highest score one round can give, when the game has one. */
  max?: number;
  /** The screen, when the gameId isn't also the screen's GameState (e.g. Chess Academy's rooms). */
  screen?: GameState;
  /** false: never game of the week (e.g. a second score of the same tile). */
  weekly?: false;
}

/** Keyed by the gameId passed to GameShell (usually also the screen's GameState). */
export const MASTERY: Record<string, Mastery> = {
  paper_clash: { stars: [50, 100, 150], max: 1000 },
  snake_arena: { stars: [30, 60, 120] },
  tower_defense: { stars: [500, 1000, 1500], max: 1809 },
  // Rush Runner's 3D city (metres + 10 a coin). scripts/rushSim.ts: a player who misses one row in
  // four ends near 670, one in seven near 1,200, one in twelve near 2,500.
  rush_3d: { stars: [400, 1200, 2500], screen: 'kpop_rush' },
  // Its classic side-on version keeps its own stars, but the 3D one is the game of the week.
  kpop_rush: { stars: [500, 1500, 3000], weekly: false },
  ninja_slice: { stars: [100, 250, 600] },
  game_2048: { stars: [1000, 2000, 5000] },
  block_blast: { stars: [200, 500, 1000] },
  // Easy tops out at 300: 3★ needs Medium or Hard.
  mini_sudoku: { stars: [100, 250, 450], max: 700 },
  // Easy tops out at 300: 3★ needs a harder level.
  zip_game: { stars: [100, 250, 500], max: 900 },
  // The new puzzles score like Zip (Easy tops out at 300, Medium 500, Hard 700, never below 30 %):
  // 1★ = any finished puzzle (90 is a slow Easy solve; Picture Puzzles can halve it with hints),
  // 3★ = Medium very fast or Hard in about 2–3 minutes.
  picture_puzzle: { stars: [40, 250, 400], max: 700 },
  bridges: { stars: [90, 250, 400], max: 700 },
  light_up: { stars: [90, 250, 400], max: 700 },
  untangle: { stars: [90, 250, 400], max: 700 },
  sparkle_match: { stars: [400, 800, 1300] },
  // Gem Match's levels: world × 100 per star — 1★ any level, 2★ ⭐⭐⭐ in Frost Falls (or ⭐⭐ in Key
  // Castle), 3★ a Key Castle level with ⭐⭐⭐. The 60-second game is the one that can be game of the week.
  gem_quest: { stars: [100, 600, 900], max: 900, screen: 'sparkle_match', weekly: false },
  quiz_arena: { stars: [3000, 6000, 9000], max: 16500 },
  real_or_fake: { stars: [3, 7, 10], max: 15 },
  emoji_guess: { stars: [5, 8, 10], max: 10 },
  // Chess Academy: puzzle streak score = Σ puzzle rating / 10; bot game = 100 / 250 / 450 for a win
  // against Biscuit / Fox / Professor Hoot (draws 30 / 60 / 90, never a "win" star).
  chess_puzzles: { stars: [300, 800, 1500], screen: 'chess_academy' },
  chess_bot: { stars: [100, 250, 450], max: 450, screen: 'chess_academy', weekly: false },
  // Stack Lab heights in cm, from scripts/stackLabSim.ts: a wild round ≈ 40, a good one ≈ 80–150, a careful one 130+.
  stack_lab: { stars: [40, 100, 200] },
  // Pocket Golf: a course of six holes, 100 a hole in par (scripts/golfSim.ts: first tries ≈ 350, casual ≈ 570, good ≈ 750).
  pocket_golf: { stars: [300, 600, 850], max: 1200 },
  // Ludo against computers: 100 for everybody behind you + 10 a bump (at most 100), half more in a long game
  // (scripts/ludoSim.ts). A family game always counts 200.
  // Against the computer: 140 for all your balls + 100 / 200 / 320 for beating Rookie / Pro / Legend.
  billiards: { stars: [70, 240, 420], max: 460 },
  ludo: { stars: [100, 300, 450], max: 600 },
  // Cloud Café: the tips of one day (scripts/cafeSim.ts: first tries ≈ 250–440, casual ≈ 700, good ≈ 1,150).
  cloud_cafe: { stars: [250, 600, 1000] },
  // Word Garden: garden × 100 per star. 1★ any level, 2★ ⭐⭐⭐ in the Berry Patch, 3★ ⭐⭐⭐ in the Jungle.
  word_garden: { stars: [100, 600, 900], max: 1200 },
  // Robo Quest: world × 100 per star for each solved level — 1★ any level, 2★ ⭐⭐⭐ in the Factory
  // (or ⭐⭐ in Space), 3★ a perfect Space level.
  robo_quest: { stars: [100, 600, 900], max: 900 },
  // Flight Compass (the family's game): points for a whole run. A 10-city daily route: a first try
  // ≈ 300, a good one 700+, a sharp one 1,400+ (all Bullseyes ≈ 1,800). New flights run on until 3 misses.
  flight_compass: { stars: [300, 700, 1400] },
};

export const MASTERY_IDS = Object.keys(MASTERY);

/** 0–3 stars for a best score (0 for games without mastery stars). */
export function starsFor(gameId: string, best: number): number {
  const m = MASTERY[gameId];
  if (!m || !(best > 0)) return 0;
  return m.stars.filter(t => best >= t).length;
}

/** Score needed for the next star, or null at 3★ (or for games without stars). */
export function nextStarAt(gameId: string, best: number): number | null {
  const m = MASTERY[gameId];
  if (!m) return null;
  return m.stars[starsFor(gameId, best)] ?? null;
}

/** Score of the star already earned (0 before the first) — the start of the progress bar. */
export function prevStarAt(gameId: string, best: number): number {
  const m = MASTERY[gameId];
  const n = starsFor(gameId, best);
  return m && n > 0 ? m.stars[n - 1] : 0;
}

export function totalStars(highScores: Record<string, number>): { have: number; of: number } {
  const old = retiredStars(highScores);
  return {
    have: MASTERY_IDS.reduce((n, id) => n + starsFor(id, highScores[id] ?? 0), 0) + old,
    of: MASTERY_IDS.length * 3 + old,
  };
}

/** "⭐⭐☆" */
export const starString = (n: number) => '⭐'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
