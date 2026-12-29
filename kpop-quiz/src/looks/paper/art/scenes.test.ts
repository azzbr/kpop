import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { INSIDE, TILES } from '../../../components/home/tiles';
import { SHOWPIECES } from '../../../components/home/homeLogic';
import { SPECIES } from '../../../utils/petLogic';
import { FEATURED } from './featured';
import Pet from './Pet';
import Scene from './Scene';
import { SCENE_IDS } from './sceneList';
import { plain } from '../parts/words';

describe('Paper Town has a picture for everything', () => {
  it('draws every game, also the ones inside a menu, and nothing that is gone', () => {
    const games = [...TILES, ...INSIDE].map(t => t.id as string).sort();
    expect([...SCENE_IDS].sort()).toEqual(games);
    const seen = new Set(TILES.map(t => renderToStaticMarkup(createElement(Scene, { id: t.id }))));
    expect(seen.size).toBe(TILES.length);
  });
  it('has a large picture for every game of the day', () => {
    expect(Object.keys(FEATURED).sort()).toEqual([...SHOWPIECES].sort());
  });
  it('draws all six pets at all five stages, each one different', () => {
    const seen = new Set(SPECIES.flatMap(s => s.stages.map((_, stage) => renderToStaticMarkup(createElement(Pet, { species: s.id, stage })))));
    expect(seen.size).toBe(SPECIES.length * 5);
  });
  it('has no broken numbers and no words in its pictures', () => {
    for (const t of [...TILES, ...INSIDE]) {
      const svg = renderToStaticMarkup(createElement(Scene, { id: t.id }));
      expect(svg, t.id).not.toMatch(/NaN|undefined|<text/);
    }
  });
});

describe('words without emoji', () => {
  it('drops the emoji and turns dashes into full stops', () => {
    expect(plain('Swipe gems to match 3 or more. Make ⚡ power gems!')).toBe('Swipe gems to match 3 or more. Make power gems!');
    expect(plain('Write your own quiz — then host it!')).toBe('Write your own quiz. Then host it!');
    expect(plain('🔓 Secret found! (1/7)')).toBe('Secret found! (1/7)');
    for (const t of TILES) expect(plain(t.description), t.id).not.toMatch(/\p{Extended_Pictographic}|—/u);
  });
});
