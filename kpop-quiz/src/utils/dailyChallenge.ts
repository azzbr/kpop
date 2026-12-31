import type { GameState } from '../store';
import { localDateKey } from './dates';

export interface DailyChallenge {
  /** Score key passed to finishRound. */
  gameId: string;
  /** Screen to open from the challenge card. */
  screen: GameState;
  icon: string;
  label: string;
  /** finishRound score needed (same units the game submits). */
  target: number;
  /**
   * First local date this challenge can come up. Each date picks from the challenges live that day,
   * so a new one (added with tomorrow's date) never changes today's or an earlier day's challenge.
   */
  since?: string;
}

// Targets are in each game's finishRound units (e.g. Paper Clash submits % × 10).
const CHALLENGES: DailyChallenge[] = [
  { gameId: 'paper_clash', screen: 'paper_clash', icon: '🗺️', label: 'Own 10% of the map in Paper Clash', target: 100 },
  { gameId: 'snake_arena', screen: 'snake_arena', icon: '🐍', label: 'Grow to length 60 in Snake Arena', target: 60 },
  { gameId: 'game_2048', screen: 'game_2048', icon: '🔢', label: 'Score 2,000 in 2048', target: 2000 },
  { gameId: 'block_blast', screen: 'block_blast', icon: '🧱', label: 'Score 500 in Cube Crunch', target: 500 },
  { gameId: 'word_guess', screen: 'word_guess', icon: '🟩', label: 'Solve a Word Guess', target: 1 },
  { gameId: 'quiz_arena', screen: 'quiz_arena', icon: '❓', label: 'Score 6,000 in Quiz Arena', target: 6000 },
  { gameId: 'real_or_fake', screen: 'real_or_fake', icon: '🤔', label: 'Get a streak of 7 in Real or Fake', target: 7 },
  { gameId: 'emoji_guess', screen: 'emoji_guess', icon: '🕵️', label: 'Get 8 right in Emoji Guess', target: 8 },
  { gameId: 'ninja_slice', screen: 'ninja_slice', icon: '🥷', label: 'Score 150 in Ninja Slice', target: 150 },
  { gameId: 'sparkle_match', screen: 'sparkle_match', icon: '💎', label: 'Score 800 in 60 seconds of Gem Match', target: 800 },
  { gameId: 'mini_sudoku', screen: 'mini_sudoku', icon: '🔢', label: 'Score 300 in Mini Sudoku', target: 300 },
  { gameId: 'flight_compass', screen: 'flight_compass', icon: '✈️', label: 'Score 700 in Flight Compass', target: 700, since: '2026-11-19' },
  { gameId: 'rush_3d', screen: 'kpop_rush', icon: '🏃', label: 'Score 1,000 in Rush Runner', target: 1000, since: '2026-12-29' },
  { gameId: 'stack_lab', screen: 'stack_lab', icon: '🏗️', label: 'Build a 100 cm tower in Stack Lab', target: 100, since: '2026-12-29' },
  { gameId: 'picture_puzzle', screen: 'picture_puzzle', icon: '🖼️', label: 'Score 250 in Picture Puzzles', target: 250, since: '2026-12-29' },
  { gameId: 'pocket_golf', screen: 'pocket_golf', icon: '⛳', label: 'Score 600 on a Pocket Golf course', target: 600, since: '2027-01-02' },
  { gameId: 'cloud_cafe', screen: 'cloud_cafe', icon: '🧋', label: 'Score 500 in Cloud Café', target: 500, since: '2027-01-02' },
  { gameId: 'word_garden', screen: 'word_garden', icon: '🌱', label: 'Finish a Word Garden level without hints', target: 300, since: '2027-01-02' },
  { gameId: 'ludo', screen: 'ludo', icon: '🎲', label: 'Win Ludo against three others', target: 300, since: '2027-01-04' },
  { gameId: 'billiards', screen: 'billiards', icon: '🎱', label: 'Win a game of Billiards against the computer', target: 240, since: '2027-01-06' },
];

export const DAILY_REWARD = { xp: 100, coins: 50 };

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function challengeFor(date = localDateKey()): DailyChallenge {
  const live = CHALLENGES.filter(c => !c.since || c.since <= date);
  return live[hash(date) % live.length];
}

export const ALL_CHALLENGES = CHALLENGES;
