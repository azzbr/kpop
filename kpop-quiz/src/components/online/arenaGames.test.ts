import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ARENA_GAMES, ARENA_GROUPS, playersText, topPicks } from './arenaGames';
import { GAME_OPTIONS } from './arenaOptions';

const hub = readFileSync(join(__dirname, 'OnlineHub.tsx'), 'utf8');

describe('Friends Arena games', () => {
  it('has 28 games with unique ids, titles and icons, each with a screen', () => {
    expect(ARENA_GAMES).toHaveLength(28);
    for (const key of ['id', 'title', 'icon'] as const) expect(new Set(ARENA_GAMES.map(g => g[key])).size, key).toBe(28);
    for (const g of ARENA_GAMES) expect(hub.includes(`${g.id}: lazy(`), g.id).toBe(true);
    expect(hub.match(/: lazy\(/g)).toHaveLength(28);
  });
  it('every group is used and every game is in one', () => {
    for (const g of ARENA_GROUPS) expect(ARENA_GAMES.some(x => x.group === g.id), g.id).toBe(true);
    for (const x of ARENA_GAMES) expect(ARENA_GROUPS.some(g => g.id === x.group), x.id).toBe(true);
  });
  it('the six first picks can be played by the players they are shown to', () => {
    for (const n of [2, 3, 6, 10]) {
      const picks = topPicks(n);
      expect(new Set(picks).size).toBe(6);
      for (const id of picks) {
        const g = ARENA_GAMES.find(x => x.id === id)!;
        expect(g.min, id).toBeLessThanOrEqual(n);
        expect(g.max, id).toBeGreaterThanOrEqual(n);
      }
    }
  });
  it('options belong to games that exist', () => {
    for (const id of Object.keys(GAME_OPTIONS)) expect(ARENA_GAMES.some(g => g.id === id), id).toBe(true);
  });
  it('says how many can play', () => {
    expect(playersText({ min: 2, max: 2 })).toBe('2 players');
    expect(playersText({ min: 3, max: 12 })).toBe('3–12 players');
  });
});
