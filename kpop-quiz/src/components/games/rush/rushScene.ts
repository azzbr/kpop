// Draws Rush Runner's 3D city with Three.js. The rules live in ../rushLogic.ts; this file only reads
// the world and turns it into pictures, so a slow frame can never change the game.
//
// Everything on the street is a "flock" (InstancedMesh): one draw call per kind of thing, however
// many there are. All the city pieces share one small texture and one material.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Power, RushWorld } from '../rushLogic';
import { POWER_COLOR, cloudShape, coinShape, glowTexture, highBarrier, lowBarrier, plainGeometry, powerShape } from './shapes';

export const LANE_W = 2.15;
const ROAD_W = LANE_W * 3 + 0.5;
/** How strongly the far street drops away, which hides things appearing at the far end. */
const BEND_DOWN = 0.0011;
const FAR = 135;
const CARS = ['car_taxi', 'car_sedan', 'car_hatchback', 'car_stationwagon'];
const BUILDINGS = ['building_A', 'building_B', 'building_C', 'building_D', 'building_E', 'building_F', 'building_G', 'building_H'];
/** Model units → metres. */
const SCALE: Record<string, number> = { car: 4.45, building: 3.5, dumpster: 3.6, bench: 3.6, streetlight: 4.3, other: 3.4 };
const BLOCK_LEN = 7.4;
const RUNNER_SCALE = 0.82;

/** play = running · idle = start and pause cards · cheer = the over card. */
export type Pose = 'idle' | 'play' | 'cheer';
/** The runner's place, smoothed between two ticks. */
export interface View { dist: number; x: number; y: number }

const m4 = new THREE.Matrix4();
const quat = new THREE.Quaternion();
const euler = new THREE.Euler();
const v = new THREE.Vector3();
const s3 = new THREE.Vector3();
/** The same "random" number for the same place on the street, every time. */
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** One kind of thing, drawn many times in one go. Refilled every frame. */
class Flock {
  readonly mesh: THREE.InstancedMesh;
  private n = 0;
  private max: number;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, max: number, cast = false) {
    this.max = max;
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = cast;
    this.mesh.count = 0;
  }
  begin() { this.n = 0; }
  /** `size` is one number, or [x, y, z]. */
  add(x: number, y: number, z: number, size: number | [number, number, number] = 1, ry = 0, rx = 0, rz = 0) {
    if (this.n >= this.max) return -1;
    if (typeof size === 'number') s3.setScalar(size); else s3.fromArray(size);
    this.mesh.setMatrixAt(this.n, m4.compose(v.set(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz)), s3));
    return this.n++;
  }
  tint(i: number, c: THREE.Color) { if (i >= 0) this.mesh.setColorAt(i, c); }
  end() {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

/** The far street bends down (and a little sideways): patched into every street material. */
const bend = { value: 0 };
function bent<T extends THREE.Material>(mat: T): T {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uBend = bend;
    sh.vertexShader = `uniform float uBend;\n${sh.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      float bz = mvPosition.z * mvPosition.z;
      mvPosition.y -= bz * ${BEND_DOWN.toFixed(5)};
      mvPosition.x += bz * uBend;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => 'bent';
  return mat;
}

/** Colours through the day: `at` is the part of one day (0–1), and a day is DAY_M metres long. */
const DAY_M = 1500;
const C = (s: string) => new THREE.Color(s);
const noon = { top: C('#2f8df5'), low: C('#bfeaff'), sun: C('#fff3d6'), sunI: 2.5, amb: C('#ffffff'), ground: C('#a9a2d8'), ambI: 1.7, night: 0 };
const midnight = { top: C('#0d1445'), low: C('#3b3f8f'), sun: C('#a9bcff'), sunI: 1.15, amb: C('#9aa6ff'), ground: C('#4a3f8a'), ambI: 1.35, night: 1 };
const DAY = [
  { at: 0, ...noon },
  { at: 0.28, ...noon },
  { at: 0.43, top: C('#5b3fb8'), low: C('#ff9e6b'), sun: C('#ffb066'), sunI: 2.3, amb: C('#ffd9c9'), ground: C('#8a62b8'), ambI: 1.4, night: 0.25 },
  { at: 0.56, ...midnight },
  { at: 0.84, ...midnight },
  { at: 0.93, top: C('#4a63d8'), low: C('#ffc6a8'), sun: C('#ffd0a0'), sunI: 1.9, amb: C('#ffe6dc'), ground: C('#8f7ac8'), ambI: 1.5, night: 0.2 },
  { at: 1, ...noon },
];

interface Spark { x: number; y: number; at: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; color: THREE.Color }

export class RushScene {
  readonly canvas: HTMLCanvasElement;
  ready = false;
  /** No shake, sway or flying sparks when the device asks for less motion. */
  calm = false;
  private box: HTMLElement;
  private gl: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
  private camAt = new THREE.Vector3();
  private lookAt = new THREE.Vector3();
  private sun = new THREE.DirectionalLight('#fff', 2.4);
  private sky = new THREE.HemisphereLight('#fff', '#a9a2d8', 1.6);
  private dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private stars: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private flocks: Record<string, Flock> = {};
  private runner = new THREE.Group();
  private model: THREE.Object3D | null = null;
  private runnerMats: THREE.MeshLambertMaterial[] = [];
  private mixer: THREE.AnimationMixer | null = null;
  private clips: THREE.AnimationClip[] = [];
  private actions: Record<string, THREE.AnimationAction> = {};
  private playing = '';
  private shieldBall: THREE.Mesh;
  private blob: THREE.Mesh;
  private sparks: Spark[] = [];
  private loader = new GLTFLoader();
  private asked = '';
  private time = 0;
  private last = 0;
  private lean = 0;
  private night = 0;
  private shakeT = 0;
  private squashT = 0;
  private slow = 1 / 60;
  private frames = 0;
  /** 0 = tall phone, 1 = wide screen. */
  private wide = 1;

  constructor(box: HTMLElement) {
    this.box = box;
    this.gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.canvas = this.gl.domElement;
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
    box.appendChild(this.canvas);
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -9, right: 9, top: 24, bottom: -8, near: 1, far: 60 });
    this.sun.shadow.bias = -0.0015;
    this.sun.shadow.normalBias = 0.03;
    this.sun.position.set(7, 17, 5);
    this.sun.target.position.set(0, 0, -6);
    this.scene.add(this.sun, this.sun.target, this.sky, this.runner);
    this.scene.fog = new THREE.Fog('#bfeaff', 46, 118);

    this.dome = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: C('#fff') }, low: { value: C('#fff') }, orb: { value: C('#fffbe6') }, orbAt: { value: new THREE.Vector3(-0.35, 0.3, -1).normalize() } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 low; uniform vec3 orb; uniform vec3 orbAt; varying vec3 d;
        void main(){
          vec3 n = normalize(d);
          float a = dot(n, orbAt);
          vec3 c = mix(low, top, smoothstep(0.0, 0.5, n.y));
          c = mix(c, orb, smoothstep(0.9984, 0.9988, a)) + orb * 0.22 * smoothstep(0.95, 1.0, a);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.dome.renderOrder = -2;
    this.dome.frustumCulled = false;

    const at = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) v.set(hash(i) * 2 - 1, hash(i + 500) * 0.8 + 0.12, -hash(i + 900) - 0.2).normalize().multiplyScalar(280).toArray(at, i * 3);
    this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)),
      new THREE.PointsMaterial({ color: '#ffffff', size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.stars.renderOrder = -1;
    this.stars.frustumCulled = false;

    this.shieldBall = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.28, depthWrite: false }));
    this.shieldBall.position.y = 1;
    this.shieldBall.visible = false;
    this.runner.add(this.shieldBall);
    // A round shadow for slower devices, which draw no real ones.
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1b1440', transparent: true, opacity: 0.3, depthWrite: false }));
    this.scene.add(this.dome, this.stars, this.blob);
    this.buildStreet();
    this.snap('idle');
    this.resize();
  }

  private addFlock(name: string, geo: THREE.BufferGeometry, mat: THREE.Material, max: number, cast = false) {
    this.flocks[name] = new Flock(geo, mat, max, cast);
    this.scene.add(this.flocks[name].mesh);
  }

  /** Everything that isn't from the model files. */
  private buildStreet() {
    // Long strips cut into short steps, so they follow the bend.
    const strip = (w: number, x: number, y: number, c: string) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, FAR + 20, 1, 60).rotateX(-Math.PI / 2).translate(x, y, -FAR / 2 + 2), bent(new THREE.MeshLambertMaterial({ color: c })));
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
    };
    strip(ROAD_W, 0, 0, '#5a5f86');
    for (const side of [-1, 1]) {
      strip(0.28, side * (ROAD_W / 2 + 0.14), 0.12, '#f4f1ff');
      strip(3.4, side * (ROAD_W / 2 + 1.98), 0.1, '#c9c2e6');
      strip(60, side * (ROAD_W / 2 + 33.6), 0.02, '#7cc58c');
    }
    const tinted = bent(new THREE.MeshLambertMaterial({ vertexColors: true }));
    const bright = (c: string, o: THREE.MeshBasicMaterialParameters = {}) => bent(new THREE.MeshBasicMaterial({ color: c, ...o }));
    this.addFlock('dash', new THREE.PlaneGeometry(0.14, 1.7).rotateX(-Math.PI / 2), bright('#ffffff', { transparent: true, opacity: 0.8 }), 110);
    this.addFlock('zebra', new THREE.PlaneGeometry(0.55, 2.6).rotateX(-Math.PI / 2), bright('#ffffff', { transparent: true, opacity: 0.85 }), 40);
    this.addFlock('low', lowBarrier(), tinted, 30, true);
    this.addFlock('high', highBarrier(), tinted, 30, true);
    this.addFlock('coin', coinShape(), bent(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#c26a00', emissiveIntensity: 0.55 })), 90);
    for (const k of Object.keys(POWER_COLOR) as Power[]) {
      this.addFlock(`p_${k}`, powerShape(k), bent(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: POWER_COLOR[k], emissiveIntensity: 0.35 })), 4);
    }
    this.addFlock('spark', new THREE.OctahedronGeometry(0.13), bright('#ffffff'), 130);
    this.addFlock('glow', new THREE.PlaneGeometry(1, 1), bright('#ffe2a0', { map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 40);
    this.addFlock('cloud', cloudShape(), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#8f9be0', emissiveIntensity: 0.35, fog: false, transparent: true, opacity: 0.92 }), 14);
    this.addFlock('tower', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#8fc7f2', fog: false }), 46);
  }

  /** Loads the city and the chosen runner. Rejects when a file can't be loaded. */
  async load(runnerId: string) {
    const [city, pip] = await Promise.all([this.loader.loadAsync(modelUrl('city')), this.loader.loadAsync(modelUrl('pip'))]);
    this.clips = pip.animations.map(tidyClip);
    let map: THREE.Texture | null = null;
    city.scene.traverse(o => { map ??= ((o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined)?.map ?? null; });
    const shapes = city.scene.children.map(piece => {
      const kind = CARS.includes(piece.name) ? 'car' : BUILDINGS.includes(piece.name) ? 'building' : piece.name in SCALE ? piece.name : 'other';
      return { name: piece.name, kind, geo: plainGeometry(piece, SCALE[kind]) };
    });
    if (map) resetMap(map);
    const cityMat = bent(new THREE.MeshLambertMaterial({ map }));
    for (const { name, kind, geo } of shapes) this.addFlock(name, geo, cityMat, kind === 'building' ? 24 : 44, kind === 'car');
    this.asked = 'pip';
    this.setModel(pip.scene);
    if (runnerId !== 'pip') await this.setRunner(runnerId);
    this.ready = true;
  }

  async setRunner(id: string) {
    this.asked = id;
    const file = await this.loader.loadAsync(modelUrl(id));
    // She may have tapped another one while this was loading.
    if (this.asked === id) this.setModel(file.scene);
  }

  private setModel(root: THREE.Object3D) {
    if (this.model) { this.mixer?.stopAllAction(); this.runner.remove(this.model); disposeAll(this.model); }
    this.runnerMats = [];
    root.traverse(o => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isMesh) return;
      const old = mesh.material as THREE.MeshStandardMaterial;
      const mat = new THREE.MeshLambertMaterial({ map: old.map, side: old.side });
      mesh.material = mat;
      this.runnerMats.push(mat);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
    });
    root.rotation.y = Math.PI;
    root.scale.setScalar(RUNNER_SCALE);
    this.model = root;
    this.runner.add(root);
    this.mixer = new THREE.AnimationMixer(root);
    this.actions = {};
    for (const c of this.clips) {
      const a = this.mixer.clipAction(c);
      if (c.name !== 'run' && c.name !== 'idle' && c.name !== 'cheer') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      this.actions[c.name] = a;
    }
    this.playing = '';
  }

  private play(name: string, fade = 0.12, speed = 1) {
    const next = this.actions[name];
    if (!next) return;
    if (this.playing !== name) {
      this.actions[this.playing]?.fadeOut(fade);
      next.reset().fadeIn(this.playing ? fade : 0).play();
      this.playing = name;
    }
    next.timeScale = speed;
  }

  /** A burst of little sparks at a place on the street. */
  burst(lane: number, y: number, at: number, n: number, color: string, power = 1) {
    if (this.calm) return;
    const c = new THREE.Color(color);
    for (let i = 0; i < n && this.sparks.length < 120; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = (1.5 + Math.random() * 3) * power;
      this.sparks.push({ x: lane * LANE_W, y, at, vx: Math.cos(a) * r, vy: Math.sin(a) * r + 2, vz: Math.random() * 7 * power, life: 0, max: 0.35 + Math.random() * 0.3, size: 0.6 + Math.random() * 0.8, color: c });
    }
  }
  shake(amount = 1) { if (!this.calm) this.shakeT = 0.35 * amount; }
  squash() { this.squashT = 0.2; }

  resize() {
    const { width, height } = this.box.getBoundingClientRect();
    if (!width || !height) return;
    this.gl.setSize(width, height, false);
    this.cam.aspect = width / height;
    // Narrow screens need a wider view so all three lanes fit.
    this.wide = Math.min(1, Math.max(0, (width / height - 0.45) / 0.9));
    this.cam.fov = 70 - this.wide * 14;
    this.cam.updateProjectionMatrix();
  }

  /** A slower device gets fewer pixels first, then a simple round shadow instead of real ones. */
  private tune(dt: number) {
    if (dt > 1) return; // just back from the background
    this.frames++;
    this.slow += (dt - this.slow) * 0.03;
    // About two seconds of slow frames (fewer when they are very slow).
    if (this.frames < (this.slow > 0.1 ? 12 : 120) || this.slow < 1 / 48) return;
    this.frames = 0;
    this.slow = 1 / 60;
    const dpr = this.gl.getPixelRatio();
    if (dpr > 1.05) {
      this.gl.setPixelRatio(Math.max(1, dpr - 0.35));
      this.resize();
    } else if (this.gl.shadowMap.enabled) {
      this.gl.shadowMap.enabled = false;
      this.sun.castShadow = false;
      this.scene.traverse(o => { const mat = (o as THREE.Mesh).material as THREE.Material | undefined; if (mat) mat.needsUpdate = true; });
    }
  }

  draw(w: RushWorld, view: View, pose: Pose, still = false) {
    if (!this.ready) return;
    const now = performance.now();
    const raw = still ? 0 : (now - this.last) / 1000;
    const dt = Math.min(0.05, Math.max(0, raw));
    this.last = now;
    this.time += dt;
    // Behind a card only every second frame is drawn.
    if (!still) this.tune(pose === 'play' ? raw : raw / 2);
    bend.value = this.calm ? 0 : Math.sin(view.dist / 210) * 0.0005;
    for (const k in this.flocks) this.flocks[k].begin();
    this.light(view.dist);
    this.drawStreet(view.dist);
    this.drawThings(w, view);
    this.drawSparks(view.dist, dt);
    for (const k in this.flocks) this.flocks[k].end();
    this.drawRunner(w, view, pose, dt);
    this.moveCamera(view, pose, dt);
    this.gl.render(this.scene, this.cam);
  }

  private drawStreet(dist: number) {
    const f = this.flocks;
    const Z = (at: number) => dist - at;
    /** Every place `len` metres apart from just behind the camera to the far end. */
    const each = (len: number, back: number, fn: (i: number, z: number) => void) => {
      for (let i = Math.floor((dist - back) / len); i * len < dist + FAR; i++) fn(i, Z(i * len));
    };
    each(4.4, 8, (_, z) => { f.dash.add(-LANE_W / 2, 0.015, z); f.dash.add(LANE_W / 2, 0.015, z); });
    each(61, 40, (_, z) => { for (let k = -3; k <= 3; k++) f.zebra.add(k * 0.96, 0.02, z - 20); });
    const edge = ROAD_W / 2;
    each(BLOCK_LEN, 14, (i, z) => {
      for (const side of [-1, 1]) {
        const turn = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        const h = hash(i * 2 + (side > 0 ? 1 : 0));
        if (hash(i * 3.7 + side) > 0.12) {
          f[BUILDINGS[Math.floor(h * 8)]].add(side * (edge + 7.3), 0.05, z, 1, turn);
        } else {
          // Now and then a little park instead of a building.
          f.bush.add(side * (edge + 5.5), 0, z - 1.6, 1.7);
          f.bush.add(side * (edge + 7.4), 0, z + 1.2, 2.2);
          f.bench.add(side * (edge + 4.6), 0.1, z + 0.6, 1, turn);
        }
        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const kerb = side * (edge + 0.75);
          f.streetlight.add(kerb, 0.1, z + 3, 1, side > 0 ? 0 : Math.PI);
          if (this.night > 0.05) f.glow.add(kerb - side * 0.85, 3.9, z + 3.05, 2.6 * this.night);
        } else {
          const p = hash(i * 5.3 + side);
          const x = side * (edge + 1.2);
          if (p < 0.4) f.bush.add(x, 0.1, z + 1.4, 1.15);
          else if (p < 0.6) f.firehydrant.add(x - side * 0.4, 0.1, z + 1.4);
          else if (p < 0.8) f.box_A.add(x + side * 0.6, 0.1, z + 1, 1.4, h * 3);
          else f.dumpster.add(x + side * 1.1, 0.1, z + 1, 1, turn);
        }
      }
    });
    // Far away: a skyline and slow clouds.
    for (let i = 0; i < 44; i++) {
      const side = i % 2 ? 1 : -1;
      f.tower.add(side * (4 + Math.floor(i / 2) * 6.2 + hash(i) * 3), -16, -150 - hash(i + 9) * 30, [6 + hash(i + 3) * 5, 18 + hash(i + 7) * 30, 6]);
    }
    for (let i = 0; i < 12; i++) f.cloud.add(((hash(i + 40) * 260 + this.time * (0.7 + hash(i)) + i * 22) % 260) - 130, 34 + hash(i + 20) * 40, -170 - hash(i + 60) * 60, 5 + hash(i + 80) * 6);
  }

  private drawThings(w: RushWorld, view: View) {
    const f = this.flocks;
    for (const b of w.blocks) {
      const x = b.lane * LANE_W, z = view.dist - b.at;
      if (b.kind === 'car') f[CARS[b.look % 4]].add(x, 0.27, z, 1, b.look % 2 ? Math.PI : 0, 0, b.bonked && !this.calm ? Math.sin(this.time * 40) * 0.02 : 0);
      else f[b.kind].add(x, 0, z, 1, 0, b.bonked ? 0.5 : 0);
    }
    for (const c of w.street) {
      if (c.taken) continue;
      let x = c.lane * LANE_W, y = c.y, z = view.dist - c.at;
      // The magnet: coins lean towards her before they are taken.
      if (w.magnet > 0 && z > -11) {
        const k = ease(-11, -4, z) * 0.85;
        x += (view.x * LANE_W - x) * k; y += (view.y + 1 - y) * k; z -= z * k * 0.5;
      }
      f.coin.add(x, y, z, 1, this.time * 3.4 + c.at * 0.35);
    }
    for (const p of w.pickups) {
      if (!p.taken) f[`p_${p.kind}`].add(p.lane * LANE_W, 1.25 + Math.sin(this.time * 3 + p.at) * 0.14, view.dist - p.at, 1.05, Math.sin(this.time * 1.7 + p.at) * 0.5);
    }
  }

  private drawSparks(dist: number, dt: number) {
    const f = this.flocks.spark;
    this.sparks = this.sparks.filter(s => (s.life += dt) < s.max);
    for (const s of this.sparks) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy -= 9 * dt; s.at += s.vz * dt;
      f.tint(f.add(s.x, Math.max(0.05, s.y), dist - s.at, s.size * (1 - s.life / s.max), this.time * 9, this.time * 7), s.color);
    }
  }

  private light(dist: number) {
    const t = (dist % DAY_M) / DAY_M;
    let i = 0;
    while (i < DAY.length - 2 && DAY[i + 1].at <= t) i++;
    const a = DAY[i], b = DAY[i + 1];
    const k = Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at)));
    const u = this.dome.material.uniforms as Record<'top' | 'low' | 'orb', { value: THREE.Color }> & { orbAt: { value: THREE.Vector3 } };
    u.top.value.lerpColors(a.top, b.top, k);
    u.low.value.lerpColors(a.low, b.low, k);
    this.night = a.night + (b.night - a.night) * k;
    // The sun goes down, then the moon comes up.
    u.orb.value.set(this.night > 0.5 ? '#dfe6ff' : '#fffbe6');
    u.orbAt.value.set(0.13, 0.04 + 0.66 * Math.abs(this.night - 0.5), -1).normalize();
    (this.scene.fog as THREE.Fog).color.copy(u.low.value);
    (this.flocks.tower.mesh.material as THREE.MeshBasicMaterial).color.lerpColors(u.low.value, u.top.value, 0.28);
    this.sun.color.lerpColors(a.sun, b.sun, k);
    this.sun.intensity = a.sunI + (b.sunI - a.sunI) * k;
    this.sky.color.lerpColors(a.amb, b.amb, k);
    this.sky.groundColor.lerpColors(a.ground, b.ground, k);
    this.sky.intensity = a.ambI + (b.ambI - a.ambI) * k;
    this.stars.material.opacity = Math.max(0, this.night - 0.3);
  }

  private drawRunner(w: RushWorld, view: View, pose: Pose, dt: number) {
    const x = view.x * LANE_W;
    const go = pose === 'play';
    this.lean += (Math.max(-1, Math.min(1, w.lane - view.x)) - this.lean) * Math.min(1, dt * 14);
    this.runner.position.set(x, view.y, 0);
    this.runner.rotation.set(0, go ? -this.lean * 0.5 : Math.PI, go ? -this.lean * 0.16 : 0);
    if (!go) this.play(pose === 'cheer' ? 'cheer' : 'idle', 0.2);
    else if (w.y > 0) this.play('jump', 0.08, 1.35);
    else if (w.roll > 0) this.play('roll', 0.06, 0.72);
    else this.play('run', 0.12, 0.95 + w.speed / 26);
    // The dodge clip dips but stays tall, so a squash sells the roll.
    this.squashT = Math.max(0, this.squashT - dt);
    const sq = this.squashT > 0 ? Math.sin((this.squashT / 0.2) * Math.PI) * 0.22 : 0;
    const low = go && w.roll > 0 && w.y < 0.5 ? 0.62 : 1;
    const size = this.model!.scale;
    size.y += (RUNNER_SCALE * low * (1 - sq) - size.y) * Math.min(1, dt * 22);
    size.x = size.z = RUNNER_SCALE * (1 + sq * 0.6 + (1 - low) * 0.25);
    this.mixer?.update(dt);
    // Glows on and off while safe after a bonk.
    const glow = go && w.safe > 0 ? (this.calm ? 0.35 : Math.floor(w.safe / 9) % 2 ? 0 : 0.7) : 0;
    for (const mat of this.runnerMats) mat.emissive.setRGB(glow, glow, glow);
    this.shieldBall.visible = w.shield && go;
    this.shieldBall.scale.setScalar(1 + Math.sin(this.time * 5) * 0.03);
    this.blob.visible = !this.gl.shadowMap.enabled;
    this.blob.position.set(x, 0.03, 0);
    this.blob.scale.setScalar(Math.max(0.4, 1 - view.y * 0.3));
  }

  /** Where the camera wants to be: behind the runner, or in front of them on the cards. */
  private aim(pose: Pose, x: number, y: number) {
    if (pose === 'play') {
      v.set(x * 0.62, 4.6 - this.wide * 0.5 + y * 0.22, 7.6 - this.wide * 0.9);
      s3.set(x * 0.7, 1.15 + y * 0.25, -7);
    } else {
      v.set(x + 1.1, 1.75, -4.4);
      s3.set(x, 1.35, 0);
    }
  }
  private moveCamera(view: View, pose: Pose, dt: number) {
    this.aim(pose, view.x * LANE_W, view.y);
    const soft = Math.min(1, dt * (pose === 'play' ? 9 : 4));
    this.camAt.lerp(v, soft);
    this.lookAt.lerp(s3, soft);
    this.cam.position.copy(this.camAt);
    if (this.shakeT > 0) {
      this.shakeT = Math.max(0, this.shakeT - dt);
      this.cam.position.x += Math.sin(this.time * 71) * this.shakeT * 0.45;
      this.cam.position.y += Math.sin(this.time * 93) * this.shakeT * 0.36;
    }
    this.cam.lookAt(this.lookAt);
  }
  /** Jump straight to where the camera belongs (a new round, tests). */
  snap(pose: Pose) { this.aim(pose, 0, 0); this.camAt.copy(v); this.lookAt.copy(s3); }

  info() {
    const { calls, triangles } = this.gl.info.render;
    return { calls, triangles, dpr: this.gl.getPixelRatio(), shadows: this.gl.shadowMap.enabled };
  }

  dispose() {
    this.ready = false;
    this.asked = '';
    disposeAll(this.scene);
    this.gl.dispose();
    this.gl.forceContextLoss();
    this.canvas.remove();
  }
}

const modelUrl = (name: string) => `${import.meta.env.BASE_URL}models/rush/${name}.glb`;

function resetMap(map: THREE.Texture) {
  map.offset.set(0, 0);
  map.repeat.set(1, 1);
  map.updateMatrix();
}

function disposeAll(root: THREE.Object3D) {
  root.traverse(o => {
    const mesh = o as THREE.Mesh;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const mat of mats) { (mat as THREE.MeshLambertMaterial).map?.dispose(); mat.dispose(); }
    if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
  });
}

/** The clips walk the figure forwards; here the street moves instead, so keep only the up and down. */
function tidyClip(clip: THREE.AnimationClip) {
  for (const t of clip.tracks) {
    if (!/^(root|hips)\.position$/.test(t.name)) continue;
    const a = t.values;
    for (let i = 0; i < a.length; i += 3) {
      a[i] = a[0]; a[i + 2] = a[2];
      // The height of a jump comes from the rules.
      if (clip.name === 'jump') a[i + 1] = Math.min(a[i + 1], a[1]);
    }
  }
  return clip;
}
