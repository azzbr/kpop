import { describe, it, expect } from 'vitest';
import { createRng } from '../../games/engine/rng';
import {
  DAYS, DAY_SECONDS, EXACT, MARKS, NEAR, TICK_HZ, addPearls, addTopping, createCafe, dayDone, dayOf, emptyCup, isPerfect, levelOf, newsFor, priceOf, serve, startPour, step, stopPour, whatsWrong,
} from './cloudCafeLogic';
import type { Cafe, Order } from './cloudCafeLogic';

const open = (day = 6) => createCafe(createRng(3), day);
/** Somebody at seat 0 who wants exactly this. */
function want(c: Cafe, order: Order) { c.seats[0] = { id: 99, guest: 'cat', order, patience: 600, full: 600, wrong: null, wrongFor: 0, asked: 0 }; }
const pourTo = (c: Cafe, flavour: number, to: number) => { startPour(c, flavour); while (c.pouring >= 0 && levelOf(c.cup) < to) step(c); stopPour(c); };

describe('making a drink', () => {
  it('one flavour goes to the top mark, two meet at the lower one', () => {
    expect(whatsWrong(emptyCup(), { flavours: [0], pearls: -1, topping: -1 })).toBe('empty');
    const one = (to: number) => whatsWrong({ layers: [{ flavour: 1, to }], pearls: -1, topping: -1 }, { flavours: [1], pearls: -1, topping: -1 });
    expect(one(MARKS[1])).toBeNull();
    expect(one(MARKS[1] - NEAR + 0.01)).toBeNull();
    expect(one(MARKS[1] - NEAR - 0.02)).toBe('more');
    expect(one(MARKS[1] + NEAR + 0.02)).toBe('less');
    const o: Order = { flavours: [0, 2], pearls: 1, topping: 0 }, two = (a: number, b: number) => ({ layers: [{ flavour: 0, to: a }, { flavour: 2, to: b }], pearls: 1, topping: 0 });
    expect(whatsWrong(two(...MARKS), o)).toBeNull();
    expect(whatsWrong(two(0.7, 0.82), o)).toBe('less');
    expect(whatsWrong({ ...two(...MARKS), layers: [{ flavour: 0, to: 0.42 }] }, o)).toBe('more');
    expect(whatsWrong({ ...two(...MARKS), layers: [{ flavour: 2, to: 0.42 }, { flavour: 0, to: 0.82 }] }, o)).toBe('flavour');
    expect(whatsWrong({ ...two(...MARKS), pearls: 0 }, o)).toBe('pearls');
    expect(whatsWrong({ ...two(...MARKS), topping: -1 }, o)).toBe('topping');
  });
  it('holding the tap fills the cup, letting go stops it, too much runs over', () => {
    const c = open();
    pourTo(c, 0, 0.4);
    const level = levelOf(c.cup);
    expect(level).toBeGreaterThan(0.39);
    for (let i = 0; i < 20; i++) step(c);
    expect(levelOf(c.cup)).toBe(level);
    startPour(c, 0); // the same flavour goes on, it isn't a second layer
    expect(c.cup.layers).toHaveLength(1);
    let spilled = false;
    for (let i = 0; i < 90; i++) { step(c); spilled ||= c.events.some(e => e.type === 'spill'); }
    expect(spilled).toBe(true);
    expect(c.cup).toEqual(emptyCup());
  });
  it('a quick tap pours nothing, a third flavour does not fit, and extras can be taken out again', () => {
    const c = open();
    startPour(c, 0); stopPour(c);
    expect(c.cup.layers).toHaveLength(0);
    pourTo(c, 0, 0.2); pourTo(c, 1, 0.4);
    expect(startPour(c, 2)).toBe(false);
    addPearls(c, 1); expect(c.cup.pearls).toBe(1);
    addPearls(c, 1); expect(c.cup.pearls).toBe(-1);
    addTopping(c, 2); addTopping(c, 0); expect(c.cup.topping).toBe(0);
    const first = open(1);
    expect(startPour(first, 4)).toBe(false); // not on the menu yet
    addTopping(first, 0); expect(first.cup.topping).toBe(-1);
  });
});

describe('serving', () => {
  it('pays the price, a tip for being quick, a perfect pour and a streak', () => {
    const c = open(), o: Order = { flavours: [1], pearls: 0, topping: -1 };
    for (const streak of [0, 1, 2]) {
      want(c, o);
      c.cup = { layers: [{ flavour: 1, to: MARKS[1] }], pearls: 0, topping: -1 };
      const before = c.score;
      expect(serve(c, 0)).toBe(true);
      expect(c.score - before).toBe(priceOf(o) + 15 + 10 + streak * 2);
      expect(c.seats[0]).toBeNull();
      expect(c.cup).toEqual(emptyCup());
    }
    expect(isPerfect({ layers: [{ flavour: 0, to: MARKS[1] - EXACT - 0.02 }], pearls: -1, topping: -1 })).toBe(false);
  });
  it('a wrong drink costs nothing: they stay, and show what is different', () => {
    const c = open();
    want(c, { flavours: [1], pearls: 0, topping: -1 });
    c.streak = 3; c.cup = { layers: [{ flavour: 1, to: MARKS[1] }], pearls: -1, topping: -1 };
    expect(serve(c, 0)).toBe(false);
    expect(c.seats[0]!.wrong).toBe('pearls');
    expect([c.streak, c.score, c.cup.layers.length]).toEqual([3, 0, 1]);
    for (let i = 0; i < TICK_HZ * 2; i++) step(c);
    expect(c.seats[0]!.wrong).toBeNull();
    expect(serve(c, 1) || serve(c, 2)).toBe(false);
  });
});

describe('the day', () => {
  it('friends come one after another, never two of the same, and leave when they wait too long', () => {
    const c = open(); let most = 0, left = 0;
    while (!c.over) {
      step(c);
      const here = c.seats.filter(f => f).map(f => f!.guest);
      expect(new Set(here).size).toBe(here.length);
      most = Math.max(most, here.length);
      left += c.events.filter(e => e.type === 'leave').length;
    }
    expect(most).toBe(3);
    expect(left).toBe(c.lost);
    expect(c.lost).toBeGreaterThan(3);
    expect(c.tick).toBe(DAY_SECONDS * TICK_HZ);
    expect(dayDone(c)).toBe(false);
  });
  it('orders only use what is on the menu of that day', () => {
    for (let day = 1; day <= DAYS.length; day++) for (let seed = 0; seed < 6; seed++) {
      const c = createCafe(createRng(seed), day), m = dayOf(day);
      while (!c.over) { step(c); for (const e of c.events) if (e.type === 'arrive') { const f = c.seats[e.seat]!; expect(Math.max(...f.order.flavours)).toBeLessThan(m.flavours); expect(new Set(f.order.flavours).size).toBe(f.order.flavours.length); expect(f.order.pearls).toBeLessThan(m.pearls); expect(f.order.topping).toBeLessThan(m.toppings); if (!m.two) expect(f.order.flavours).toHaveLength(1); } }
    }
  });
  it('every new day brings something, until the menu is complete', () => {
    for (let day = 2; day <= DAYS.length; day++) expect(newsFor(day)).not.toBe('');
    expect(newsFor(DAYS.length + 1)).toBe('');
    expect(dayOf(40)).toBe(DAYS[DAYS.length - 1]);
  });
});
