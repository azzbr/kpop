// Small shapes for Rush Runner's 3D street that don't come from the model files.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Power } from '../rushLogic';

export const POWER_COLOR: Record<Power, string> = { magnet: '#ff4d6d', double: '#22c55e', shield: '#38bdf8', heart: '#ff5fa2' };

/** Gives a whole shape one colour (vertex colours, so many colours share one material). */
export function paint(g: THREE.BufferGeometry, color: string) {
  const c = new THREE.Color(color);
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

/** [w, h, d, x, y, z, colour] */
type Box = [number, number, number, number, number, number, string];
const boxes = (list: Box[]) => mergeGeometries(list.map(([w, h, d, x, y, z, color]) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color)));
const stripes = (y: number, h: number, w: number, a: string, b: string): Box[] =>
  Array.from({ length: 6 }, (_, i) => [w / 6, h, 0.16, -w / 2 + w / 12 + (i * w) / 6, y, 0, i % 2 ? a : b]);
const POST = '#3b3566';

/** Jump over it: a low red and white fence with two lamps. */
export const lowBarrier = () => boxes([
  ...stripes(0.62, 0.34, 1.9, '#ffffff', '#ff4d5e'),
  ...[-0.8, 0.8].flatMap((x): Box[] => [[0.14, 0.8, 0.14, x, 0.4, 0, POST], [0.5, 0.1, 0.6, x, 0.05, 0, POST], [0.2, 0.18, 0.2, x, 0.88, 0, '#ffc933']]),
]);
/** Roll under it: a big yellow and purple board on two posts. */
export const highBarrier = () => boxes([
  ...stripes(1.75, 0.7, 2.1, '#ffe066', '#7c4dff'),
  ...[-1, 1].flatMap((x): Box[] => [[0.15, 2.25, 0.15, x, 1.12, 0, POST], [0.44, 0.12, 0.5, x, 0.06, 0, POST]]),
]);

export const coinShape = () => mergeGeometries([
  paint(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 22).rotateX(Math.PI / 2), '#ffb914'),
  paint(new THREE.CylinderGeometry(0.29, 0.29, 0.13, 18).rotateX(Math.PI / 2), '#ffe37a'),
]);

/** A power-up: its symbol inside a white ring. */
export function powerShape(k: Power): THREE.BufferGeometry {
  const s = new THREE.Shape();
  if (k === 'heart') {
    s.moveTo(0, -0.36); s.bezierCurveTo(-0.66, 0.04, -0.38, 0.5, 0, 0.2); s.bezierCurveTo(0.38, 0.5, 0.66, 0.04, 0, -0.36);
  } else if (k === 'shield') {
    s.moveTo(0, 0.38); s.lineTo(0.33, 0.25); s.lineTo(0.31, -0.06); s.quadraticCurveTo(0.23, -0.29, 0, -0.41);
    s.quadraticCurveTo(-0.23, -0.29, -0.31, -0.06); s.lineTo(-0.33, 0.25); s.closePath();
  } else if (k === 'magnet') {
    s.moveTo(-0.34, 0.34); s.lineTo(-0.34, -0.06); s.absarc(0, -0.06, 0.34, Math.PI, 0, false); s.lineTo(0.34, 0.34); s.lineTo(0.14, 0.34);
    s.lineTo(0.14, -0.06); s.absarc(0, -0.06, 0.14, 0, Math.PI, true); s.lineTo(-0.14, 0.34); s.closePath();
  } else {
    // Double points: a chunky star.
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.2 : 0.44;
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
  }
  const icon = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.07);
  // Extruded shapes have no index but the ring does, and shapes must match to be merged.
  icon.setIndex(Array.from({ length: icon.getAttribute('position').count }, (_, i) => i));
  return mergeGeometries([paint(new THREE.TorusGeometry(0.64, 0.07, 10, 30), '#ffffff'), paint(icon, POWER_COLOR[k])]);
}

export const cloudShape = () => mergeGeometries(
  [[0, 0, 1], [-1.1, -0.15, 0.7], [1.15, -0.1, 0.78], [0.45, 0.4, 0.7]].map(([x, y, r]) => new THREE.SphereGeometry(r, 14, 10).scale(1, 0.62, 0.7).translate(x, y, 0)),
);

/** A soft round light for street lamps. */
export function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,240,200,1)');
  r.addColorStop(0.25, 'rgba(255,214,130,.55)');
  r.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** Model files store small whole numbers with an offset; turn a piece into one plain mesh at real size. */
export function plainGeometry(root: THREE.Object3D, scale: number): THREE.BufferGeometry {
  root.updateWorldMatrix(true, true);
  const parts: THREE.BufferGeometry[] = [];
  root.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geo = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv'] as const) {
      const a = mesh.geometry.getAttribute(name);
      const out = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
      geo.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
    }
    // Squeezed texture coordinates carry their own offset and scale on the texture.
    const map = (mesh.material as THREE.MeshStandardMaterial).map;
    if (map) { map.updateMatrix(); (geo.getAttribute('uv') as THREE.BufferAttribute).applyMatrix3(map.matrix); }
    if (mesh.geometry.index) geo.setIndex(mesh.geometry.index.clone());
    parts.push(geo.applyMatrix4(mesh.matrixWorld));
  });
  return (parts.length === 1 ? parts[0] : mergeGeometries(parts)).scale(scale, scale, scale);
}
