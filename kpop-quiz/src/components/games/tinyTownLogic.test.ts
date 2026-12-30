import { describe, it, expect } from 'vitest';
import { KINDS, MAX_FLOORS, SIZE, WISHES, biggest, build, count, kindsFor, newTown, pack, progress, sidesOf, unpack } from './tinyTownLogic';
import type { Kind, Town } from './tinyTownLogic';

/** Draws a town from letters, starting in the top left corner. */
const KEY: Record<string, Kind> = { '.': 'grass', r: 'road', h: 'house', t: 'tree', f: 'flowers', w: 'water', l: 'lamp', s: 'shop', o: 'fountain', m: 'windmill', p: 'playground', L: 'lighthouse', c: 'clock', W: 'wheel', b: 'balloon' };
const town = (...rows: string[]): Town => { const t = newTown(); rows.forEach((row, y) => [...row].forEach((k, x) => build(t, y * SIZE + x, KEY[k]))); return t; };
const wish = (id: string) => WISHES.find(w => w.id === id)!;
const granted = (id: string, t: Town) => progress(t, wish(id)) >= wish(id).need;

describe('building', () => {
  it('a house grows a floor with every tap, up to the top', () => {
    const t = newTown();
    for (let i = 0; i < 9; i++) build(t, 4, 'house', 2);
    expect(t[4]).toEqual({ kind: 'house', floors: MAX_FLOORS, color: 2 });
    expect(build(t, 4, 'house')).toBe(false);
    expect(build(t, 5, 'tree')).toBe(true);
    expect(build(t, 5, 'tree')).toBe(false);
  });
  it('a road over water is a bridge, and taking it away leaves the water', () => {
    const t = newTown();
    build(t, 0, 'water'); build(t, 0, 'road');
    expect(t[0]).toMatchObject({ kind: 'road', bridge: true });
    build(t, 0, 'grass');
    expect(t[0].kind).toBe('water');
    build(t, 0, 'grass');
    expect(t[0].kind).toBe('grass');
  });
  it('sides stop at the edge, and groups only join side by side', () => {
    expect(sidesOf(0).sort((a, b) => a - b)).toEqual([1, SIZE]);
    expect(sidesOf(SIZE + 1)).toHaveLength(4);
    expect(biggest(town('ww.', 'w.w', '..w'), q => q.kind === 'water')).toBe(3);
  });
});

describe('the wishes', () => {
  it('every wish can be granted with what is there by then, and none is granted on an empty island', () => {
    const plans: Record<string, Town> = {
      home: town('h'), path: town('rrrr'), street: town('hhh', 'rrr'), trees: town('ttttt'), pond: town('ww', 'ww'), shop: town('rs'),
      tall: (() => { const t = newTown(); for (let i = 0; i < 3; i++) build(t, 0, 'house'); return t; })(),
      blooms: town('ffffff'), park: town('.t.', 'fof'), bridge: (() => { const t = town('w'); build(t, 0, 'road'); return t; })(), lights: town('llll', 'rrrr'), play: town('hph'),
      village: town('hhhhhhhhh', 'h'), lake: town('www', 'www', 'www'), coast: town('wLw'), centre: town('scs', 'rrr'), fair: town('Ws'), full: town(...Array(SIZE).fill('t'.repeat(SIZE))),
    };
    WISHES.forEach((w, i) => {
      expect(plans[w.id], w.id).toBeDefined();
      expect(granted(w.id, plans[w.id]), w.id).toBe(true);
      expect(granted(w.id, newTown()), w.id).toBe(false);
      const can = new Set<Kind>([...kindsFor(i), 'grass']);
      for (const q of plans[w.id]) expect(can.has(q.kind), `${w.id} needs ${q.kind}`).toBe(true);
    });
  });
  it('nearly is not enough', () => {
    expect(granted('street', town('hhh', '.r.'))).toBe(false); // only one of them is at the road
    expect(granted('street', town('h.h.h', 'r.r.r'))).toBe(false); // three roads, not one
    expect(granted('coast', town('wL'))).toBe(false);
    expect(granted('centre', town('sc.', 'rrr'))).toBe(false);
    expect(progress(town('sc.', 'rrr'), wish('centre'))).toBe(2);
  });
  it('ids are different and everything can be unlocked', () => {
    expect(new Set(WISHES.map(w => w.id)).size).toBe(WISHES.length);
    expect(new Set(kindsFor(WISHES.length)).size).toBe(KINDS.length - 1);
  });
});

describe('saving', () => {
  it('comes back the same, and a broken save is an empty island', () => {
    const t = town('hrw', 'tfs'); build(t, 0, 'house'); build(t, 2, 'road'); t[5].color = 3;
    expect(unpack(pack(t))).toEqual(t);
    expect(count(unpack('nonsense'), 'grass')).toBe(SIZE * SIZE);
    expect(unpack(null)).toEqual(newTown());
    expect(unpack('zzz'.repeat(SIZE * SIZE))).toEqual(newTown());
  });
});
