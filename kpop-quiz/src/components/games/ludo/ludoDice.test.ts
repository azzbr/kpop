import { describe, expect, it } from 'vitest';
import { createRng } from '../../../games/engine/rng';
import { faceUp, topOf } from './ludoArt';
import { throwDice } from './ludoDice';

describe('the dice', () => {
  it('knows its own sides', () => { for (let n = 1; n <= 6; n++) expect(topOf(faceUp(n))).toBe(n); });
  it('always ends flat, in the middle, with the wanted number on top', () => {
    const long: number[] = [];
    for (let i = 0; i < 400; i++) {
      const rng = createRng(i), n = 1 + (i % 6), t = throwDice(n, [-4 + rng() * 22, -4 + rng() * 22], [7.5, 7.5], rng(), rng), end = t.poses[t.poses.length - 1];
      expect(topOf(end.m), `throw ${i}`).toBe(n);
      const up = [end.m[6], end.m[7], end.m[8]].map(Math.abs);
      expect(Math.max(...up)).toBeGreaterThan(0.98);
      expect([end.x, end.y, end.z].map(v => Math.round(v * 20) / 20)).toEqual([7.5, 7.5, 0.5]);
      expect(t.knocks.length).toBeGreaterThan(0);
      long.push(t.poses.length / t.hz);
      // Never through the board.
      for (const p of t.poses) expect(p.z).toBeGreaterThan(0.42);
    }
    long.sort((a, b) => a - b);
    expect(long[200]).toBeLessThan(1.7);
    expect(long[399]).toBeLessThan(2.4);
  });
});
