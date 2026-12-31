import { describe, expect, it } from 'vitest';
import { covered, freeSpot } from './freeSpot';

const flake = { x: 6, y: 900, w: 56, h: 56 };
describe('a hidden snowflake', () => {
  it('stays where it is when nothing is in the way', () => {
    expect(freeSpot(flake, [{ x: 300, y: 40, w: 200, h: 60 }], 834, 1194, 'y')).toEqual([0, 0]);
  });
  it('moves off a button, by the shortest way', () => {
    const back = { x: 0, y: 890, w: 180, h: 56 }, [dx, dy] = freeSpot(flake, [back], 834, 1194, 'y');
    expect(dx).toBe(0); expect(Math.abs(dy)).toBeLessThan(70); expect(dy).not.toBe(0);
    expect(covered({ ...flake, y: flake.y + dy }, [back])).toBeLessThanOrEqual(0.06);
  });
  it('may lie on the edge of a large card, but never on a whole button', () => {
    expect(freeSpot(flake, [{ x: 0, y: 700, w: 400, h: 400 }], 834, 1194, 'y')).toEqual([0, 0]);
    const wall = Array.from({ length: 20 }, (_, i) => ({ x: 0, y: i * 60, w: 60, h: 58 })), spot = freeSpot({ ...flake, y: 903 }, [...wall, { x: 0, y: 1180, w: 60, h: 10 }], 834, 1194, 'y');
    expect(covered({ ...flake, y: 903 + spot[1] }, wall)).toBeLessThanOrEqual(covered({ ...flake, y: 903 }, wall));
  });
  it('goes above a row of cards that fills the whole edge', () => {
    const row = Array.from({ length: 5 }, (_, i) => ({ x: 10 + i * 165, y: 1090, w: 155, h: 92 })), [dx, dy] = freeSpot({ x: 300, y: 1128, w: 56, h: 56 }, row, 834, 1194, 'x');
    expect(dy).toBeLessThan(0); expect(covered({ x: 300 + dx, y: 1128 + dy, w: 56, h: 56 }, row)).toBeLessThanOrEqual(0.06);
  });
  it('stays on the screen', () => {
    const [dx, dy] = freeSpot({ x: 770, y: 1120, w: 56, h: 56 }, [{ x: 700, y: 1100, w: 134, h: 80 }], 834, 1194, 'x');
    expect(770 + dx).toBeGreaterThan(3); expect(770 + dx + 56).toBeLessThan(831); expect(dy).toBe(0);
  });
});
