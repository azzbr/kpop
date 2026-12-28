import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RETIRED_GAMES, retiredStars } from './retiredGames';
import { GAME_BADGES, visibleBadges } from './gameBadges';
import { MASTERY, totalStars } from './mastery';
import { WEEKLY_ROTATION } from '../utils/weeklyGame';
import { ALL_CHALLENGES } from '../utils/dailyChallenge';
import { QUESTS } from './quests';
import { CARD_GAMES, defaultCard, parseCard } from './playerCard';
import { gameName } from '../components/trophyRoomLogic';

const ids = Object.keys(RETIRED_GAMES);

describe('retired games', () => {
  it('are really gone: no screen, stars, game of the week, daily challenge or quest leads to one', () => {
    const app = readFileSync(join(__dirname, '../App.tsx'), 'utf8');
    for (const id of ids) {
      expect(app.includes(`${id}: lazy(`), id).toBe(false);
      expect(MASTERY[id], id).toBeUndefined();
      expect(WEEKLY_ROTATION, id).not.toContain(id);
      expect(ALL_CHALLENGES.some(c => c.gameId === id || (c.screen as string) === id), id).toBe(false);
      expect(QUESTS.some(q => (q.screen as string) === id), id).toBe(false);
      expect(CARD_GAMES.some(g => g.id === id), id).toBe(false);
    }
    expect(existsSync(join(__dirname, '../components/BattleArena.tsx'))).toBe(false);
  });

  it('keep their names in the Trophy Room', () => {
    for (const id of ids) expect(gameName(id)).toMatchObject({ name: RETIRED_GAMES[id].name });
  });

  it('keep earned badges on the shelf and hide the rest', () => {
    const none = visibleBadges([]).map(b => b.id);
    expect(none).not.toContain('rl_100');
    expect(visibleBadges(['rl_100']).map(b => b.id)).toContain('rl_100');
    expect(visibleBadges(['rl_100'])).toHaveLength(none.length + 1);
    expect(GAME_BADGES.filter(b => b.game in RETIRED_GAMES).length).toBeGreaterThan(10);
  });

  it('keep earned stars in the total', () => {
    expect(retiredStars({ rocket_launch: 520, pattern_memory: 12, paper_clash: 999 })).toBe(5);
    const all = totalStars({});
    expect(totalStars({ rocket_launch: 520 })).toEqual({ have: 2, of: all.of + 2 });
  });

  it('a Player Card with a retired favourite game still loads', () => {
    const card = { ...defaultCard('2026-10-05'), game: 'rocket_launch', avatar: '🐼' };
    expect(parseCard(card)).toEqual({ ...card, game: CARD_GAMES[0].id });
  });
});
