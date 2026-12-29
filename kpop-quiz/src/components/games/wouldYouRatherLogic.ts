// Would You Rather: how well do your friends know you? One player picks in secret, the others guess
// the pick. Everything shown comes from the players themselves. Pure, no React.
export type Pick = 'a' | 'b';
/** finishRound's score for a finished party round. */
export const ROUND_SCORE = 10;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const MAX_NAME = 10;

/** Everyone is in the hot seat equally often: 10 questions for two or five players, 9 for three, 8 for four, 6 for six. */
export const questionsFor = (players: number) => Math.max(1, Math.floor(10 / players)) * players;
export const hotSeat = (question: number, players: number) => question % players;

export interface Answer {
  hot: number;
  pick: Pick;
  /** guesses[player]; the hot seat has none. */
  guesses: (Pick | undefined)[];
}
export const allGuessed = (hot: number, guesses: Answer['guesses'], players: number) => Array.from({ length: players }, (_, i) => i).every(i => i === hot || !!guesses[i]);

export interface PartyResult {
  /** Right guesses per player. */
  points: number[];
  /** Who guessed best (ties share it; empty when nobody guessed right). */
  best: number[];
  /** Easiest to guess, and hardest: the share of right guesses about each player. Empty when all are equal. */
  openBook: number[];
  mystery: number[];
}

export function results(players: number, answers: Answer[]): PartyResult {
  const points = Array<number>(players).fill(0), about = Array<number>(players).fill(0), asked = Array<number>(players).fill(0);
  for (const a of answers) {
    a.guesses.forEach((g, i) => {
      if (!g || i === a.hot) return;
      asked[a.hot]++;
      if (g === a.pick) { points[i]++; about[a.hot]++; }
    });
  }
  const known = about.map((n, i) => (asked[i] ? n / asked[i] : -1));
  const seen = known.filter(k => k >= 0), hi = Math.max(...seen), lo = Math.min(...seen), top = Math.max(...points);
  const who = (test: (i: number) => boolean) => known.map((_, i) => i).filter(test);
  return {
    points,
    best: top > 0 ? who(i => points[i] === top) : [],
    openBook: seen.length && hi !== lo ? who(i => known[i] === hi) : [],
    mystery: seen.length && hi !== lo ? who(i => known[i] === lo) : [],
  };
}

/** Clean up a typed name: letters/spaces only, trimmed, capitalised, max length. */
export function cleanName(raw: string): string {
  const s = raw.replace(/[^A-Za-z ]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  return s.toLowerCase().replace(/(^|\s)[a-z]/g, m => m.toUpperCase());
}
