import { describe, expect, it } from 'vitest';
import { INSIDE, TILES } from '../../components/home/tiles';
import { SHOWPIECES } from '../../components/home/homeLogic';
import { ALL_CHALLENGES } from '../../utils/dailyChallenge';
import { SPECIES, STAGE_DAYS } from '../../utils/petLogic';
import { ANY_PICTURE, PICTURES } from './art/pictures';
import { CHALK } from './art/chalk';
import { STOCK } from './art/goods';
import { cloudCat, pet } from './art/pets';
import { CORNERS, CURTAIN, STAGE } from './art/corners';
import { DOOR, GATE_POSTS, GATE_STREET } from './art/gate';

const GAMES = [...TILES, ...INSIDE].map(t => t.id);
const drawings = (): [string, string][] => [
  ...GAMES.map(id => [id, PICTURES[id] ?? ''] as [string, string]),
  ...Object.entries(CHALK), ...Object.entries(CORNERS),
  ...Object.entries(STOCK).map(([id, s]) => [id, s.held + s.goods.join('')] as [string, string]),
  ...SPECIES.flatMap(s => STAGE_DAYS.map((_, i) => [`${s.id} ${i}`, pet(s.id, i, true) + pet(s.id, i, false)] as [string, string])),
  ['cat', cloudCat(true) + cloudCat(false)], ['stage', STAGE + CURTAIN], ['gate', GATE_STREET + DOOR + GATE_POSTS], ['any', ANY_PICTURE],
];

describe('the drawings of the Night Market', () => {
  it('there is one for every game, and no two are the same', () => {
    for (const id of GAMES) expect(PICTURES[id], id).toBeTruthy();
    expect(new Set(GAMES.map(id => PICTURES[id])).size).toBe(GAMES.length);
  });
  it('every game that can be featured has its goods: one in the hand, six on the shelves', () => {
    for (const id of SHOWPIECES) {
      expect(STOCK[id]?.held, id).toBeTruthy();
      expect(STOCK[id]?.goods.filter(Boolean), id).toHaveLength(6);
    }
  });
  it('every daily challenge has its chalk drawing', () => {
    for (const c of ALL_CHALLENGES) expect(CHALK[c.screen], c.screen).toBeTruthy();
  });
  it('all six kinds of pet look different at every stage, asleep and awake', () => {
    const all = SPECIES.flatMap(s => STAGE_DAYS.flatMap((_, i) => [pet(s.id, i, true), pet(s.id, i, false)]));
    expect(new Set(all).size).toBe(6 * 5 * 2);
  });
  it('are drawn: no emoji, no missing numbers, every tag closed', () => {
    for (const [name, svg] of drawings()) {
      expect(svg, name).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(svg, name).not.toMatch(/NaN|undefined|\[object/);
      expect(svg.match(/<g[\s>]/g)?.length ?? 0, name).toBe(svg.match(/<\/g>/g)?.length ?? 0);
    }
  });
});
