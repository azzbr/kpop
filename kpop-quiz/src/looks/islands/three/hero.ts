// The hero in the front of the page: a figure of her own colour and ears on a platform, with a light of
// its own and an eye of its own, so it stands where the page has room for it.
import * as THREE from 'three';
import { dressed, loadModels, poseShadow } from '../../../components/games/ludo/three/models';
import type { Shared } from '../../../components/games/ludo/three/models';
import { Sparks } from '../../../components/games/ludo/three/sparks';
import { clamp } from '../../../components/games/art/kit';
import type { Hero } from '../me';
import { heroEye, mixRoom } from './view';
import type { Eye, Room, WorldId } from './view';

const FIGURE = { city: ['city', 'pad'], sky: ['sky', 'rock'] } as const;
const kept = new Map<string, Promise<THREE.BufferGeometry>>();
/** Fetched once and kept: coming back from a game only needs the graphics chip again. */
const model = (n: string) => { let p = kept.get(n); if (!p) { p = loadModels([n], 'islands').then(m => m[n]); p.catch(() => kept.delete(n)); kept.set(n, p); } return p; };
export const fetchHero = (world: WorldId, who: Hero) => Promise.all([...FIGURE[world], `${world}-${who}`].map(model));

/** What the lights on the mask show. */
export const MOODS = { calm: 0, happy: 1, wow: 2, star: 3, dance: 4, wink: 5 } as const;
export type Mood = keyof typeof MOODS;
/** The parts carry tags (scripts/islands/heroes.ts): 10 head, 20 and 30 the arms, 40 the mask, 50 the cape. */
const POSE = `
uniform vec4 uPose; uniform vec4 uArms; uniform float uTime;
vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
vec3 pose(vec3 v, vec3 at, float tag, float place) {
  if (tag > 5.0 && tag < 15.0 || tag > 35.0 && tag < 45.0) { vec3 o = vec3(0.0, 1.43, -0.01) * place; v -= o; v.yz = rot(v.yz, uPose.y); v.xz = rot(v.xz, -uPose.x); v.xy = rot(v.xy, uPose.x * 0.12); v += o; }
  else if (tag > 15.0 && tag < 25.0) { vec3 o = vec3(0.185, 1.325, -0.015) * place; v -= o; v.xy = rot(v.xy, uArms.y); v.yz = rot(v.yz, uArms.x); v += o; }
  else if (tag > 25.0 && tag < 35.0) { vec3 o = vec3(-0.185, 1.325, -0.015) * place; v -= o; v.yz = rot(v.yz, uArms.z); v.xy = rot(v.xy, uArms.w); v += o; }
  else if (tag > 45.0 && tag < 55.0) { float k = max(0.0, 1.36 - at.y); v.z -= place * k * (0.03 * sin(uTime * 2.6 + at.y * 6.0 - at.x * 5.0) + 0.014 * sin(uTime * 4.3 + at.x * 11.0)); v.x += place * k * 0.03 * sin(uTime * 1.9 + at.y * 4.0); }
  float up = smoothstep(0.15, 1.05, at.y); v.y += place * uPose.z * smoothstep(0.95, 1.32, at.y); v.x += place * uPose.w * up;
  return v;
}`;
/** Eyes made of small lights. They look where the head looks, blink, and show how the hero feels. */
const EYES = `
if (abs(vTag - 40.0) < 0.5) {
  const float C = 0.0074; vec2 p = vOwn.xy - vec2(0.0, 1.585) - uEyes.zw * vec2(0.016, 0.01), id = (floor(p / C) + 0.5) * C, q = vec2(abs(id.x) - 0.064, id.y); float m = uEyes.x, on = 0.0; if (m > 4.5) m = id.x > 0.0 ? 1.0 : 0.0;
  if (m < 0.5) on = step(abs(q.x), 0.036) * step(abs(q.y - 0.01 - q.x * 0.24), 0.0118 * uEyes.y);
  else if (m < 1.5) on = step(abs(length(q + vec2(0.0, 0.012)) - 0.029), 0.0068) * step(-0.006, q.y);
  else if (m < 2.5) on = step(abs(length(q) - 0.024), 0.0062);
  else if (m < 3.5) { float a = atan(q.x, q.y), r = length(q); on = step(r, 0.017 + 0.017 * pow(abs(cos(a * 2.5)), 2.5)); }
  else on = step(abs(id.x), 0.112) * step(-0.04, id.y) * step(id.y, -0.034 + 0.07 * abs(sin(floor(id.x / 0.022) * 1.9 + uTime * 7.0)));
  float far = clamp(fwidth(p.x) / C * 1.6 - 0.35, 0.0, 1.0), dot1 = smoothstep(0.52, 0.34, length(fract(p / C) - 0.5));
  totalEmissiveRadiance += uLamp * (on * mix(dot1 * 3.1, 1.75, far) + 0.018 * dot1 * (1.0 - far));
}`;
const LAMP: Record<WorldId, string> = { city: '#39f0ff', sky: '#ffc65a' };

export const FIGURE_MODELS = ['city', 'sky', ...['cat', 'fox', 'rabbit', 'bear', 'dragon', 'robot'].flatMap(a => [`city-${a}`, `sky-${a}`])];
/** The hero as a figure that stands still, for pictures (scripts/covers). `parts` as fetchHero gives them; look: round and down; arms as in POSE. */
export function figure(shared: Shared, world: WorldId, parts: THREE.BufferGeometry[], color: string, o: { mood?: Mood; look?: [number, number]; arms?: [number, number, number, number] } = {}): THREE.Group {
  const pose = { uPose: { value: new THREE.Vector4(...(o.look ?? [0, 0]), 0, 0) }, uArms: { value: new THREE.Vector4(...(o.arms ?? [0, 0, 0, 0])) }, uEyes: { value: new THREE.Vector4(MOODS[o.mood ?? 'calm'], 1, 0, 0) }, uLamp: { value: new THREE.Color(LAMP[world]) } }, skin = dressed({ shared, bump: 0.42, bumpScale: 6, clearcoat: 0.3, pose: { code: POSE, uniforms: pose }, glow: EYES, key: 'hero' }), dark = poseShadow({ code: POSE, uniforms: { ...pose, uTime: shared.time } }), g = new THREE.Group();
  (skin.userData.coat as THREE.Color).set(color); for (const p of [parts[0], parts[2]]) { const m = new THREE.Mesh(p, skin); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = dark; g.add(m); } return g;
}

export class Stand {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(24, 1, 0.5, 60); sparks = new Sparks(); ready = false;
  private body = new THREE.Group(); private floor = new THREE.Group(); private figure: THREE.Mesh | null = null; private ears: THREE.Mesh | null = null; private ground: THREE.Mesh | null = null; private grass: THREE.InstancedMesh;
  private pose = { uPose: { value: new THREE.Vector4() }, uArms: { value: new THREE.Vector4() }, uEyes: { value: new THREE.Vector4(0, 1, 0, 0) }, uLamp: { value: new THREE.Color(LAMP.city) } }; private skin: THREE.MeshStandardMaterial; private under: THREE.MeshStandardMaterial; private dark: THREE.Material; private color = '#ff3d8b';
  private key = new THREE.DirectionalLight('#fff', 1); private left = new THREE.DirectionalLight('#fff', 1); private rim = new THREE.DirectionalLight('#fff', 1); private air = new THREE.AmbientLight('#fff', 0.3);
  private room: Room; private from: Room; private to: Room; private t = 1; private time = 1; private turnTo = 0.3; private turn = 0.3; private speed = 0; private jump = 0; private spin = 0; private mood: Mood = 'calm'; private moodTill = 0; private blink = 2; private look = { x: 0, y: 0 }; private world: WorldId = 'city'; private asked = 0; private drop = 0;
  constructor(shared: Shared, room: Room) {
    this.room = this.from = this.to = room; const { scene } = this, pose = { code: POSE, uniforms: this.pose };
    this.skin = dressed({ shared, bump: 0.42, bumpScale: 6, clearcoat: 0.3, pose, glow: EYES, key: 'hero' }); this.under = dressed({ shared, bump: 0.8, bumpScale: 3.4, grit: 0.4, key: 'stand' }); this.dark = poseShadow({ code: POSE, uniforms: { ...this.pose, uTime: shared.time } });
    this.key.castShadow = true; this.key.shadow.mapSize.setScalar(1024); this.key.shadow.radius = 2.5; this.key.shadow.bias = -0.0012; this.key.shadow.normalBias = 0.022; Object.assign(this.key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 1, far: 9 }); this.key.target.position.set(0, 0.8, 0);
    this.grass = blades(shared.time); this.floor.add(this.grass);
    scene.add(this.body, this.floor, this.key, this.key.target, this.left, this.rim, this.air, this.sparks.mesh);
  }
  /** Which world, which ears, which colour. A new one lands from above. */
  async wear(world: WorldId, who: Hero, color: string, show: boolean) {
    const n = ++this.asked, [a, b, c] = await fetchHero(world, who); if (n !== this.asked) return;
    const put = (old: THREE.Mesh | null, g: THREE.BufferGeometry, m: THREE.Material, into: THREE.Object3D) => { if (old) { old.geometry = g; return old; } const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; into.add(q); return q; }, fresh = !this.ready || !this.figure || this.figure.geometry !== a || this.ears?.geometry !== c;
    this.figure = put(this.figure, a, this.skin, this.body); this.ears = put(this.ears, c, this.skin, this.body); this.ground = put(this.ground, b, this.under, this.floor); this.figure.customDepthMaterial = this.ears.customDepthMaterial = this.dark; this.world = world; this.grass.visible = world === 'sky'; this.light(world); this.paint(color); this.ready = true;
    if (show && fresh) { this.drop = 1; this.feel('happy', 1.6); } else if (show) { this.cheer(); }
  }
  private paint(color: string) { this.color = color; for (const m of [this.skin, this.under]) (m.userData.coat as THREE.Color).set(color); }
  private light(w: WorldId) {
    const city = w === 'city'; this.pose.uLamp.value.set(LAMP[w]);
    this.key.color.set(city ? '#ffe9e4' : '#ffd7ab'); this.key.intensity = city ? 1.55 : 2.5; this.key.position.set(...(city ? [1.3, 3.0, 4.2] : [2.8, 3.0, 2.6]) as [number, number, number]);
    this.left.color.set(city ? '#ff5fae' : '#8fa4ff'); this.left.intensity = city ? 1.0 : 0.7; this.left.position.set(-4, 1.6, 2.4); this.rim.color.set(city ? '#46d8ff' : '#ffb46a'); this.rim.intensity = city ? 3.6 : 3.2; this.rim.position.set(3.2, 1.5, -1.9); this.air.color.set(city ? '#4a4aa8' : '#7f86c4'); this.air.intensity = city ? 0.4 : 0.55; this.scene.environmentIntensity = city ? 0.75 : 0.85;
  }
  /** To another place on the page. The platform leans into it like a surfer. */
  go(room: Room, turn: number, time: number) { this.from = this.room; this.to = room; this.t = time > 0 ? 0 : 1; this.time = time; this.turnTo = turn; if (time <= 0) { this.room = room; this.turn = turn; } }
  feel(m: Mood, seconds = 2) { this.mood = m; this.moodTill = seconds; }
  cheer(m: Mood = 'happy') { if (this.jump <= 0) { this.jump = 1; this.spin = 0; } this.feel(m, 2.2); this.burst(); }
  private burst() { const c = this.color, y = 0.9; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, v = 1.5 + Math.random() * 1.1; this.sparks.add('star', Math.cos(a) * 0.25, y, 0.25, { v: [Math.cos(a) * v, 1.1 + Math.sin(a) * v, 0.4], g: 4, life: 0.65 + Math.random() * 0.3, size: 0.045 + Math.random() * 0.04, spin: 5, color: i % 3 ? c : LAMP[this.world] }); } }
  private dust() { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; this.sparks.add('puff', Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3, { v: [Math.cos(a) * 1.9, 0.35, Math.sin(a) * 1.6], g: -0.2, life: 0.5, size: 0.12, grow: 0.35, color: this.world === 'city' ? '#8f86ff' : '#ffe6c8' }); } }
  get busy() { return this.t < 1 || this.jump > 0 || this.drop > 0 || this.sparks.count > 0; }
  get flying() { return this.t < 1; }

  move(T: number, dt: number, still: boolean, drag: { x: number; y: number }) {
    this.sparks.step(dt); if (this.moodTill > 0 && (this.moodTill -= dt) <= 0) this.mood = 'calm';
    const before = this.room; if (this.t < 1) { this.t = Math.min(1, this.t + dt / this.time); const t = this.t; this.room = mixRoom(this.from, this.to, t * t * t * (t * (t * 6 - 15) + 10)); }
    const v = dt ? clamp((this.room.x - before.x) / dt / 900, -1, 1) : 0, zoom = dt ? clamp((before.h - this.room.h) / dt / 900, -1, 1) : 0; this.speed += (v - this.speed) * Math.min(1, dt * 7); this.turn += (this.turnTo - this.turn) * Math.min(1, dt * 4);
    // Up and down on the platform.
    const float = still ? 0 : Math.sin(T * 1.25) * 0.012, tilt = still ? 0 : Math.sin(T * 0.8) * 0.012; let y = 0, turn = 0, squash = 0;
    if (this.drop > 0) { this.drop = Math.max(0, this.drop - dt * 2.5); y = this.drop ** 0.5 * 2.6 * (this.drop > 0 ? 1 : 0); if (this.drop === 0) { this.dust(); this.jump = 0.32; } }
    if (this.jump > 0) { const was = this.jump; this.jump = Math.max(0, this.jump - dt * 1.55); const k = 1 - this.jump; if (was <= 0.33 && k > 0.6) squash = Math.sin(this.jump * 9.5) * 0.02; else { const a = clamp((k - 0.12) / 0.56, 0, 1); y = Math.sin(a * Math.PI) * 0.34; squash = k < 0.12 ? k * 0.25 : 0; turn = a * a * (3 - 2 * a) * Math.PI * 2; if (a >= 1 && !this.spin) { this.spin = 1; this.dust(); } } }
    this.body.position.set(0, float + y, 0); this.body.rotation.set(zoom * 0.1, this.turn + turn + drag.x * 0.12, -this.speed * 0.22); this.body.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5); this.floor.position.y = float; this.floor.rotation.set(tilt + zoom * 0.08, 0, tilt * 0.6 - this.speed * 0.2);
    // Breathing, looking round, blinking.
    const p = this.pose, dance = this.mood === 'dance' && !still, beat = dance ? Math.sin(T * 9) : 0, wander = still ? 0 : Math.sin(T * 0.53) * 0.16 + Math.sin(T * 0.21 + 2) * 0.12, e = Math.min(1, dt * 5); this.look.x += (clamp(drag.x * 0.55 + wander, -0.7, 0.7) - this.look.x) * e; this.look.y += (clamp(drag.y * 0.22 + (still ? 0 : Math.sin(T * 0.37) * 0.04), -0.3, 0.3) - this.look.y) * e;
    p.uPose.value.set(this.look.x, this.look.y + Math.abs(beat) * 0.09, still ? 0 : Math.sin(T * 1.9) * 0.0055, still ? 0 : Math.sin(T * 0.62) * 0.011 + beat * 0.03); const air = y > 0.04 ? 1 : 0, lift = still ? 0 : Math.sin(T * 1.9 + 0.5) * 0.012; p.uArms.value.x += (-(air * 0.35) + lift - p.uArms.value.x) * Math.min(1, dt * 10); p.uArms.value.y += (air * 0.5 + Math.max(0, beat) * 0.18 - p.uArms.value.y) * Math.min(1, dt * 10); p.uArms.value.z += (lift * 0.6 - p.uArms.value.z) * Math.min(1, dt * 8); p.uArms.value.w = 0;
    this.blink -= dt; if (this.blink < -0.13) this.blink = 2.2 + Math.random() * 3; p.uEyes.value.set(MOODS[this.mood], this.blink < 0 && !still ? 0.12 : 1, this.look.x * 1.6, this.look.y * -1.5);
    if (!still && this.world === 'city' && this.t < 1 && Math.random() < dt * 30) this.sparks.add('puff', (Math.random() - 0.5) * 0.9, -0.42, (Math.random() - 0.5) * 0.5, { v: [-this.speed * 3, -1.2, 0], g: 0, life: 0.45, size: 0.07, grow: 0.2, color: '#5fe8ff' });
  }
  /** The eye for this picture. */
  aim(w: number, h: number, drag: { x: number; y: number }): THREE.PerspectiveCamera {
    const e: Eye = heroEye(w, h, this.room), c = this.camera, yaw = e.yaw - drag.x * 0.05, pitch = e.pitch + drag.y * 0.025, cp = Math.cos(pitch); c.fov = e.fov; c.aspect = w / h; c.near = Math.max(0.3, e.far - 3); c.far = e.far + 8; c.position.set(e.to[0] + Math.sin(yaw) * cp * e.far, e.to[1] + Math.sin(pitch) * e.far, e.to[2] + Math.cos(yaw) * cp * e.far); c.lookAt(...e.to); c.setViewOffset(w, h, e.shift[0], e.shift[1], w, h); c.updateMatrixWorld(); return c;
  }
  info() { return { room: this.room, mood: this.mood, ready: this.ready }; }
  dispose() { this.sparks.dispose(); this.skin.dispose(); this.under.dispose(); this.dark.dispose(); this.grass.geometry.dispose(); (this.grass.material as THREE.Material).dispose(); this.grass.dispose(); this.key.shadow.map?.dispose(); }
}

/** Long grass on the piece of island, moving in the wind. */
function blades(time: { value: number }): THREE.InstancedMesh {
  const N = 1500, g = new THREE.ConeGeometry(1, 1, 3, 2); g.translate(0, 0.5, 0); const m = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  m.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y; { vec3 o = instanceMatrix[3].xyz; float w = position.y * position.y; transformed.x += w * (3.0 + 3.4 * sin(uTime * 1.9 + o.x * 5.0 + o.z * 3.0)); transformed.z += w * 2.0 * sin(uTime * 1.4 + o.z * 6.0); }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.45 + 0.8 * vUp;'); };
  const q = new THREE.InstancedMesh(g, m, N), o = new THREE.Object3D(), c = new THREE.Color(), a0 = new THREE.Color('#5c7d2c'), a1 = new THREE.Color('#d9b45a'); let k = 0;
  for (let i = 0; k < N && i < N * 4; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / (N * 1.5)) * 1.12, x = Math.cos(a) * r + Math.sin(i * 7.1) * 0.02, z = Math.sin(a) * r * 0.9 + Math.cos(i * 5.3) * 0.02, edge = 0.94 + 0.1 * Math.sin(Math.atan2(z, x) * 3 + 1) + 0.05 * Math.sin(Math.atan2(z, x) * 7); if (Math.hypot(x, z * 1.1) > edge || (Math.abs(x) < 0.26 && Math.abs(z - 0.03) < 0.19)) continue; const h = (0.05 + 0.075 * Math.abs(Math.sin(i * 12.9))) * (0.55 + 0.6 * r); o.position.set(x, -0.012 - Math.max(0, r - 0.62) ** 2 * 0.5, z); o.rotation.set(Math.sin(i * 3.3) * 0.25, i, Math.sin(i * 1.7) * 0.25); o.scale.set(0.0062, h, 0.0028); o.updateMatrix(); q.setMatrixAt(k, o.matrix); q.setColorAt(k, c.copy(a0).lerp(a1, Math.abs(Math.sin(i * 0.77)) ** 2)); k++; }
  q.count = k; q.receiveShadow = true; q.frustumCulled = false; return q;
}
