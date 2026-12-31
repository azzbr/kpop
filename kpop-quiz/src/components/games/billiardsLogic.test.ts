import { describe, expect, it } from 'vitest';
import { createRng } from '../../games/engine/rng';
import { BAULK, HALF_L, HALF_W, POCKETS, TOP_SPEED, copyBalls, makeBall, resting, runOut, sight, speedOf, stepBalls, strike } from './billiards/poolPhysics';
import type { Ball, PoolEvent } from './billiards/poolPhysics';
import { FULLS, HALVES, canPlace, chances, groupOf, judge, kindOf, newMatch, pack, place, potted, shoot, soloScore, think, unpack, wanted, white } from './billiardsLogic';
import type { Level, Match } from './billiardsLogic';

const { PI, hypot, abs } = Math;
/** A table with only these balls on it. */
const table = (each: 3 | 7, at: Record<number, [number, number]>, more: Partial<Match> = {}): Match => { const m = newMatch(each, createRng(1)); m.balls.forEach(b => { const p = at[b.n]; Object.assign(b, makeBall(b.n, p?.[0] ?? 0, p?.[1] ?? 0)); b.down = !p; }); return { ...m, opening: false, phase: 'aim', ...more }; };
const play = (m: Match, angle: number, power: number) => { shoot(m, angle, power); return judge(m, runOut(m.balls)); };

describe('how balls move', () => {
  it('a full hit gives almost everything to the other ball', () => {
    const b = [makeBall(0, 0, 10), makeBall(1, 0, 0)]; b[0].vy = -40; const e: PoolEvent[] = []; for (let i = 0; i < 14; i++) stepBalls(b, e);
    expect(e[0]).toMatchObject({ type: 'hit', a: 0, b: 1 }); expect(b[1].vy).toBeLessThan(-20); expect(abs(b[1].vx)).toBeLessThan(0.01); expect(abs(b[0].vy)).toBeLessThan(abs(b[1].vy) * 0.6);
  });
  it('a cut sends the other ball along the line between the two, whatever the speed', () => {
    for (const power of [0.35, 0.6, 1]) { const want = -PI / 2 + 0.6, gx = -2 * Math.cos(want), gy = -2 * Math.sin(want), b = [makeBall(0, gx, gy + 18), makeBall(1, 0, 0)]; strike(b[0], -PI / 2, power); while (!b[1].vx && !b[1].vy) stepBalls(b); expect(Math.atan2(b[1].vy, b[1].vx)).toBeCloseTo(want, 1); }
  });
  it('follow runs on after the hit, draw comes back', () => {
    const end = (top: number) => { const b = [makeBall(0, 0, 12), makeBall(1, 0, 0)]; strike(b[0], -PI / 2, 0.45, { side: 0, top }); runOut(b); return b[0].y; };
    expect(end(1)).toBeLessThan(-2); expect(end(-1)).toBeGreaterThan(4);
  });
  it('side spin changes the way off a cushion', () => {
    const end = (side: number) => { const b = [makeBall(0, 0, 9)]; strike(b[0], 0, 0.4, { side, top: 0 }); const e: PoolEvent[] = []; while (!e.length) stepBalls(b, e); for (let i = 0; i < 20; i++) stepBalls(b, e); return b[0].y; };
    expect(end(1)).toBeGreaterThan(end(0) + 1); expect(end(-1)).toBeLessThan(end(0) - 1);
  });
  it('comes to rest soon, on the table or in a pocket, never outside and never inside each other', () => {
    for (let s = 1; s <= 60; s++) {
      const m = newMatch(s % 2 ? 7 : 3, createRng(s)), rng = createRng(s * 7); strike(white(m), -PI / 2 + (rng() - 0.5) * 0.3, 0.4 + rng() * 0.6, { side: rng() * 2 - 1, top: rng() * 2 - 1 }); let t = 0; while (!resting(m.balls) && t < 1500) { stepBalls(m.balls); t++; }
      expect(t, `seed ${s}`).toBeLessThan(60 * 14); const up = m.balls.filter(b => !b.down);
      for (const b of up) { expect(abs(b.x)).toBeLessThan(HALF_W + 1.5); expect(abs(b.y)).toBeLessThan(HALF_L + 1.5); for (const c of up) if (c !== b) expect(hypot(b.x - c.x, b.y - c.y)).toBeGreaterThan(1.97); }
    }
  });
  it('the opening shot opens the rack', () => { const m = newMatch(7, createRng(3)), was = copyBalls(m.balls); strike(white(m), -PI / 2 + 0.01, 0.95); runOut(m.balls); expect(m.balls.filter((b, i) => b.down || hypot(b.x - was[i].x, b.y - was[i].y) > 3).length).toBeGreaterThan(11); });
  it('drops a ball that is hit at a pocket, from everywhere on the table', () => {
    for (const [i, p] of POCKETS.entries()) for (const [x, y] of [[0, 0], [4, 9], [-6, -14], [7, 3]]) { if (!p.corner && abs(y) > 4) continue; const b = [makeBall(1, x, y)], a = Math.atan2(p.my - y, p.mx - x); strike(b[0], a, 0.35); const e = runOut(b); expect(e.at(-1), `pocket ${i} from ${x}, ${y}`).toMatchObject({ type: 'pot', pocket: i }); }
  });
  it('the line on the cloth tells the truth', () => {
    const b = [makeBall(0, -3, 14), makeBall(1, 1, 0), makeBall(9, 8, -9)], a = Math.atan2(-14, 3.1), s = sight(b, b[0], a); expect(s.n).toBe(1); const real = copyBalls(b); strike(real[0], a, 0.5); const e: PoolEvent[] = []; while (!e.length) stepBalls(real, e); expect(Math.atan2(real[1].vy, real[1].vx)).toBeCloseTo(s.to, 1);
    expect(sight(b, b[0], PI / 2)).toMatchObject({ n: null }); expect(sight(b, b[0], PI / 2).y).toBeCloseTo(HALF_L - 1, 5);
  });
  it('is faster with more power', () => { expect(speedOf(0)).toBeLessThan(speedOf(0.5)); expect(speedOf(1)).toBe(TOP_SPEED); });
});

describe('the rules', () => {
  it('racks both games with the black ball in the middle and nobody touching the edge', () => {
    for (const each of [3, 7] as const) for (let s = 1; s < 20; s++) { const m = newMatch(each, createRng(s)); expect(m.balls.map(b => b.n).sort((a, b) => a - b)).toEqual([0, 8, ...FULLS(each), ...HALVES(each)].sort((a, b) => a - b)); for (const b of m.balls) for (const c of m.balls) if (b !== c) expect(hypot(b.x - c.x, b.y - c.y)).toBeGreaterThanOrEqual(2); }
    const m = newMatch(7, createRng(5)), back = m.balls.filter(b => abs(b.x) > 4); expect(new Set(back.map(b => kindOf(b.n))).size).toBe(2);
  });
  it('gives out the kinds with the first ball after the opening', () => {
    const m = table(3, { 0: [10, 24], 1: [12, 27], 12: [0, 0], 8: [0, -15] }), v = play(m, Math.atan2(3, 2), 0.2);
    expect(v).toMatchObject({ pots: [1], foul: null, claimed: 'full', again: true }); expect(groupOf(m, 0)).toBe('full'); expect(groupOf(m, 1)).toBe('half'); expect(m.turn).toBe(0); expect(m.phase).toBe('aim');
  });
  it('nothing in: the other one goes on from where the white ball lies', () => { const m = table(3, { 0: [0, 10], 1: [0, 0], 12: [9, 9], 8: [0, -15] }), v = play(m, -PI / 2, 0.22); expect(v).toMatchObject({ foul: null, again: false }); expect(m.turn).toBe(1); expect(m.phase).toBe('aim'); });
  it('a foul lets the other one put the white ball anywhere', () => {
    const none = table(3, { 0: [0, 10], 1: [0, 0], 12: [9, 9], 8: [0, -15] }); expect(play(none, 0, 0.1).foul).toBe('nothing'); expect(none).toMatchObject({ turn: 1, phase: 'place', fouls: [1, 0] });
    const wrong = table(3, { 0: [0, 10], 1: [0, 0], 12: [9, 9], 8: [0, -15] }, { first: 'half' }); expect(play(wrong, -PI / 2, 0.22).foul).toBe('wrong');
    const inside = table(3, { 0: [10, 24], 1: [0, 0], 8: [0, -15] }), v = play(inside, Math.atan2(5, 4.4), 0.3); expect(v).toMatchObject({ foul: 'white', pots: [0] }); expect(white(inside).down).toBe(false); expect(inside.phase).toBe('place');
    expect(place(inside, 0, 0)).toBe(true); expect(hypot(white(inside).x, white(inside).y)).toBeGreaterThan(2); expect(canPlace(inside, white(inside).x, white(inside).y)).toBe(true);
  });
  it('the black one last wins; too early it comes back and nobody has lost', () => {
    const early = table(3, { 0: [10, 24], 8: [12, 27], 1: [0, 0], 12: [3, 3] }, { first: 'full' }), v = play(early, Math.atan2(3, 2), 0.2); expect(v).toMatchObject({ won: false, blackBack: true }); expect(v.foul).toBeTruthy(); expect(early.balls.find(b => b.n === 8)).toMatchObject({ down: false, x: 0 }); expect(early.winner).toBeNull();
    const last = table(3, { 0: [10, 24], 8: [12, 27], 12: [3, 3] }, { first: 'full' }); expect(wanted(last, 0)).toEqual([8]); expect(play(last, Math.atan2(3, 2), 0.2)).toMatchObject({ won: true, foul: null }); expect(last).toMatchObject({ phase: 'over', winner: 0 }); expect(potted(last, 0)).toBe(3); expect(soloScore(last, 'hard')).toBe(460);
  });
  it('before the opening the white ball stays behind its line', () => { const m = newMatch(3, createRng(2)); place(m, 3, 2); expect(white(m).y).toBe(BAULK); expect(canPlace(m, 0, 0)).toBe(false); });
  it('keeps a game and refuses a broken one', () => { const m = newMatch(7, createRng(4)); m.phase = 'aim'; m.first = 'half'; const k = unpack(pack(m))!; expect(k.first).toBe('half'); expect(k.balls).toHaveLength(16); for (const bad of [null, '', '{}', '{"balls":[]}', pack(m).replace('[0,', '[99,')]) expect(unpack(bad)).toBeNull(); });
});

describe('the computer', () => {
  const decide = (m: Match, level: Level, rng: () => number) => { const t = think(m, level, rng); for (;;) { const s = t.next(); if (s.done) return s.value; } };
  const game = (levels: [Level, Level], seed: number) => { const rng = createRng(seed), m = newMatch(3, rng, (seed % 2) as 0 | 1); let n = 0; while (m.phase !== 'over' && n < 160) { const p = decide(m, levels[m.turn], rng); if (m.phase === 'place') place(m, p.x, p.y); shoot(m, p.angle, p.power, p.spin); judge(m, runOut(m.balls)); n++; } return { winner: m.winner, shots: n }; };
  it('sees an easy ball', () => { const b: Ball[] = [makeBall(0, 0, 0), makeBall(1, 8, 16)]; expect(chances(b, [1], 0, 0)[0]).toMatchObject({ n: 1, pocket: 5 }); });
  it('always finishes a game, and the good one beats the beginner', () => {
    let wins = 0, shots = 0; for (let s = 1; s <= 16; s++) { const g = game(['hard', 'easy'], s); expect(g.winner, `seed ${s}`).not.toBeNull(); wins += g.winner === 0 ? 1 : 0; shots += g.shots; } expect(wins).toBeGreaterThanOrEqual(12); expect(shots / 16).toBeLessThan(40);
  }, 60_000);
});
