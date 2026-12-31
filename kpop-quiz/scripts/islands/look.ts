// Shows the two worlds without the pages: for a look while building, and for the pictures of the drawn
// version (scripts/makeIslandPictures.mjs). Opened by a script through the dev server, never shipped.
import { frameFor, standFor } from '../../src/looks/islands/frame';
import { World } from '../../src/looks/islands/three/world';
import * as THREE from 'three';
import { Lens } from '../../src/components/games/ludo/three/lens';
import { newShared } from '../../src/components/games/ludo/three/models';
import { paint } from '../../src/components/games/ludo/three/surfaces';
import { makeCity } from '../../src/looks/islands/three/city';
import { Stand } from '../../src/looks/islands/three/hero';
import type { Realm } from '../../src/looks/islands/three/kit';
import { makeSkies } from '../../src/looks/islands/three/skies';
import { ISLES, SEA, planFor } from '../../src/looks/islands/three/view';
import type { Isle, Where, WorldId } from '../../src/looks/islands/three/view';
import type { Hero, Me } from '../../src/looks/islands/me';

let w: World | null = null, last = '';
/** One picture: `where` on a page of this size, `t` seconds after getting there. */
export async function look(me: Me, width: number, height: number, where: Where, t = 0.5) {
  const f = frameFor(width, height, 0, 0, 0, 0, me.world), room = where === 'door' ? f.door : where === 'sea' ? f.sea : f.isle, key = JSON.stringify(me), t0 = performance.now(), log: Record<string, unknown> = {};
  if (!w) { const c = document.createElement('canvas'); document.body.append(c); w = new World(c); w.hold(); w.onLost = () => { log.lost = true; }; }
  if (key !== last) { await w.enter(me.world, me); last = key; log.enter = Math.round(performance.now() - t0); }
  w.size(f.plan, room, standFor(f, where)); w.go(where, room, standFor(f, where), true); const t1 = performance.now(); w.step(t); log.step = Math.round(performance.now() - t1);
  return { url: w.canvas.toDataURL('image/png'), info: { ...log, ...w.info() } };
}
export const open = () => Promise.resolve();

// ── pictures for the drawn version: cut out, so they can stand anywhere on the page ──

const FILM: Record<WorldId, [number, number, number, number]> = { city: [1.5, 1.0, 1.1, 1.1], sky: [1.0, 1.45, 0.86, 1.24] };
let gl: THREE.WebGLRenderer | null = null, lens: Lens, realm: Realm, stand: Stand, world: WorldId | null = null, box: Isle | null = null;
function ready(w: WorldId) {
  if (!gl) { gl = new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; lens = new Lens(gl); lens.grain = 0; }
  if (world !== w) { realm?.dispose(); realm = w === 'city' ? makeCity(gl, { sky: 2048 }) : makeSkies(gl, { sky: 2048, shadow: 4096, clouds: 16 }); world = w; box = null; [lens.bloom, lens.from, lens.light, lens.vivid] = FILM[w]; const shared = newShared(); shared.bumps.value = paint(gl, 'bumps', 512).normal; stand = new Stand(shared, { x: 0, y: 0, w: 1, h: 1 }); stand.scene.environment = realm.env; }
}
const camera = (e: { to: [number, number, number]; pitch: number; yaw: number; far: number; fov: number; shift: [number, number] }, w: number, h: number) => { const c = new THREE.PerspectiveCamera(e.fov, w / h, Math.max(0.3, e.far * 0.05), e.far + 9000), cp = Math.cos(e.pitch); c.position.set(e.to[0] + Math.sin(e.yaw) * cp * e.far, e.to[1] + Math.sin(e.pitch) * e.far, e.to[2] + Math.cos(e.yaw) * cp * e.far); c.lookAt(...e.to); c.setViewOffset(w, h, e.shift[0], e.shift[1], w, h); c.updateMatrixWorld(); return c; };
/** Twice as large, then down: smooth edges. `cut` = only what stands there, with nothing behind it. */
function take(s: THREE.Scene, c: THREE.Camera, w: number, h: number, cut: boolean, q: number) {
  const W = w * 2, H = h * 2, one = document.createElement('canvas'), g = one.getContext('2d')!; one.width = w; one.height = h; gl!.setPixelRatio(1); gl!.setSize(W, H, false); lens.size(W, H, 4); lens.focus.z = 0; lens.band.set(-1, 2); gl!.setClearColor(0, 1); lens.shoot(s, c, 0); g.drawImage(gl!.domElement, 0, 0, w, h);
  if (cut) {
    const rgb = g.getImageData(0, 0, w, h), hidden: THREE.Object3D[] = []; s.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (o.visible && m && !Array.isArray(m) && (m.transparent || o.type === 'LineSegments')) { o.visible = false; hidden.push(o); } });
    s.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }); const env = s.background; s.background = null; gl!.setRenderTarget(null); gl!.setClearColor(0, 1); gl!.clear(); gl!.render(s, c); s.overrideMaterial = null; s.background = env; hidden.forEach(o => { o.visible = true; }); g.clearRect(0, 0, w, h); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(gl!.domElement, 0, 0, w, h); const mask = g.getImageData(0, 0, w, h);
    for (let i = 0; i < rgb.data.length; i += 4) { const m = mask.data[i] / 255, l = Math.max(rgb.data[i], rgb.data[i + 1], rgb.data[i + 2]) / 255, a = Math.max(m, Math.min(1, l * 1.05)); for (let k = 0; k < 3; k++) rgb.data[i + k] = a ? Math.min(255, rgb.data[i + k] / a) : 0; rgb.data[i + 3] = a * 255; } g.putImageData(rgb, 0, 0);
  }
  return one.toDataURL('image/webp', q);
}
const settle = () => { for (let i = 0; i < 40; i++) stand.move(4 + i / 60, 1 / 60, true, { x: 0, y: 0 }); };
export async function heroPicture(w: WorldId, who: Hero, color: string, face: boolean, size: number, q = 0.86) {
  ready(w); await stand.wear(w, who, color, false); const room = { x: 0, y: 0, w: size, h: size }; stand.go(room, face ? 0.34 : 0.4, 0); settle(); (stand as unknown as { floor: THREE.Object3D }).floor.visible = !face;
  const c = face ? camera({ to: [0, 1.62 + (who === 'rabbit' ? 0.07 : 0.03), 0], pitch: 0.04, yaw: 0, far: 6, fov: who === 'rabbit' ? 6.6 : 5.6, shift: [0, 0] }, size, size) : camera({ to: [0, 0.96, 0], pitch: 0.1, yaw: 0, far: 9, fov: 16.4, shift: [0, 0] }, size, size);
  stand.scene.background = new THREE.Color(0); return take(stand.scene, c, size, size, true, q);
}
export function islePicture(w: WorldId, isle: Isle, size: number, q = 0.84) {
  ready(w); const y = w === 'city' ? SEA : 0; if (box !== isle) { realm.lay(Object.fromEntries(ISLES.map((i, n) => [i, i === isle ? { x: 0, y, z: -400, s: 1 } : { x: 90000 + n * 9000, y, z: 0, s: 1 }]))); box = isle; } realm.tick(4, 0.016, true); if (gl) realm.before?.(gl, camera({ to: [0, y, -400], pitch: 0.2, yaw: 0, far: 600, fov: 9, shift: [0, 0] }, size, size), 3);
  // Only this one place: the group that stands in the middle, its trees, and the lights.
  const off: THREE.Object3D[] = []; for (const o of realm.scene.children) { const keep = (o as THREE.Light).isLight || (o.type === 'Group' && Math.abs(o.position.x) < 1 && Math.abs(o.position.z + 400) < 1) || (w === 'sky' && (o as THREE.InstancedMesh).isInstancedMesh && !!(o as THREE.InstancedMesh).geometry.attributes.aIsle); if (!keep && o.visible) { o.visible = false; off.push(o); } }
  const c = camera({ to: [0, y + (w === 'city' ? 17.5 : 4), -400], pitch: 0.2, yaw: 0, far: 600, fov: (Math.atan((w === 'city' ? 45 : 50) / 600) * 360) / Math.PI, shift: [0, 0] }, size, size), url = take(realm.scene, c, size, size, true, q); off.forEach(o => { o.visible = true; }); return url;
}
export function worldPicture(w: WorldId, W: number, H: number, empty: boolean, q = 0.8) {
  ready(w); const p = planFor(W, H, 'side', w, { x: 0, y: H * 0.06, w: W, h: H * 0.86 }); box = null; realm.lay(p.at); realm.tick(4, 0.016, false); const off: THREE.Object3D[] = [];
  if (empty) { realm.lay(Object.fromEntries(ISLES.map((i, n) => [i, { x: 90000 + n * 9000, y: p.at[i].y, z: 0, s: 0.01 }]))); if (w === 'sky') for (const o of realm.scene.children) if (o.type === 'Group' && o.children.length > 8) o.position.y = -127; realm.tick(4, 0.016, false); }
  const c = camera(p.home, W, H); realm.sky.position.copy(c.position); gl!.setPixelRatio(1); gl!.setSize(W * 2, H * 2, false); realm.before?.(gl!, c, 0); const url = take(realm.scene, c, W, H, false, q); off.forEach(o => { o.visible = true; }); return url;
}
