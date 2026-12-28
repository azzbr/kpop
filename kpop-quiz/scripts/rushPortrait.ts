// Runs in the browser for makeRushPortraits.mjs: one runner, waist up, on a clear background.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export async function portrait(id: string, px = 256) {
  const loader = new GLTFLoader();
  const [pip, me] = await Promise.all([loader.loadAsync('/models/rush/pip.glb'), loader.loadAsync(`/models/rush/${id}.glb`)]);
  const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1);
  gl.setSize(px * 2, px * 2);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#fff3d6', 2.6);
  sun.position.set(2, 4, 5);
  scene.add(sun, new THREE.HemisphereLight('#ffffff', '#a9a2d8', 1.9), me.scene);
  me.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = new THREE.MeshLambertMaterial({ map: (m.material as THREE.MeshStandardMaterial).map }); m.frustumCulled = false; } });
  me.scene.rotation.y = 0.32;
  const mixer = new THREE.AnimationMixer(me.scene);
  mixer.clipAction(pip.animations.find(a => a.name === 'cheer')!).play();
  mixer.setTime(0.55);
  const cam = new THREE.PerspectiveCamera(23, 1, 0.1, 50);
  cam.position.set(0, 1.75, 6.3);
  cam.lookAt(0, 1.46, 0);
  gl.render(scene, cam);
  const c = document.createElement('canvas');
  c.width = c.height = px;
  c.getContext('2d')!.drawImage(gl.domElement, 0, 0, px, px);
  gl.dispose();
  gl.forceContextLoss();
  return c.toDataURL('image/webp', 0.9);
}
