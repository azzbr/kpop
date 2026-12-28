import { describe, expect, it } from 'vitest';
import { createRng } from '../../games/engine/rng';
import {
  COLOUR_DIFF, MEMORY_DIFF, MISSING_DIFF, PALETTE, TRAY_POOL,
  makeColourRounds, makeMemoryRounds, makeMissingRounds, memoryPoints,
  BLITZ_GAMES, BLITZ_MIXES, levelOf, makeBlitz, makePattern, makeSum,
} from './brainBlitzRounds';
import type { BlitzGame } from './brainBlitzRounds';
import { checkGuess } from './raceLogic';

const LEVELS = ['easy', 'medium', 'hard', 'expert'];

describe('Memory Digits rounds', () => {
  it('grow one digit per round from the level start, answer = the shown digits', () => {
    for (const lvl of LEVELS) {
      const rounds = makeMemoryRounds(lvl, 6, createRng(7));
      rounds.forEach((r, i) => {
        expect(r.show).toHaveLength(MEMORY_DIFF[lvl].start + i);
        expect(r.answer).toBe(r.show!.join(''));
        expect(r.prompt.len).toBe(r.answer.length);
        expect(r.showMs).toBe(r.answer.length * MEMORY_DIFF[lvl].perMs);
      });
    }
  });
  it('falls back to medium and scores longer numbers higher', () => {
    expect(makeMemoryRounds('nope', 1)[0].answer).toHaveLength(MEMORY_DIFF.medium.start);
    expect(memoryPoints('12345')).toBeGreaterThan(memoryPoints('123'));
  });
});

describe('Colour Clash rounds', () => {
  it('the right option is always the ink colour, from the level palette', () => {
    for (const lvl of LEVELS) {
      for (const r of makeColourRounds(lvl, 50, createRng(3))) {
        expect(r.options).toHaveLength(COLOUR_DIFF[lvl].colors);
        expect(r.options[r.correctIndex].hex).toBe(r.prompt.inkHex);
        expect(PALETTE.slice(0, COLOUR_DIFF[lvl].colors).map(p => p.name)).toContain(r.prompt.word);
      }
    }
  });
  it('word and ink differ on non-tricky levels', () => {
    for (const r of makeColourRounds('easy', 200, createRng(11))) {
      expect(r.options[r.correctIndex].label).not.toBe(r.prompt.word);
    }
  });
});

describe("What's Missing rounds", () => {
  it('blanks exactly one tray item, which is the right option; decoys were not on the tray', () => {
    for (const lvl of LEVELS) {
      for (const r of makeMissingRounds(lvl, 30, createRng(5))) {
        const tray = r.study!;
        expect(tray).toHaveLength(MISSING_DIFF[lvl].count);
        expect(new Set(tray.map(t => t.label)).size).toBe(tray.length);
        const blanks = r.prompt.map((p, i) => (p ? -1 : i)).filter(i => i >= 0);
        expect(blanks).toHaveLength(1);
        expect(r.options).toHaveLength(4);
        expect(r.options[r.correctIndex]).toBe(tray[blanks[0]]);
        r.options.forEach((o, i) => { if (i !== r.correctIndex) expect(tray).not.toContain(o); });
      }
    }
  });
  it('the pool is big enough for the hardest tray plus 3 decoys', () => {
    expect(TRAY_POOL.length).toBeGreaterThanOrEqual(MISSING_DIFF.expert.count + 3);
    expect(new Set(TRAY_POOL.map(t => t.emoji)).size).toBe(TRAY_POOL.length);
  });
});

describe('Brain Blitz sums and patterns', () => {
  const BLITZ_LEVELS = ['easy', 'medium', 'hard', 'expert'] as const;
  it('every sum has a whole-number answer that is right and not negative', () => {
    const rand = createRng(21);
    for (const lvl of BLITZ_LEVELS) for (let i = 0; i < 400; i++) {
      const { prompt, answer } = makeSum(lvl, rand);
      const [a, op, b] = prompt.split(' ');
      const [x, y] = [Number(a), Number(b)];
      const want = op === '+' ? x + y : op === '−' ? x - y : op === '×' ? x * y : x / y;
      expect(Number(answer), prompt).toBe(want);
      expect(want).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(want)).toBe(true);
      if (lvl === 'easy') expect(op).not.toBe('÷');
    }
  });
  it('every pattern shows five numbers and asks for a whole, positive sixth', () => {
    const rand = createRng(5);
    for (const lvl of BLITZ_LEVELS) for (let i = 0; i < 300; i++) {
      const { prompt, answer } = makePattern(lvl, rand);
      const shown = prompt.split(', ').map(Number);
      expect(shown).toHaveLength(5);
      for (const n of [...shown, Number(answer)]) { expect(Number.isInteger(n), prompt).toBe(true); expect(n, prompt).toBeGreaterThan(0); }
    }
  });
  it('unknown levels fall back to medium', () => {
    expect(levelOf('legend')).toBe('medium');
    expect(levelOf('hard')).toBe('hard');
  });
});

describe('the Brain Blitz mix', () => {
  it('plays every game once before any comes back, never the same twice in a row', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const [mix, games] of Object.entries(BLITZ_MIXES)) {
        const rounds = makeBlitz(mix, 'medium', 12, createRng(seed));
        expect(rounds).toHaveLength(12);
        expect(new Set(rounds.slice(0, games.length).map(r => r.game)).size, mix).toBe(games.length);
        rounds.forEach((r, i) => { if (i) expect(r.game).not.toBe(rounds[i - 1].game); expect(games).toContain(r.game); });
      }
    }
    expect(new Set(Object.values(BLITZ_MIXES).flat()).size).toBe(Object.keys(BLITZ_GAMES).length);
  });

  it('every round can be answered: one right option, or an answer that is accepted', () => {
    const games = new Set<BlitzGame>();
    for (let seed = 1; seed <= 60; seed++) {
      for (const lvl of ['easy', 'medium', 'hard', 'expert'] as const) {
        for (const r of makeBlitz('all', lvl, 9, createRng(seed))) {
          games.add(r.game);
          expect(r.ms).toBeGreaterThanOrEqual(4000);
          if (r.options) {
            expect(r.options[r.correctIndex!], r.game).toBeDefined();
            expect(new Set(r.options.map(o => o.label)).size).toBe(r.options.length);
            for (const o of r.options) expect(o.label).not.toMatch(/\(/);
            expect(r.answer).toBeUndefined();
          } else {
            expect(checkGuess(r.answer!, r.answer!, r.alts, r.type, !!r.fuzzy), `${r.game}: ${r.answer}`).toBe(true);
          }
          if (r.study) expect(r.studyMs).toBeGreaterThan(1000);
        }
      }
    }
    expect(games.size).toBe(9);
  });
});
