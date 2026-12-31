import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { INSIDE, TILES } from '../../components/home/tiles';
import { safeName } from '../../online/names';
import { frameFor, standFor } from './frame';
import { FUN_NAMES, HEROES, readMe } from './me';
import { PLACES } from './places';
import { ISLES, SEA, WORLDS, between, boxOf, eyeFor, heroEye, project } from './three/view';

const SIZES: [string, number, number][] = [['iPad', 834, 1194], ['iPad sideways', 1194, 834], ['iPad mini', 744, 1133], ['iPad mini sideways', 1133, 744], ['large iPad', 1024, 1366], ['large iPad sideways', 1366, 1024], ['phone', 390, 844], ['small phone', 360, 640], ['phone sideways', 844, 390], ['laptop', 1440, 900], ['wide screen', 1920, 1080]];

describe.each(WORLDS)('the world %s', world => {
  describe.each(SIZES)('on a %s (%i × %i)', (_name, w, h) => {
    const f = frameFor(w, h, 0, 0, 0, 0, world), boxes = ISLES.map(i => boxOf(i, f.plan)), inside = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
    it('shows all six places between the bar and the cards, big enough for a finger', () => {
      boxes.forEach((b, n) => { expect(b.x, ISLES[n]).toBeGreaterThan(-12); expect(b.x + b.w, ISLES[n]).toBeLessThan(w + 12); expect(b.y + b.h, ISLES[n]).toBeLessThan(h - f.dock + 4); expect(b.y, ISLES[n]).toBeGreaterThan(f.top - f.h * 0.14); expect(b.w).toBeGreaterThan(80); expect(b.h, ISLES[n]).toBeGreaterThan(56); });
    });
    it('gives every sign to its own place: no other button lies on it', () => {
      boxes.forEach((a, i) => boxes.forEach((b, j) => { if (i !== j) expect(inside(b, a.x + a.w / 2, a.y + a.h - 24), `the sign of ${ISLES[i]} under ${ISLES[j]}`).toBe(false); }));
    });
    it('keeps the signs apart from each other and from the hero', () => {
      const tall = f.shape === 'flat' ? 26 : 52, wide = f.shape === 'flat' ? 118 : f.shape === 'phone' ? 142 : 168, signs = ISLES.map((_, n) => ({ x: boxes[n].x + boxes[n].w / 2, y: boxes[n].y + boxes[n].h - tall / 2 }));
      signs.forEach((a, i) => signs.forEach((b, j) => { if (i < j) expect(Math.abs(a.x - b.x) > wide * 0.86 || Math.abs(a.y - b.y) > tall, `${ISLES[i]} and ${ISLES[j]}`).toBe(true); }));
      signs.forEach((a, i) => expect(inside(f.hero, a.x - wide * 0.3, a.y), `${ISLES[i]} on the hero`).toBe(false));
    });
    it('puts the 3D place where the page has its sign', () => {
      for (const i of ISLES) { const s = f.plan.at[i], [x, y] = project(f.plan.home, w, h, s.x, s.y, s.z), [r] = project(f.plan.home, w, h, s.x + 25 * s.s, s.y, s.z); expect(x).toBeCloseTo(f.plan.on[i].x, 0); expect(y).toBeCloseTo(f.plan.on[i].y, 0); expect(r - x).toBeCloseTo(f.plan.on[i].r, -1); if (world === 'city') expect(s.y).toBeCloseTo(SEA, 3); }
    });
    it('never puts a place so close to the horizon that it stands behind the skyline', () => { for (const i of ISLES) { const s = f.plan.at[i], e = f.plan.home, c = [e.to[0] + Math.sin(e.yaw) * Math.cos(e.pitch) * e.far, e.to[2] + Math.cos(e.yaw) * Math.cos(e.pitch) * e.far]; expect(Math.hypot(s.x - c[0], s.z - c[1]), i).toBeLessThan(1700); } });
    it('leaves room for one island and the hero above or beside its cards', () => {
      for (const i of ISLES) { const e = eyeFor(i, f.plan, f.isle), s = f.plan.at[i], [x, y] = project(e, w, h, s.x, s.y, s.z); expect(x > f.cards.x && y > f.cards.y, `${i} is under the cards`).toBe(false); }
      for (const at of ['door', 'sea', 'arcade'] as const) { const r = standFor(f, at), e = heroEye(w, h, r), [, top] = project(e, w, h, 0, 1.9, 0), [x, feet] = project(e, w, h, 0, 0, 0); expect(top).toBeGreaterThan(r.y - 12); expect(feet).toBeLessThan(r.y + r.h + 4); expect(x).toBeGreaterThan(r.x); expect(x).toBeLessThan(r.x + r.w); }
    });
  });
});

describe('the camera', () => {
  it('puts a place where Three.js puts it, so signs and islands agree', () => {
    const f = frameFor(1194, 834), e = eyeFor('quiz', f.plan, f.isle), c = new THREE.PerspectiveCamera(e.fov, f.w / f.h, 0.5, 9000), v = new THREE.Vector3();
    c.position.set(e.to[0] + Math.sin(e.yaw) * Math.cos(e.pitch) * e.far, e.to[1] + Math.sin(e.pitch) * e.far, e.to[2] + Math.cos(e.yaw) * Math.cos(e.pitch) * e.far); c.lookAt(...e.to); c.setViewOffset(f.w, f.h, e.shift[0], e.shift[1], f.w, f.h); c.updateMatrixWorld();
    for (const i of ISLES) { const s = f.plan.at[i]; v.set(s.x, s.y, s.z).project(c); if (v.z > 1) continue; const [x, y] = project(e, f.w, f.h, s.x, s.y, s.z); expect(x).toBeCloseTo((v.x * 0.5 + 0.5) * f.w, 0); expect(y).toBeCloseTo((0.5 - v.y * 0.5) * f.h, 0); }
  });
  it('starts and ends a flight exactly where it should', () => {
    const f = frameFor(834, 1194), a = eyeFor('door', f.plan, f.sea), b = eyeFor('sea', f.plan, f.sea);
    for (const [t, e] of [[0, a], [1, b]] as const) { const m = between(a, b, t); expect(m.far).toBeCloseTo(e.far, 5); expect(m.to[2]).toBeCloseTo(e.to[2], 5); expect(m.pitch).toBeCloseTo(e.pitch, 5); }
  });
});

describe('what lives there', () => {
  it('has a cover for every game, also the ones inside another', () => {
    const missing = [...TILES, ...INSIDE].filter(t => !existsSync(new URL(`./posters/${t.id}.webp`, import.meta.url))).map(t => t.id);
    expect(missing).toEqual([]);
  });
  it('has every model and every picture it asks for', () => {
    const at = (f: string) => existsSync(new URL(`../../../public/models/islands/${f}`, import.meta.url)), missing: string[] = [], need = (f: string) => { if (!at(f)) missing.push(f); };
    for (const n of ['city', 'sky', 'pad', 'rock']) need(`${n}.bin`);
    for (const w of WORLDS) { need(`pictures/${w}.webp`); need(`pictures/${w}-back.webp`); for (const i of ISLES) need(`pictures/${w}-${i}.webp`); for (const a of HEROES) { need(`${w}-${a}.bin`); need(`pictures/${w}-${a}.webp`); need(`pictures/${w}-${a}-face.webp`); } }
    expect(missing).toEqual([]);
  });
  it('gives every section a place', () => { expect(new Set(TILES.map(t => t.category)).size).toBe(Object.keys(PLACES).length); });
  it('knows her hero again, and never a broken one', () => {
    expect(readMe('{"who":"dragon","coat":"blue","world":"sky"}')).toEqual({ who: 'dragon', coat: 'blue', world: 'sky' });
    for (const bad of [null, '', '{', '7', '{"who":"panda","coat":"<b>"}']) expect(readMe(bad)).toEqual({ who: 'cat', coat: 'pink', world: 'city' });
  });
  it('offers only names that friends may see', () => { for (const n of FUN_NAMES) expect(safeName(n)).toBe(n); });
});
