import { describe, it, expect } from 'vitest';
import { MAX_HITS, aimLine, createRound, holeLabel, holeOf, holePoints, moverAt, nextHole, parseHole, shoot, step } from './pocketGolfLogic';
import type { GolfEvent, HoleDef, Round } from './pocketGolfLogic';

const hole = (...rows: string[]): HoleDef => ({ id: 't', name: 'Test', par: 2, rows });
const roll = (r: Round, max = 2000) => { const seen: GolfEvent[] = []; for (let i = 0; i < max && r.phase === 'roll'; i++) { step(r); seen.push(...r.events); } return seen; };
const has = (seen: GolfEvent[], type: GolfEvent['type']) => seen.some(e => e.type === type);
const STRAIGHT = hole('#####', '#.H.#', '#...#', '#...#', '#...#', '#.T.#', '#####');
const LONG = hole('############', '#T........H#', '############');

describe('rolling', () => {
  it('a gentle hit stops, a good one goes in, and the points follow the hits', () => {
    const r = createRound([STRAIGHT]);
    shoot(r, -Math.PI / 2, 0.15);
    expect(has(roll(r), 'stop')).toBe(true);
    expect(r.phase).toBe('aim');
    shoot(r, -Math.PI / 2, 0.4);
    const seen = roll(r);
    expect(seen.find(e => e.type === 'sunk')).toMatchObject({ hits: 2, points: 100, label: 'Well played!' });
    nextHole(r);
    expect(r.phase).toBe('over');
  });
  it('a ball that is too fast runs over the cup', () => {
    const r = createRound([hole('############', '#T..H......#', '############')]);
    shoot(r, 0, 1);
    let far = 0;
    while (r.phase === 'roll') { step(r); far = Math.max(far, r.ball.x); }
    expect(far).toBeGreaterThan(10);
  });
  it('bounces off walls and never leaves the hole, whatever the shot', () => {
    const def = hole('#########', '#q.....e#', '#...o...#', '#..w....#', '#...H.m.#', '#.n.....#', '#...T...#', '#z.....c#', '#########');
    for (let a = 0; a < 90; a++) for (const p of [0.5, 1]) {
      const r = createRound([def]);
      shoot(r, (a / 90) * Math.PI * 2, p);
      while (r.phase === 'roll') { step(r); expect(r.ball.x).toBeGreaterThan(0.9); expect(r.ball.x).toBeLessThan(8.1); expect(r.ball.y).toBeGreaterThan(0.9); expect(r.ball.y).toBeLessThan(8.1); }
    }
  });
  it('a slanted corner turns the ball round', () => {
    const r = createRound([hole('########', '#q....H#', '#.######', '#.######', '#.######', '#T######', '########')]);
    shoot(r, -Math.PI / 2, 0.75);
    expect(has(roll(r), 'sunk')).toBe(true);
  });
  it('sand slows the ball much more than grass', () => {
    const far = (c: string) => { const r = createRound([hole('##############', `#T.${c.repeat(8)}..H#`, '##############')]); shoot(r, 0, 0.45); roll(r); return r.ball.x; };
    expect(far('s')).toBeLessThan(far('.') - 2);
  });
  it('a slope carries the ball down, and it never rests on it', () => {
    const r = createRound([hole('#####', '#.T.#', '#vvv#', '#vvv#', '#vvv#', '#...#', '#...#', '#H..#', '#####')]);
    shoot(r, Math.PI / 2, 0.24);
    roll(r);
    expect(r.ball.y).toBeGreaterThan(5);
  });
});

describe('water, tunnels and blocks', () => {
  it('water puts the ball back where it was hit from', () => {
    const r = createRound([hole('#####', '#.H.#', '#~~~#', '#...#', '#.T.#', '#####')]);
    shoot(r, -Math.PI / 2, 0.3);
    expect(has(roll(r), 'splash')).toBe(true);
    expect([r.ball.x, r.ball.y, r.hits, r.phase]).toEqual([2.5, 4.5, 1, 'aim']);
  });
  it('a tunnel brings the ball out at the other end, still rolling the same way', () => {
    const r = createRound([hole('########', '#.a..H.#', '########', '#T..A..#', '########')]);
    shoot(r, 0, 0.5);
    const seen = roll(r);
    expect(has(seen, 'tunnel')).toBe(true);
    expect(r.ball.y).toBeCloseTo(1.5, 0);
    expect(r.ball.x).toBeGreaterThan(2.5);
  });
  it('a bumper throws even a slow ball back hard', () => {
    const r = createRound([hole('########', '#T..o.H#', '########')]);
    shoot(r, 0, 0.35);
    let top = 0; const seen: GolfEvent[] = [];
    while (r.phase === 'roll') { step(r); seen.push(...r.events); top = Math.min(top, r.ball.vx); }
    expect(has(seen, 'bump')).toBe(true);
    expect(top).toBeLessThan(-5);
  });
  it('windmills and crabs move and stay in their place', () => {
    const h = parseHole(hole('#######', '#..w..#', '#..m..#', '#T.n.H#', '#######'));
    expect(h.movers.map(m => m.kind)).toEqual(['mill', 'slide', 'lift']);
    for (const m of h.movers) for (let t = 0; t < 20; t += 0.37) { const s = moverAt(m, t); expect(Math.hypot((s.ax + s.bx) / 2 - m.x, (s.ay + s.by) / 2 - m.y)).toBeLessThan(1.2); }
    expect(moverAt(h.movers[1], 0.2).ax).not.toBeCloseTo(moverAt(h.movers[1], 0.8).ax, 1);
  });
});

describe('the round', () => {
  it('after eight hits it kindly moves on', () => {
    const r = createRound([STRAIGHT, STRAIGHT]);
    for (let i = 0; i < MAX_HITS; i++) { shoot(r, Math.PI / 2, 0.1); roll(r); }
    expect(r.phase).toBe('done');
    expect(r.card).toEqual([{ hits: 8, points: 10 }]);
    nextHole(r);
    expect(r).toMatchObject({ at: 1, hits: 0, phase: 'aim' });
    expect(r.ball).toMatchObject(holeOf(r).tee);
  });
  it('points and words', () => {
    expect([1, 2, 3, 4, 5].map(n => holePoints(3, n))).toEqual([200, 150, 100, 50, 20]);
    expect([1, 2, 3, 4].map(n => holeLabel(3, n))).toEqual(['Hole in one!', 'Brilliant!', 'Well played!', 'In it goes!']);
  });
  it('the dotted line shows where the ball really goes, and hitting twice does nothing', () => {
    const r = createRound([LONG]), line = aimLine(r, 0, 0.4);
    expect(line.length).toBeGreaterThan(8);
    expect(line.every(p => Math.abs(p.y - 1.5) < 0.05)).toBe(true);
    expect(shoot(r, 0, 0)).toBe(false);
    expect(shoot(r, 0, 0.4)).toBe(true);
    expect(shoot(r, 0, 0.4)).toBe(false);
    expect(r.hits).toBe(1);
  });
});
