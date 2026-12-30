import { describe, it, expect } from 'vitest';
import { ALL_HOLES, COURSES } from './golfHoles';
import { distances, fewestHits, parseHole } from '../components/games/pocketGolfLogic';

describe('Pocket Golf holes', () => {
  it('three courses of six, every id and name once', () => {
    expect(COURSES.map(c => c.holes.length)).toEqual([6, 6, 6]);
    expect(new Set(ALL_HOLES.map(h => h.id)).size).toBe(18);
    expect(new Set(ALL_HOLES.map(h => h.name)).size).toBe(18);
  });
  it.each(ALL_HOLES.map(h => [h.id, h] as const))('%s: well formed, and can be done in par', { timeout: 30_000 }, (_id, h) => {
    const all = h.rows.join('');
    expect(h.rows.every(r => r.length === 9)).toBe(true);
    expect(h.rows).toHaveLength(13);
    expect(all.split('T')).toHaveLength(2);
    expect(all.split('H')).toHaveLength(2);
    expect(all).toMatch(/^[#.THs~o^v<>Aaqezcwmn]+$/);
    expect(all.includes('A')).toBe(all.includes('a'));
    const hole = parseHole(h);
    expect(distances(hole)[Math.floor(hole.tee.y)][Math.floor(hole.tee.x)]).toBeLessThan(40); // there is a way
    expect(fewestHits(h, h.par)).toBeLessThanOrEqual(h.par);
  });
});
