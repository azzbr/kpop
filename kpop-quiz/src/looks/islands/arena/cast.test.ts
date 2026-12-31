import { describe, expect, it } from 'vitest';
import { ARENA_GAMES, ARENA_GROUPS } from '../../../components/online/arenaGames';
import { GAME_OPTIONS } from '../../../components/online/arenaOptions';
import { REACTIONS } from '../../../online/useReactions';
import { plain } from '../../../utils/plain';
import { ANIMALS } from '../look';
import { HEROES } from '../me';
import { FULL, LIGHT, columns, heroOf, ranks } from './cast';
import { SIGNS } from './signs';

describe('which hero stands for a player', () => {
  it('is the animal of the avatar, so friends see the hero she chose', () => { for (const h of HEROES) { expect(heroOf({ id: 'x', emoji: ANIMALS[h] })).toBe(h); expect(LIGHT[h]).toMatch(/^#/); } });
  it('comes from the id for any other avatar: always the same one, and all six are used', () => {
    const ids = Array.from({ length: 300 }, (_, i) => `p${i}m9x${i * 37}`), of = (id: string) => heroOf({ id, emoji: '🎤' });
    for (const id of ids) expect(of(id)).toBe(of(id));
    for (const h of HEROES) expect(ids.filter(id => of(id) === h).length, h).toBeGreaterThan(25);
  });
  it('stands everybody in at most two rows', () => { for (let n = 1; n <= FULL; n++) for (const narrow of [true, false]) { const c = columns(n, narrow); expect(Math.ceil(n / c)).toBeLessThanOrEqual(2); expect(c).toBeLessThanOrEqual(4); } });
});
describe('tonight’s leaderboard', () => {
  it('has the best first, shares a place at the same points, and leaves out who has gone', () => {
    const s = { a: { pts: 4, wins: 0 }, b: { pts: 6, wins: 2 }, c: { pts: 4, wins: 1 }, d: { pts: 9, wins: 3 } };
    expect(ranks(s, ['a', 'b', 'c']).map(r => [r.id, r.place])).toEqual([['b', 1], ['c', 2], ['a', 2]]);
  });
});
describe('the wall of signs', () => {
  it('has a drawing for every game', () => { for (const g of ARENA_GAMES) expect(SIGNS[g.id]?.[0].length, g.id).toBeGreaterThan(20); expect(Object.keys(SIGNS)).toHaveLength(ARENA_GAMES.length); });
  it('writes every name and option without emoji, and none of them is empty', () => {
    const all = [...ARENA_GAMES.flatMap(g => [g.title, g.desc]), ...ARENA_GROUPS.map(g => g.title), ...Object.values(GAME_OPTIONS).flatMap(l => l!.flatMap(o => [o.label, ...o.choices.map(c => c.label)]))];
    for (const t of all) { expect(plain(t), t).not.toMatch(/\p{Extended_Pictographic}/u); expect(plain(t).length, t).toBeGreaterThan(1); expect(plain(t)).toBe(plain(t).trim()); }
    expect(plain('Letter hints, 👍 likes, and save')).toBe('Letter hints, likes, and save');
    expect(plain('Room not found — check the code! 🔍')).toBe('Room not found — check the code!');
    expect(plain('⭐ Gold star for Ada!')).toBe('Gold star for Ada!');
    for (const e of REACTIONS) expect(plain(e)).toBe('');
  });
  it('gives the choices of one question different names', () => { for (const l of Object.values(GAME_OPTIONS)) for (const o of l!) expect(new Set(o.choices.map(c => plain(c.label))).size, o.label).toBe(o.choices.length); });
});
