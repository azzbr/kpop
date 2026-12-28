import { describe, it, expect } from 'vitest';
import {
  FRUITS, GAME_SECONDS, HEARTS, STORM_TICKS, TICK_HZ, bladeHits, comboMult, createSlice, pickFruit, setView, stepSlice, swipe, takeEvents, viewFor,
} from './ninjaSliceLogic';
import type { Item, Kind, SliceEvent, SliceWorld } from './ninjaSliceLogic';

const IPAD = viewFor(834, 1048), WIDE = viewFor(1194, 706), PHONE = viewFor(390, 780);
const still = (kind: Kind, x: number, y: number, fruit = 0): Item =>
  ({ id: Math.random(), kind, fruit: kind === 'fruit' ? fruit : -1, x, y, vx: 0, vy: 0, r: 60, angle: 0, spin: 0 });
const quiet = (seed = 1) => { const w = createSlice(seed, IPAD); w.nextWave = 1e9; return w; };
const run = (w: SliceWorld, ticks: number, each?: (e: SliceEvent[]) => void) => { for (let i = 0; i < ticks && !w.over; i++) { stepSlice(w); const e = takeEvents(w); each?.(e); } };

describe('ninja slice: helpers', () => {
  it('fruit odds add up to 1 and every roll gives a fruit', () => {
    expect(FRUITS.reduce((s, f) => s + f.prob, 0)).toBeCloseTo(1, 10);
    for (let r = 0; r < 1; r += 0.01) expect(FRUITS[pickFruit(r)]).toBeDefined();
    expect(pickFruit(0.9999999)).toBe(FRUITS.length - 1);
  });

  it('combo multiplier grows every 4 fruits, up to ×10', () => {
    expect([0, 3, 4, 7, 8, 36, 400].map(comboMult)).toEqual([1, 1, 2, 2, 3, 10, 10]);
  });

  it('a fast swipe that jumps over a fruit between frames still slices it', () => {
    expect(bladeHits(0, 100, 400, 100, 200, 100, 30)).toBe(true);
    expect(bladeHits(0, 100, 400, 100, 200, 200, 30)).toBe(false);
    expect(bladeHits(200, 100, 200, 100, 205, 100, 30)).toBe(true); // a tap right on the fruit
  });

  it('fruit is the same size on the glass on every screen, as a part of the short side', () => {
    for (const [w, h] of [[834, 1048], [1194, 706], [390, 780]]) {
      const v = viewFor(w, h);
      expect(Math.min(v.w, v.h)).toBeCloseTo(760);
      expect(v.w * v.scale).toBeCloseTo(w);
    }
  });
});

describe('ninja slice: a round', () => {
  it('lasts 45 seconds when nobody plays, and nothing is lost for a missed fruit', () => {
    const w = createSlice(3, IPAD);
    run(w, 99999);
    expect(w.tick).toBe(GAME_SECONDS * TICK_HZ);
    expect(w.hearts).toBe(HEARTS);
    expect(w.score).toBe(0);
  });

  it('everything thrown comes well into view and leaves again, on every screen shape', () => {
    for (const view of [IPAD, WIDE, PHONE]) for (let seed = 1; seed <= 12; seed++) {
      const w = createSlice(seed, view);
      const top = new Map<number, number>();
      let left = 1e9, right = 0, most = 0;
      while (!w.over) {
        stepSlice(w);
        for (const i of w.items) {
          top.set(i.id, Math.min(top.get(i.id) ?? 1e9, i.y));
          left = Math.min(left, i.x); right = Math.max(right, i.x);
        }
        most = Math.max(most, w.items.length);
      }
      expect(left).toBeGreaterThan(0);
      expect(right).toBeLessThan(view.w);
      expect(most).toBeLessThanOrEqual(18);
      const inAir = new Set(w.items.map(i => i.id));
      const tops = [...top].filter(([id]) => !inAir.has(id)).map(([, y]) => y / view.h);
      expect(Math.max(...tops)).toBeLessThan(0.72);
      expect(Math.min(...tops)).toBeGreaterThan(0.1);
    }
  });

  it('the same seed gives the same round', () => {
    const play = () => { const w = createSlice(9, IPAD); const seen: string[] = []; run(w, 1500, es => es.forEach(e => { if (e.type === 'launch') seen.push(`${w.tick}${e.kind}`); })); return seen.join(); };
    expect(play()).toBe(play());
  });

  it('no ink bomb comes in the first two waves, and every round has two clocks and one storm fruit', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const w = createSlice(seed, IPAD);
      const n: Record<string, number> = {};
      run(w, 99999, es => es.forEach(e => {
        if (e.type !== 'launch') return;
        n[e.kind] = (n[e.kind] ?? 0) + 1;
        if (e.kind === 'bomb') expect(w.waves).toBeGreaterThan(2);
      }));
      expect(n.clock).toBe(2);
      expect(n.storm).toBe(1);
      expect(n.bomb).toBeGreaterThan(2);
      expect(n.fruit).toBeGreaterThan(55);
    }
  });

  it('the first round ever teaches: one fruit, three in a line, then a bomb beside a fruit', () => {
    const w = createSlice(5, IPAD, true);
    const waves: Kind[][] = [];
    run(w, 420, es => es.forEach(e => { if (e.type === 'launch') (waves[w.waves] ??= []).push(e.kind); }));
    expect(waves[1]).toEqual(['fruit']);
    expect(waves[2]).toEqual(['fruit', 'fruit', 'fruit']);
    expect(waves[3].sort()).toEqual(['bomb', 'fruit']);
  });

  it('a row of fruit can be sliced with one straight swipe, and no bomb is on the line', () => {
    let rows = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const w = createSlice(seed, IPAD);
      while (!w.over && rows < 25) {
        stepSlice(w);
        const fruit = w.items.filter(i => i.kind === 'fruit' && Math.abs(i.vy) < 0.3 && i.vx === 0);
        if (fruit.length < 3 || new Set(fruit.map(f => Math.round(f.vy * 1000))).size !== 1) continue;
        rows++;
        const y = fruit[0].y;
        swipe(w, 0, y, w.view.w, y);
        const es = takeEvents(w);
        expect(es.some(e => e.type === 'bomb')).toBe(false);
        expect(es.filter(e => e.type === 'slice').length).toBeGreaterThanOrEqual(3);
      }
    }
    expect(rows).toBeGreaterThan(8);
  });
});

describe('ninja slice: slicing', () => {
  it('scores the fruit times the combo, and drops the combo after a pause', () => {
    const w = quiet();
    for (let i = 0; i < 4; i++) { w.items = [still('fruit', 300, 400)]; swipe(w, 100, 400, 500, 400); run(w, 20); }
    expect(w.score).toBe(10 + 10 + 10 + 20);
    expect(w.bestCombo).toBe(4);
    const ended: SliceEvent[] = [];
    run(w, 90, es => ended.push(...es));
    expect(w.combo).toBe(0);
    expect(ended).toContainEqual({ type: 'comboEnd', combo: 4 });
  });

  it('three fruit in one swipe pay a bonus once', () => {
    const w = quiet();
    w.items = [still('fruit', 200, 400), still('fruit', 400, 400), still('fruit', 600, 400)];
    swipe(w, 50, 400, 720, 400);
    expect(takeEvents(w).filter(e => e.type === 'slice').map(e => e.type === 'slice' && e.item.x)).toEqual([200, 400, 600]);
    const seen: SliceEvent[] = [];
    run(w, 60, es => seen.push(...es));
    expect(seen.filter(e => e.type === 'many')).toEqual([{ type: 'many', n: 3, bonus: 15, x: 600, y: 400 }]);
    expect(w.score).toBe(30 + 15);
  });

  it('two bombs under one swipe cost one heart, and the third heart ends the round', () => {
    const w = quiet();
    w.items = [still('bomb', 200, 400), still('bomb', 400, 400)];
    swipe(w, 50, 400, 720, 400);
    expect(w.hearts).toBe(HEARTS - 1);
    for (let i = 0; i < 2; i++) { run(w, 60); w.items = [still('bomb', 200, 400)]; swipe(w, 50, 400, 720, 400); }
    expect(w.over).toBe(true);
    expect(takeEvents(w)).toContainEqual({ type: 'over', why: 'hearts' });
    swipe(w, 0, 0, 999, 999);
    expect(w.hearts).toBe(0);
  });

  it('brushing the edge of a bomb is forgiven, brushing the edge of a fruit counts', () => {
    const w = quiet();
    w.items = [still('bomb', 300, 400), still('fruit', 300, 700)];
    swipe(w, 0, 350, 760, 350);
    expect(w.hearts).toBe(HEARTS);
    swipe(w, 0, 638, 760, 638);
    expect(w.sliced).toBe(1);
  });

  it('a clock adds 3 seconds; the storm fruit clears the bombs and brings only fruit', () => {
    const w = quiet();
    w.items = [still('clock', 300, 400)];
    const left = w.left;
    swipe(w, 0, 400, 700, 400);
    expect(w.left).toBe(left + 180);
    w.items = [still('storm', 300, 400), still('bomb', 300, 600)];
    swipe(w, 0, 400, 700, 400);
    expect(takeEvents(w).map(e => e.type)).toEqual(['clock', 'poof', 'storm']);
    const kinds: Kind[] = [];
    run(w, STORM_TICKS - 5, es => es.forEach(e => { if (e.type === 'launch') kinds.push(e.kind); }));
    expect(kinds.length).toBeGreaterThan(20);
    expect(new Set(kinds)).toEqual(new Set(['fruit']));
  });

  it('turning the screen keeps everything on it', () => {
    const w = createSlice(4, IPAD);
    run(w, 90);
    setView(w, WIDE);
    run(w, 200);
    for (const i of w.items) { expect(i.x).toBeGreaterThan(0); expect(i.x).toBeLessThan(WIDE.w); }
  });
});
