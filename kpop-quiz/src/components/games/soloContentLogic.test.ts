import { describe, it, expect } from 'vitest';
import { createRng } from '../../games/engine/rng';
import { EMOJI_PUZZLES } from '../../online/emojiPuzzles';
import { REAL_OR_FAKE } from '../../data/realOrFake';
import { WOULD_YOU_RATHER } from '../../data/wouldYouRather';
import { drawFresh, shuffle } from './drawLogic';
import { choicesFor, checkTyped, firstLetters, hintFor, starsFor } from './emojiGuessLogic';
import { newRof, answerRof, isOver, swipeAnswer, ROUND_SIZE as ROF_ROUND } from './realOrFakeLogic';
import { MAX_PLAYERS, MIN_PLAYERS, allGuessed, cleanName, hotSeat, questionsFor, results } from './wouldYouRatherLogic';
import { normaliseAnswer } from '../../online/quiz/quizLogic';

describe('drawFresh', () => {
  it('draws distinct indices and avoids repeats across rounds', () => {
    const seen = new Set<number>();
    const rng = createRng(7);
    const a = drawFresh(30, 10, seen, rng);
    const b = drawFresh(30, 10, seen, rng);
    const c = drawFresh(30, 10, seen, rng);
    expect(new Set([...a, ...b, ...c]).size).toBe(30);
    // Pool used up → starts over, still distinct within the round.
    const d = drawFresh(30, 10, seen, rng);
    expect(new Set(d).size).toBe(10);
  });

  it('never asks for more than exist', () => {
    expect(drawFresh(4, 10, new Set(), createRng(1))).toHaveLength(4);
  });

  it('shuffle keeps every item', () => {
    expect(shuffle([1, 2, 3, 4, 5], createRng(3)).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('every content bank is big enough for a round', () => {
    expect(REAL_OR_FAKE.length).toBeGreaterThanOrEqual(ROF_ROUND);
    expect(WOULD_YOU_RATHER.length).toBeGreaterThanOrEqual(10);
    expect(EMOJI_PUZZLES.length).toBeGreaterThanOrEqual(10);
  });
});

describe('Emoji Guess', () => {
  it('gives 4 distinct choices including the answer, for every puzzle', () => {
    const rng = createRng(11);
    EMOJI_PUZZLES.forEach((p, i) => {
      const ch = choicesFor(i, rng);
      expect(ch).toHaveLength(4);
      expect(ch).toContain(p.answer);
      expect(new Set(ch.map(normaliseAnswer)).size).toBe(4);
      // No wrong choice is secretly also right.
      for (const c of ch) if (c !== p.answer) expect(checkTyped(c, p)).toBe(false);
    });
  });

  it('accepts typed answers and alternatives, forgivingly', () => {
    const turtle = EMOJI_PUZZLES.find(p => p.answer === 'turtle')!;
    expect(checkTyped('Turtle', turtle)).toBe(true);
    expect(checkTyped('tortoise', turtle)).toBe(true);
    expect(checkTyped('turtl', turtle)).toBe(true); // one typo is fine
    expect(checkTyped('snake', turtle)).toBe(false);
  });

  it('hints and stars', () => {
    expect(firstLetters('apple pie')).toBe('A____ P__');
    expect(hintFor({ emoji: '🍎', answer: 'apple', hint: '' })).toBe('A____');
    expect(starsFor(true, false)).toBe(3);
    expect(starsFor(true, true)).toBe(1);
    expect(starsFor(false, false)).toBe(0);
  });
});

describe('Real or Fake', () => {
  it('tracks lives, streak and best streak', () => {
    let s = newRof();
    s = answerRof(s, true, true).state;
    s = answerRof(s, false, false).state;
    expect(s.streak).toBe(2);
    const wrong = answerRof(s, true, false);
    expect(wrong.ok).toBe(false);
    s = wrong.state;
    expect(s.lives).toBe(2);
    expect(s.streak).toBe(0);
    expect(s.bestStreak).toBe(2);
    s = answerRof(s, true, true).state;
    expect(s.bestStreak).toBe(2);
    expect(s.correct).toBe(3);
  });

  it('ends at 0 lives or after the last fact', () => {
    let s = newRof();
    for (let i = 0; i < 3; i++) s = answerRof(s, true, false).state;
    expect(isOver(s, 15)).toBe(true);
    let t = newRof();
    for (let i = 0; i < 15; i++) t = answerRof(t, true, true).state;
    expect(isOver(t, 15)).toBe(true);
    expect(t.bestStreak).toBe(15);
  });

  it('swipe right = real, left = fake, short drag = nothing', () => {
    expect(swipeAnswer(200)).toBe(true);
    expect(swipeAnswer(-200)).toBe(false);
    expect(swipeAnswer(30)).toBeNull();
  });
});

describe('Would You Rather', () => {
  it('puts everyone in the hot seat equally often, in 6 to 10 questions', () => {
    for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
      const qs = questionsFor(n), turns = Array<number>(n).fill(0);
      for (let q = 0; q < qs; q++) turns[hotSeat(q, n)]++;
      expect(new Set(turns).size, `${n} players`).toBe(1);
      expect(qs).toBeGreaterThanOrEqual(6);
      expect(qs).toBeLessThanOrEqual(10);
    }
  });

  it('waits for every guess, but not for one from the hot seat', () => {
    expect(allGuessed(1, ['a', undefined, 'b'], 3)).toBe(true);
    expect(allGuessed(1, ['a', undefined, undefined], 3)).toBe(false);
  });

  it('counts right guesses, and finds the open book and the mystery', () => {
    // Mia (0) picks a: both right. Leo (1) picks b: both wrong. Ava (2) picks a: only Mia right.
    const r = results(3, [
      { hot: 0, pick: 'a', guesses: [undefined, 'a', 'a'] },
      { hot: 1, pick: 'b', guesses: ['a', undefined, 'a'] },
      { hot: 2, pick: 'a', guesses: ['a', 'b', undefined] },
    ]);
    expect(r).toEqual({ points: [1, 1, 1], best: [0, 1, 2], openBook: [0], mystery: [1] });
    expect(results(2, [{ hot: 0, pick: 'a', guesses: [undefined, 'b'] }])).toEqual({ points: [0, 0], best: [], openBook: [], mystery: [] });
  });

  it('cleans names', () => {
    expect(cleanName('  mia  ')).toBe('Mia');
    expect(cleanName('ANNA MARIE LONGNAME')).toBe('Anna Marie');
  });
});
