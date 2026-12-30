// Takes the pictures of the islands, the raft and the heroes for the drawn version of the look
// (src/looks/islands/Flat.tsx). scripts/makeIslandPictures.mjs opens it in a browser.
import * as THREE from 'three';
import { dressed, loadModels, newShared } from '../../src/components/games/ludo/three/models';
import { paint } from '../../src/components/games/ludo/three/surfaces';
import { COATS } from '../../src/looks/islands/me';
import { MOODS } from '../../src/looks/islands/three/mood';
import { sky, skyLight } from '../../src/looks/islands/three/sea';
import { ISLES, reach } from '../../src/looks/islands/three/shore';
import type { Isle } from '../../src/looks/islands/three/shore';

const HEROES = ['cat', 'fox', 'frog', 'panda', 'monkey', 'unicorn'] as const;
export async function pictures(size = 480): Promise<Record<string, string>> {
  const S = size * 2, gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.setSize(S, S, false); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.shadowMap.enabled = true;
  const scene = new THREE.Scene(), shared = newShared(), mood = MOODS.day, bumps = paint(gl, 'bumps', 512).normal, soil = paint(gl, 'soil', 512).normal, dome = sky(soil, shared.time, mood); shared.bumps.value = bumps;
  const holder = new THREE.Scene(); holder.add(dome); scene.environment = skyLight(gl, dome, mood); scene.environmentIntensity = 1;
  const sun = new THREE.DirectionalLight(mood.sun, mood.power); sun.position.set(-14, 22, 16); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.radius = 3; sun.shadow.normalBias = 0.04; sun.shadow.bias = -0.0005; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 60 }); scene.add(sun);
  const G = await loadModels([...ISLES, 'raft', 'wheel', 'cabin'], 'islands'), H = await loadModels(HEROES), out: Record<string, string> = {}, k = document.createElement('canvas'); k.width = k.height = size; const c = k.getContext('2d')!; c.imageSmoothingQuality = 'high';
  const look = dressed({ shared, bumps: soil, bump: 1.35, bumpScale: 0.62, grit: 0.5, key: 'picture' }), plain = dressed({ shared, bump: 0.25, clearcoat: 0.4, key: 'picture2' }), ground = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ color: '#04507f', opacity: 0.3 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  const cam = new THREE.PerspectiveCamera(10, 1, 1, 200);
  /** side = how wide the square is in the world, mid = the height of its middle. */
  const shoot = (name: string, list: THREE.Object3D[], side: number, mid: number, pitch: number, shore?: (a: number) => number) => {
    const far = side / 2 / Math.tan((10 * Math.PI) / 360); cam.position.set(0, mid + Math.sin(pitch) * far, Math.cos(pitch) * far); cam.lookAt(0, mid, 0); cam.updateMatrixWorld();
    list.forEach(o => { o.traverse(q => { q.castShadow = q.receiveShadow = true; }); scene.add(o); }); if (shore) scene.add(ground); gl.setClearColor(0, 0); gl.render(scene, cam); list.forEach(o => scene.remove(o)); scene.remove(ground);
    c.clearRect(0, 0, size, size); const v = new THREE.Vector3();
    if (shore) for (const [grow, color] of [[1.24, 'rgba(120,236,224,.16)'], [1.14, 'rgba(120,240,226,.34)'], [1.045, 'rgba(255,255,255,.85)']] as const) { c.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 2, r = shore(a) * 0.872 * grow; v.set(Math.cos(a) * r, 0, Math.sin(a) * r).project(cam); c.lineTo((v.x * 0.5 + 0.5) * size, (0.5 - v.y * 0.5) * size); } c.fillStyle = color; c.fill(); }
    c.drawImage(gl.domElement, 0, 0, size, size); out[name] = k.toDataURL('image/webp', 0.86);
  };
  for (const i of ISLES) {
    const list: THREE.Object3D[] = [new THREE.Mesh(G[i], look)];
    if (i === 'arcade') { const w = new THREE.Mesh(G.wheel, plain); w.position.set(-0.95, 0.27 + 1.28 * 1.12, -0.62); w.scale.setScalar(1.06); w.rotation.z = 0.2; list.push(w); ['#ff4b5f', '#ffc31f', '#36c46a', '#35b5ff', '#9a6bff', '#ff7a2e', '#ff5fa8', '#2fc9b8'].forEach((col, n) => { const a = 0.2 + (n / 8) * Math.PI * 2, q = new THREE.Mesh(G.cabin, dressed({ shared, coat: new THREE.Color(col), key: 'cabin' })); q.position.set(-0.95 + Math.cos(a) * 0.996, 1.7 + Math.sin(a) * 0.996, -0.62); list.push(q); }); }
    gl.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)]; // nothing under the sea
    shoot(i, list, 6.8, 0.5, 0.7, a => reach(i as Isle, a)); shoot(`${i}-far`, list, 6.8, 0.5, 0.13, a => reach(i as Isle, a)); gl.clippingPlanes = [];
  }
  shoot('raft', [new THREE.Mesh(G.raft, look)], 3.2, 0.9, 0.16);
  const coat = [4, 1, 3, 0, 2, 5];
  HEROES.forEach((h, n) => shoot(h, [new THREE.Mesh(H[h], dressed({ shared, bump: 0.6, sheen: 0.5, coat: new THREE.Color(COATS[coat[n]].color), key: 'hero' }))], 2, 0.68, 0.16));
  gl.dispose(); return out;
}
