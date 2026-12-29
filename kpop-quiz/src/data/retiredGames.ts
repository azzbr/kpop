// Games that were taken out of the arcade (Dec 2026 and Jan 2027). Their best scores, badges and stars stay with
// the player: names still show in the Trophy Room, badges already earned stay on the shelf, and stars
// already earned still count. Badges nobody has earned yet are hidden.
// Keys are the gameIds passed to finishRound; most were also the screen.

export interface RetiredGame { icon: string; name: string; /** The old 1★ / 2★ / 3★ scores. */ stars?: [number, number, number] }

export const RETIRED_GAMES: Record<string, RetiredGame> = {
  rocket_launch: { icon: '🚀', name: 'Rocket Launch', stars: [300, 500, 650] },
  battle_arena: { icon: '⚔️', name: 'Battle Arena', stars: [10, 200, 450] },
  word_scramble: { icon: '🔤', name: 'Word Scramble', stars: [600, 1200, 1800] },
  pattern_memory: { icon: '🧠', name: 'Pattern Memory', stars: [4, 8, 12] },
  memory_speed: { icon: '🃏', name: 'Speed Memory', stars: [150, 300, 500] },
  guess_intro: { icon: '🎧', name: 'Guess the Intro', stars: [2, 4, 5] },
  talent_show: { icon: '🎭', name: 'Talent Show' },
  style_studio: { icon: '👗', name: 'Style Studio' },
  word_ladder: { icon: '🪜', name: 'Word Ladder', stars: [40, 80, 100] },
  crossword_mini: { icon: '📰', name: 'Crossword Mini', stars: [400, 600, 800] },
  chaotic_backstage: { icon: '📜', name: 'Chaotic Backstage' },
  idol_personality_quiz: { icon: '🦸', name: 'Which Arcade Hero?' },
};

export const isRetired = (gameId: string) => gameId in RETIRED_GAMES;

/** Stars earned in retired games: they stay in the total, so it never goes down. */
export function retiredStars(highScores: Record<string, number>): number {
  return Object.entries(RETIRED_GAMES).reduce((n, [id, g]) => n + (g.stars?.filter(t => (highScores[id] ?? 0) >= t).length ?? 0), 0);
}
