import { describe, expect, it } from 'vitest';
import { AHEAD, COIN_POINTS, GUIDE, HALF, HEARTS, LANES, LOW_CLEAR, NEAR_POINTS, SAFE_TICKS, SPEED_MAX, createRush, pilot, press, rowGapSeconds, rowIsFair, scoreOf, speedAt, stepRush, takeEvents } from './rushLogic';
import type { Block, BlockKind, Lane, RushWorld } from './rushLogic';

const run = (w: RushWorld, ticks: number, each?: () => void) => { for (let i = 0; i < ticks && !w.over; i++) { each?.(); stepRush(w); } };
/** An empty street with just these blocks. */
function empty(...blocks: [BlockKind, Lane, number][]): RushWorld {
  const w = createRush(1);
  w.blocks = blocks.map(([kind, lane, at], i) => ({ id: 1000 + i, kind, lane, at, look: 0 }));
  w.street = []; w.pickups = []; w.builtTo = 1e9;
  return w;
}
const untilPast = (w: RushWorld, at: number) => run(w, 2000, () => { if (w.dist > at + 4) w.over = true; });

describe('Rush Runner 3D rules', () => {
  it('is repeatable with a seed', () => {
    const a = createRush(42), b = createRush(42);
    run(a, 900, () => pilot(a)); run(b, 900, () => pilot(b));
    expect(scoreOf(a)).toBe(scoreOf(b));
    expect(a.blocks.map(x => x.at)).toEqual(b.blocks.map(x => x.at));
  });

  it('never blocks the whole street with cars', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const w = createRush(seed);
      const rows = new Map<number, Block[]>();
      run(w, 60 * 90, () => { w.hearts = HEARTS; for (const b of w.blocks) { const r = rows.get(b.at) ?? []; if (!r.some(x => x.id === b.id)) r.push(b); rows.set(b.at, r); } });
      expect(rows.size).toBeGreaterThan(40);
      for (const r of rows.values()) expect(rowIsFair(r)).toBe(true);
    }
  });

  it('can always be survived by a careful player, even at top speed', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const w = createRush(seed);
      const seen = new Map<number, boolean>();
      run(w, 60 * 200, () => pilot(w, 1, seen));
      expect(w.over, `seed ${seed} ended at ${Math.round(w.dist)} m`).toBe(false);
      expect(w.speed).toBeGreaterThan(SPEED_MAX - 4);
    }
  });

  it('keeps the street laid out ahead and forgets what is behind', () => {
    const w = createRush(3);
    run(w, 60 * 40, () => { w.hearts = HEARTS; });
    expect(w.builtTo).toBeGreaterThan(w.dist + AHEAD - 15);
    expect(Math.min(...w.blocks.map(b => b.at))).toBeGreaterThan(w.dist - 25);
    expect(w.blocks.length).toBeLessThan(40);
  });

  it('jumps a low barrier and rolls under a high one', () => {
    const low = empty(['low', 0, 20]);
    run(low, 2000, () => { if (low.dist > 20 - low.speed * 0.36 && low.y === 0 && low.dist < 20) press(low, 'up'); if (low.dist > 24) low.over = true; });
    expect(low.hearts).toBe(HEARTS);
    const high = empty(['high', 0, 20]);
    run(high, 2000, () => { if (high.dist > 20 - high.speed * 0.3 && high.roll === 0 && high.dist < 20) press(high, 'down'); if (high.dist > 24) high.over = true; });
    expect(high.hearts).toBe(HEARTS);
  });

  it('costs a heart to hit something, then gives a safe moment', () => {
    const w = empty(['car', 0, 20], ['low', 0, 30]);
    run(w, 2000, () => { if (w.hearts < HEARTS) w.over = true; });
    expect(w.hearts).toBe(HEARTS - 1);
    expect(w.safe).toBe(SAFE_TICKS);
    w.over = false;
    untilPast(w, 30);
    expect(w.hearts).toBe(HEARTS - 1); // still safe at the second one
  });

  it('ends after the last heart', () => {
    const w = empty(['car', 0, 20], ['car', 0, 90], ['car', 0, 160]);
    run(w, 5000);
    expect(w.over).toBe(true);
    expect(w.hearts).toBe(0);
    expect(takeEvents(w).filter(e => e.type === 'hit')).toHaveLength(3);
  });

  it('a shield takes the bonk instead of a heart', () => {
    const w = empty(['car', 0, 20]);
    w.shield = true;
    untilPast(w, 20);
    expect(w.hearts).toBe(HEARTS);
    expect(w.shield).toBe(false);
  });

  it('stays inside the three lanes', () => {
    const w = empty();
    for (let i = 0; i < 6; i++) press(w, 'left');
    run(w, 60);
    expect(w.x).toBeCloseTo(-1);
    for (let i = 0; i < 6; i++) press(w, 'right');
    run(w, 60);
    expect(w.x).toBeCloseTo(1);
  });

  it('remembers a jump pressed just before landing', () => {
    const w = empty();
    press(w, 'up'); run(w, 1);
    let jumps = 0;
    run(w, 200, () => { if (w.vy < 0 && w.y > 0 && w.y < 0.6 && jumps === 0) { press(w, 'up'); jumps++; } if (w.tick > 70) w.over = true; });
    expect(w.y).toBeGreaterThan(0);
  });

  it('pays for coins, doubles them, and the magnet reaches every lane', () => {
    const w = empty();
    w.street = [{ id: 1, lane: 0, at: 10, y: 0.9 }];
    run(w, 90);
    expect(w.coins).toBe(1);
    expect(w.bonus).toBe(COIN_POINTS);
    const m = empty();
    m.magnet = 600; m.double = 600;
    m.street = LANES.map((lane, i) => ({ id: i + 1, lane, at: 10, y: 0.9 }));
    run(m, 90);
    expect(m.coins).toBe(3);
    expect(m.bonus).toBe(3 * COIN_POINTS * 2);
  });

  it('rewards a last-moment dodge, but not an early one', () => {
    const late = empty(['car', 0, 30]);
    let gone = false;
    run(late, 2000, () => { if (!gone && late.dist > 30 - HALF.car - 0.35 - late.speed * 0.13) { press(late, 'left'); gone = true; } if (late.dist > 36) late.over = true; });
    expect(late.hearts).toBe(HEARTS);
    expect(late.nearMisses).toBe(1);
    expect(late.bonus).toBe(NEAR_POINTS);
    const early = empty(['car', 0, 60]);
    press(early, 'left');
    untilPast(early, 60);
    expect(early.nearMisses).toBe(0);
  });

  it('starts a first-timer with a car, a jump and a roll, clearly apart', () => {
    const w = createRush(7, true);
    const first = w.blocks.filter(b => b.at < 128);
    expect([...new Set(first.map(b => b.kind))]).toEqual(['car', 'low', 'high']);
    expect(GUIDE).toHaveLength(3);
    for (let i = 1; i < GUIDE.length; i++) expect(GUIDE[i].from).toBeGreaterThan(GUIDE[i - 1].to);
  });

  it('speeds up smoothly and rows never come faster than she can react', () => {
    expect(speedAt(0)).toBeLessThan(speedAt(60));
    expect(speedAt(9999)).toBe(SPEED_MAX);
    for (let d = 0; d < 20000; d += 100) expect(rowGapSeconds(d)).toBeGreaterThanOrEqual(0.9);
    expect(LOW_CLEAR).toBeLessThan(1.2);
  });
});
