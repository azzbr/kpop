import { describe, expect, it } from 'vitest';
import { createRng } from '../../../games/engine/rng';
import { act, botAction, newGame } from '../ludoLogic';
import { FAMILY_SCORE, endingOf, freshSetup, nameOf, nextAnimal, readSetup, seatsOf } from './ludoSetup';

describe('choosing who plays', () => {
  it('starts with her and three computers', () => { const s = seatsOf(freshSetup(), 'layal'); expect(s.map(x => x.human)).toEqual([true, false, false, false]); expect(s[0].name).toBe('Layal'); expect(s[1].name).toBe('Fox'); });
  it('never gives two players the same animal', () => { let s = freshSetup(); for (let i = 0; i < 40; i++) { s = nextAnimal(s, i % 4); expect(new Set(s.chairs.map(c => c.who)).size).toBe(4); } });
  it('goes through every free animal', () => { let s = freshSetup(); const seen = new Set([s.chairs[0].who]); for (let i = 0; i < 3; i++) { s = nextAnimal(s, 0); seen.add(s.chairs[0].who); } expect(seen.size).toBe(3);
    s = { ...freshSetup(), players: 2 }; const two = new Set<string>(); for (let i = 0; i < 5; i++) { s = nextAnimal(s, 0); two.add(s.chairs[0].who); expect(new Set(s.chairs.map(c => c.who)).size).toBe(4); } expect(two.size).toBe(5); });
  it('reads back what it kept, and shrugs off nonsense', () => {
    const s = { ...freshSetup(), players: 3 as const, long: true, opposite: true }; s.chairs = s.chairs.map((c, i) => (i === 1 ? { ...c, human: true, name: 'Leo' } : c));
    expect(readSetup(JSON.stringify(s))).toEqual(s);
    for (const bad of [null, '', '{', '{"chairs":[]}', '{"chairs":[{"who":"cat"},{"who":"cat"},{"who":"cat"},{"who":"cat"}]}', '[1,2]']) expect(readSetup(bad)).toEqual(freshSetup());
  });
  it('gives a second player a name of their own', () => { const s = freshSetup(); s.chairs[2].human = true; expect(nameOf(s, 2, 'Layal')).toBe('Player 3'); });
});
describe('the end', () => {
  const play = (humans: number, seed: number) => { const rng = createRng(seed); let g = newGame(seatsOf({ ...freshSetup(), chairs: freshSetup().chairs.map((c, i) => ({ ...c, human: i < humans })) }, 'Layal'), { pieces: 2, surprises: true }, rng); for (let i = 0; i < 4000 && g.phase !== 'over'; i++) g = act(g, botAction(g, rng), rng).game; return g; };
  it('scores one player by place, a family by playing', () => {
    for (let i = 0; i < 12; i++) {
      const a = endingOf(play(1, i)), b = endingOf(play(2, i + 50));
      expect(a.family).toBe(false); expect(a.score).toBeLessThanOrEqual(600); expect(a.title === 'You won!').toBe(a.rows[0].name === 'Layal'); if (a.rows[0].name === 'Layal') expect(a.score).toBeGreaterThanOrEqual(300);
      expect(b.family).toBe(true); expect(b.score).toBe(FAMILY_SCORE); expect(b.title).toBe(`${b.rows[0].name} won!`);
      expect(a.rows.map(r => r.place)).toEqual(['1st', '2nd', '3rd', '4th']);
    }
  });
});
