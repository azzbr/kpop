import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { INSIDE, TILES } from '../../components/home/tiles';
import { safeName } from '../../online/names';
import { frameFor } from './frame';
import { ANIMALS, FUN_NAMES, readMe } from './me';
import { PLACES } from './places';
import { moodAt } from './three/mood';
import { ISLES, reach } from './three/shore';
import { between, boxOf, eyeFor, project } from './three/view';

const SIZES: [string, number, number][] = [['iPad', 834, 1194], ['iPad sideways', 1194, 834], ['iPad mini', 744, 1133], ['large iPad', 1024, 1366], ['large iPad sideways', 1366, 1024], ['phone', 390, 844], ['small phone', 360, 640], ['phone sideways', 844, 390], ['laptop', 1440, 900], ['wide screen', 1920, 1080]];

describe.each(SIZES)('the sea on a %s (%i × %i)', (_name, w, h) => {
  const f = frameFor(w, h, 0, 0), eye = eyeFor('sea', f.plan, f.sea), boxes = ISLES.map(i => boxOf(i, eye, f.plan));
  it('shows all six islands between the bar and the cards, big enough for a finger', () => {
    for (const b of boxes) {
      expect(b.x).toBeGreaterThan(-6); expect(b.x + b.w).toBeLessThan(w + 6);
      expect(b.y).toBeGreaterThan(f.top - 12); expect(b.y + b.h).toBeLessThan(h - f.dock + 6);
      expect(Math.min(b.w, b.h)).toBeGreaterThan(56);
    }
  });
  it('keeps the middle of every island free of the others', () => {
    boxes.forEach((a, i) => boxes.forEach((b, j) => { if (i === j) return; const x = b.x + b.w / 2, y = b.y + b.h / 2; expect(x > a.x + 8 && x < a.x + a.w - 8 && y > a.y + 8 && y < a.y + a.h - 8, `${ISLES[j]} under ${ISLES[i]}`).toBe(false); }));
  });
  it('leaves room for one island above or beside its cards', () => {
    for (const i of ISLES) { const e = eyeFor(i, f.plan, f.isle), b = boxOf(i, e, f.plan), x = b.x + b.w / 2, y = b.y + b.h / 2; expect(x > f.cards.x && y > f.cards.y, `${i} is under the cards`).toBe(false); expect(b.w).toBeGreaterThan(90); }
  });
});

describe('the camera', () => {
  it('puts a place where Three.js puts it, so signs and islands agree', () => {
    const f = frameFor(1194, 834), e = eyeFor('door', f.plan, f.door), c = new THREE.PerspectiveCamera(e.fov, f.w / f.h, 0.5, 400), v = new THREE.Vector3();
    c.position.set(e.to[0] + Math.sin(e.yaw) * Math.cos(e.pitch) * e.far, e.to[1] + Math.sin(e.pitch) * e.far, e.to[2] + Math.cos(e.yaw) * Math.cos(e.pitch) * e.far); c.lookAt(...e.to); c.setViewOffset(f.w, f.h, e.shift[0], e.shift[1], f.w, f.h); c.updateMatrixWorld();
    for (const p of [[0, 0, 0], [3, 1.2, -4], [-7, 0, 2]] as [number, number, number][]) { v.set(...p).project(c); const [x, y] = project(e, f.w, f.h, ...p); expect(x).toBeCloseTo((v.x * 0.5 + 0.5) * f.w, 1); expect(y).toBeCloseTo((0.5 - v.y * 0.5) * f.h, 1); }
  });
  it('starts and ends a flight exactly where it should', () => {
    const f = frameFor(834, 1194), a = eyeFor('door', f.plan, f.door), b = eyeFor('sea', f.plan, f.sea);
    for (const [t, e] of [[0, a], [1, b]] as const) { const m = between(a, b, t); expect(m.far).toBeCloseTo(e.far, 5); expect(m.to[2]).toBeCloseTo(e.to[2], 5); expect(m.pitch).toBeCloseTo(e.pitch, 5); }
  });
});

describe('what lives there', () => {
  it('has a cover for every game, also the ones inside another', () => {
    const missing = [...TILES, ...INSIDE].filter(t => !existsSync(new URL(`./posters/${t.id}.webp`, import.meta.url))).map(t => t.id);
    expect(missing).toEqual([]);
  });
  it('gives every section a place, and every beach a shore that never breaks off', () => {
    expect(new Set(TILES.map(t => t.category)).size).toBe(Object.keys(PLACES).length);
    for (const i of ISLES) for (let a = 0; a < 6.28; a += 0.05) { expect(reach(i, a)).toBeGreaterThan(2); expect(reach(i, a)).toBeLessThan(3.1); }
  });
  it('knows her hero again, and never a broken one', () => {
    expect(readMe('{"who":"frog","coat":"blue"}')).toEqual({ who: 'frog', coat: 'blue' });
    for (const bad of [null, '', '{', '7', '{"who":"dragon","coat":"<b>"}']) expect(readMe(bad)).toEqual({ who: 'cat', coat: 'pink' });
    expect(ANIMALS).toHaveLength(6);
  });
  it('offers only names that friends may see', () => { for (const n of FUN_NAMES) expect(safeName(n)).toBe(n); });
  it('follows the clock', () => { expect([3, 7, 12, 18, 22].map(h => moodAt(h).id)).toEqual(['night', 'morning', 'day', 'evening', 'night']); });
});
