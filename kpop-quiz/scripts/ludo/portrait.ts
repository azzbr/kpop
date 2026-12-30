// Takes the pictures of Ludo's figures and dice for the page (scripts/makeLudoPortraits.mjs opens it in a browser).
import * as THREE from 'three';
import { LANDS, faceUp } from '../../src/components/games/ludo/ludoArt';
import { dressed, loadModels, newShared } from '../../src/components/games/ludo/three/models';
import { paint, room } from '../../src/components/games/ludo/three/surfaces';

export async function portraits(size = 176): Promise<Record<string, string>> {
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), S = size * 3; gl.setSize(S, S, false); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02; gl.shadowMap.enabled = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(17, 1, 0.1, 40), sun = new THREE.DirectionalLight('#fff0dc', 2.7), shared = newShared(); scene.environment = room(gl); scene.environmentIntensity = 0.72; shared.bumps.value = paint(gl, 'bumps', 512).normal;
  sun.position.set(-3, 5, 4); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 2, bottom: -1 }); sun.shadow.normalBias = 0.02; scene.add(sun);
  const back = new THREE.DirectionalLight('#bcd4ff', 1.6); back.position.set(3, 3, -4); scene.add(back);
  const who = ['cat', 'fox', 'frog', 'panda', 'monkey', 'unicorn'], G = await loadModels([...who, 'die']), out: Record<string, string> = {}, k = document.createElement('canvas'); k.width = k.height = size;
  const snap = (name: string, m: THREE.Mesh) => { m.castShadow = m.receiveShadow = true; scene.add(m); gl.render(scene, cam); scene.remove(m); const c = k.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.clearRect(0, 0, size, size); c.drawImage(gl.domElement, 0, 0, size, size); out[name] = k.toDataURL('image/webp', 0.86); };
  cam.fov = 12.2; cam.updateProjectionMatrix(); cam.position.set(0.5, 1.75, 6); cam.lookAt(0, 0.93, 0); // head and shoulders, so they are still somebody when they are small
  for (const w of who) LANDS.forEach((l, n) => { const m = new THREE.Mesh(G[w], dressed({ shared, bump: 0.6, sheen: 0.5, coat: new THREE.Color(l.color) })); m.rotation.set(-0.06, 0.12, 0); snap(`${w}-${n}`, m); });
  cam.fov = 17; cam.updateProjectionMatrix(); cam.position.set(1.7, 4.6, 3.7); cam.lookAt(0, 0, 0);
  for (let v = 1; v <= 6; v++) { const f = faceUp(v), m = new THREE.Mesh(G.die, dressed({ shared, bump: 0.1, clearcoat: 0.4, coat: new THREE.Color('#fffdf6') })); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(f[0], f[2], f[1], 0, f[6], f[8], f[7], 0, f[3], f[5], f[4], 0, 0, 0, 0, 1)); snap(`die-${v}`, m); }
  gl.dispose(); return out;
}
