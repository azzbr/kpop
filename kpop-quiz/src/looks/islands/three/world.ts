// The world of the islands in 3D: six islands in one sea, the heroes, a big wheel that turns, a boat, a
// whale and the clouds. The page says where to look (go) and who she is (hero); this draws it.
// It uses the kit of the Ludo table: the same material, lens, surfaces and sparks.
import * as THREE from 'three';
import { Lens } from '../../../components/games/ludo/three/lens';
import { dressed, headShadow, loadModels, newShared } from '../../../components/games/ludo/three/models';
import { Sparks } from '../../../components/games/ludo/three/sparks';
import { paint } from '../../../components/games/ludo/three/surfaces';
import { REDUCED, clamp, easeOut } from '../../../components/games/art/kit';
import { moodNow } from './mood';
import type { Mood } from './mood';
import { sky, skyLight, water } from './sea';
import type { Water } from './sea';
import { ISLES, SPOT } from './shore';
import type { Isle } from './shore';
import { between, eyeFor, planFor } from './view';
import type { Eye, Plan, Room, Where } from './view';

export const HEROES = ['cat', 'fox', 'frog', 'panda', 'monkey', 'unicorn'] as const;
export type Hero = (typeof HEROES)[number];
const MOVERS = ['wheel', 'cabin', 'boat', 'puff', 'whale', 'school', 'raft'] as const;
type Models = Record<Isle | Hero | (typeof MOVERS)[number], THREE.BufferGeometry>;
let kit: Promise<Models> | null = null;
/** Fetched once and kept: coming back from a game only needs the graphics chip again. */
export const fetchWorld = () => (kit ??= Promise.all([loadModels([...ISLES, ...MOVERS], 'islands'), loadModels(HEROES)]).then(([a, b]) => ({ ...a, ...b }) as Models).catch(e => { kit = null; throw e; }));

/** Steps down when the pictures come too slowly, as on the Ludo table. */
const LEVELS = [{ dpr: 1.6, samples: 4, fancy: true, sun: 2048, grass: 1 }, { dpr: 1.3, samples: 4, fancy: true, sun: 2048, grass: 0.7 }, { dpr: 1, samples: 4, fancy: true, sun: 1024, grass: 0.4 }, { dpr: 1, samples: 0, fancy: false, sun: 1024, grass: 0 }];
const ASKED = new URLSearchParams(location.search).get('level'), PINNED = ASKED !== null;
/** The home of each friend: whoever isn't her hero waits on an island. */
const COATS = ['#3f8cff', '#ff7a45', '#4fc46a', '#ff4f9a', '#ffb01f', '#9a6bff'];
const CABINS = ['#ff4b5f', '#ffc31f', '#36c46a', '#35b5ff', '#9a6bff', '#ff7a2e', '#ff5fa8', '#2fc9b8'];
const FRIEND: [number, number] = [0.72, 1.34], GROUND = 0.29, SMALL = 0.62;
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

interface Body { who: Hero; mesh: THREE.InstancedMesh; head: THREE.InstancedBufferAttribute; coat: THREE.InstancedBufferAttribute; x: number; y: number; z: number; way: number; size: number; hop: number; look: [number, number]; seed: number }
interface Leap { from: [number, number, number, number]; to: [number, number, number, number]; t: number; time: number; high: number; spin: boolean; done?: () => void }

export class World {
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(24, 1, 0.5, 420); private lens: Lens; private shared = newShared(); private mood: Mood;
  private sun: THREE.DirectionalLight; private sea: Water; private dome: THREE.Mesh; private env: THREE.Texture; private isles = {} as Record<Isle, THREE.Mesh>; private grass: THREE.InstancedMesh[] = [];
  private wheel: THREE.Mesh; private cabins: THREE.InstancedMesh; private boat: THREE.Mesh; private whale: THREE.Mesh; private school: THREE.Mesh; private raft: THREE.Mesh; private puffs: THREE.InstancedMesh; private beam: THREE.Mesh | null = null; private dark: THREE.InstancedMesh;
  private people: Body[] = []; private leap: Leap | null = null; private me: Hero = 'cat'; private meAt: Isle | 'raft' = 'raft'; private skin: THREE.MeshStandardMaterial; private skinDark: THREE.Material;
  private sparks = new Sparks(); private plan: Plan = planFor(1194, 834); private room: Room = { x: 0, y: 0, w: 1194, h: 834 };
  private where: Where = 'sea'; private eye: Eye; private from: Eye; private goal: Eye; private flight = 1; private flightTime = 1;
  private time = 0; private last = 0; private raf = 0; private seen = 0; private slow = 0; private level = PINNED ? clamp(Number(ASKED) || 0, 0, 3) : 0; private dpr = 0; private w = 0; private h = 0; private odd = 0; private busyTill = 0; private whaleAt = -1; private whaleSpot: [number, number, number] = [0, 0, 1]; private smokeAt = 0; private held = false; private gone = false; private drag = { x: 0, y: 0, tx: 0, ty: 0 };
  /** Set by the page. */
  onLost: () => void = () => {}; onReady: () => void = () => {};
  readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, G: Models, o: { snow: boolean; school: boolean }) {
    this.canvas = canvas;
    const gl = this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }), { scene, shared } = this, mood = this.mood = moodNow();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!this.gone) this.onLost(); }, { once: true });
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.shadowMap.autoUpdate = false; gl.info.autoReset = false;
    this.lens = new Lens(gl); this.lens.grain = 0.01; this.lens.vivid = 1.16;
    const bumps = paint(gl, 'bumps', 512).normal, soil = paint(gl, 'soil', 512).normal; shared.bumps.value = bumps; shared.ground.value = null;
    this.dome = sky(soil, shared.time, mood); scene.add(this.dome); this.env = skyLight(gl, this.dome, mood); scene.add(this.dome); scene.environment = this.env; scene.environmentIntensity = mood.air; scene.fog = new THREE.Fog(mood.haze, 30, 130);
    this.sun = new THREE.DirectionalLight(mood.sun, mood.power); this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(LEVELS[this.level].sun); this.sun.shadow.radius = 3; this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.05; scene.add(this.sun, this.sun.target);
    this.sea = water(bumps, soil, shared.time, mood); scene.add(this.sea.mesh); if (REDUCED()) this.sea.still.value = 0.6;
    const white = o.snow ? `{ vec3 up = gOwn; float lie = smoothstep(0.5, 0.82, up.y + (gGrit) * 0.5) * smoothstep(0.1, 0.2, vPlace.y) * step(vTint.a, 0.2) * mix(0.3, 1.0, smoothstep(0.4, 0.75, vMat.r)) * smoothstep(0.34, 0.5, texture2D(uBumps, vPlace.xz * 0.13).a + 0.35 * vMat.r - 0.24); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.94, 1.0), lie * 0.9); }` : '';
    const lamps = `totalEmissiveRadiance *= ${mood.lamps.toFixed(2)};${o.snow ? ' { vec2 cell = floor(vPlace.xz * 34.0); float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453); totalEmissiveRadiance += vec3(0.8, 0.95, 1.2) * step(0.985, h) * step(0.8, gOwn.y) * step(0.2, vPlace.y) * pow(max(0.0, sin(uTime * 1.3 + h * 900.0)), 14.0) * 1.2; }' : ''}`;
    const look = dressed({ shared, bumps: soil, bump: 1.35, bumpScale: 0.62, grit: 0.5, paint: white, glow: lamps, key: `isle${o.snow ? 'white' : ''}${mood.id}` }), plain = dressed({ shared, bump: 0.25, clearcoat: 0.4, glow: lamps, key: `mover${mood.id}` });
    const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; scene.add(q); return q; };
    for (const i of ISLES) this.isles[i] = add(G[i], look);
    this.wheel = add(G.wheel, plain); this.boat = add(G.boat, plain); this.school = add(G.school, plain); this.raft = add(G.raft, look); this.whale = add(G.whale, dressed({ shared, bump: 0.1, clearcoat: 0.8, key: 'whale' })); this.whale.visible = false; this.school.visible = o.school;
    const cabin = G.cabin.clone(), coats = new Float32Array(CABINS.flatMap(c => { const k = new THREE.Color(c); return [k.r, k.g, k.b, 1]; })); cabin.setAttribute('aCoat', new THREE.InstancedBufferAttribute(coats, 4)); this.cabins = new THREE.InstancedMesh(cabin, dressed({ shared, bump: 0.1, clearcoat: 0.6, key: 'cabin' }), 8); this.cabins.castShadow = true; this.cabins.frustumCulled = false; scene.add(this.cabins);
    const fluff = G.puff.clone(); fluff.setAttribute('aCoat', new THREE.InstancedBufferAttribute(new Float32Array(14 * 4).fill(1), 4)); this.puffs = new THREE.InstancedMesh(fluff, dressed({ shared, bump: 0.5, glow: `totalEmissiveRadiance += vec3(${mood.id === 'night' ? '0.05, 0.07, 0.16' : '0.16, 0.17, 0.2'});`, key: `puff${mood.id}` }), 14); this.puffs.castShadow = true; this.puffs.frustumCulled = false; scene.add(this.puffs);
    this.skin = dressed({ shared, bump: 0.62, sheen: 0.5, heads: true, key: 'hero' }); this.skinDark = headShadow();
    HEROES.forEach((who, n) => {
      const g = G[who].clone(), coat = new THREE.InstancedBufferAttribute(new Float32Array(4), 4), head = new THREE.InstancedBufferAttribute(new Float32Array(2), 2), c = new THREE.Color(COATS[n]); coat.setXYZW(0, c.r, c.g, c.b, 1); head.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aCoat', coat); g.setAttribute('aHead', head);
      const mesh = new THREE.InstancedMesh(g, this.skin, 1); mesh.customDepthMaterial = this.skinDark; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
      this.people.push({ who, mesh, head, coat, x: 0, y: GROUND, z: 0, way: 0, size: SMALL, hop: 0, look: [0, 0], seed: n * 1.7 });
    });
    // The soft dark under everybody's feet.
    const spot = new THREE.PlaneGeometry(1, 1); spot.rotateX(-Math.PI / 2); this.dark = new THREE.InstancedMesh(spot, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; void main() { vec2 p = vUv * 2.0 - 1.0; float r = dot(p, p); gl_FragColor = vec4(0.03, 0.05, 0.1, exp(-r * 3.6) * smoothstep(1.0, 0.6, r) * 0.5); }' }), 6); this.dark.frustumCulled = false; this.dark.renderOrder = 2; scene.add(this.dark);
    if (mood.lamps > 1) { // the lighthouse sends its light round
      const g = new THREE.ConeGeometry(1.5, 11, 28, 1, true); g.translate(0, -5.5, 0); g.rotateZ(Math.PI / 2);
      this.beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vL; varying vec3 vN, vV; void main() { vL = position.x / 11.0; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float vL; varying vec3 vN, vV; void main() { float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * e * 0.32 * pow(1.0 - clamp(vL, 0.0, 1.0), 1.4), 1.0); }' })); this.beam.frustumCulled = false; this.beam.renderOrder = 6; scene.add(this.beam);
    }
    scene.add(this.sparks.mesh);
    this.lens.fancy = LEVELS[this.level].fancy;
    ISLES.forEach((i, n) => { const m = blades(G[i], shared.time, n, o.snow); if (m) { this.isles[i].add(m); this.grass.push(m); } });
    this.eye = this.from = this.goal = eyeFor('sea', this.plan, this.room);
    this.lay();
  }

  // ── what the page asks for ──
  /** The size of the page, and the part of it that is free for the world. */
  size(w: number, h: number, room: Room) {
    const same = w === this.plan.w && h === this.plan.h && (['x', 'y', 'w', 'h'] as const).every(k => Math.abs(room[k] - this.room[k]) < 1); if (same) return;
    this.plan = planFor(w, h, room); this.room = room; this.goal = eyeFor(this.where, this.plan, room); if (this.flight >= 1) this.eye = this.from = this.goal; this.lay(); this.tighten();
    if (!this.leap) this.stand();
  }
  go(where: Where, room: Room, quick = false) {
    const was = this.where; this.room = room; this.where = where; this.from = this.eye; this.goal = eyeFor(where, this.plan, room); this.flight = 0; this.flightTime = quick ? 0.001 : REDUCED() ? 0.001 : was === 'door' ? 1.9 : where === 'door' ? 1.4 : 1.05; if (quick) { this.eye = this.from = this.goal; this.flight = 1; }
    const to = where === 'door' ? 'raft' : where === 'sea' ? (this.meAt === 'raft' ? 'arcade' : this.meAt) : where;
    if (to !== this.meAt) { const before = this.spotOf(this.meAt); this.meAt = to; if (quick || REDUCED()) this.stand(); else this.jump(before, this.spotOf(to), was === 'door' ? 1.45 : 0.95); }
    this.wake(3); this.tighten();
  }
  /** Who she is. A new animal drops in from above. */
  hero(who: Hero, color: string, show = false) {
    const changed = who !== this.me; this.me = who; const b = this.mine(), c = new THREE.Color(color); b.coat.setXYZW(0, c.r, c.g, c.b, 1); b.coat.needsUpdate = true;
    this.people.forEach((p, n) => { if (p !== b) { const k = new THREE.Color(COATS[n]); p.coat.setXYZW(0, k.r, k.g, k.b, 1); p.coat.needsUpdate = true; } });
    if (this.leap && !changed) return; this.leap = null; this.stand();
    if (show && !REDUCED()) { const s = this.spotOf(this.meAt); if (changed) this.leap = { from: [s[0], s[1] + 3.2, s[2], s[3]], to: s, t: 0, time: 0.42, high: 0, spin: false, done: () => this.burst(s[0], s[1] + 0.2, s[2], color) }; else { b.hop = 1; this.burst(s[0], s[1] + 0.5, s[2], color); } }
    this.wake(2);
  }
  /** Somebody tapped the world: whoever is there jumps. */
  poke(isle: Isle | 'raft') { for (const b of this.people) { const at = isle === 'raft' ? this.plan.raft : this.plan.at[isle]; if (Math.hypot(b.x - at[0], b.z - at[1]) < 3) b.hop = 1; } this.wake(1.5); }
  /** The world leans a little after her finger. */
  lean(x: number, y: number) { this.drag.tx = clamp(x, -1, 1); this.drag.ty = clamp(y, -1, 1); this.wake(1); }
  cheer() { const b = this.mine(); b.hop = 1; const s = this.spotOf(this.meAt); this.burst(s[0], s[1] + 0.8, s[2], '#ffd34d'); this.wake(2); }

  start() { if (this.raf || this.gone) return; this.last = 0; const run = (now: number) => { this.raf = requestAnimationFrame(run); this.draw(now); }; this.raf = requestAnimationFrame(run); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** Tests and pictures: time stands still until step() moves it. */
  hold(on = true) { this.held = on; }
  step(seconds: number) { for (let t = 0; t < seconds; t += 1 / 60) this.move(1 / 60); this.odd = 0; this.gl.shadowMap.needsUpdate = true; this.shoot(); }
  info() { return { level: this.level, dpr: this.dpr, calls: this.gl.info.render.calls, triangles: this.gl.info.render.triangles, flight: this.flight, where: this.where, meAt: this.meAt, mood: this.mood.id }; }
  dispose() { this.gone = true; this.stop(); this.lens.dispose(); this.sparks.dispose(); this.env.dispose(); this.scene.traverse(o => { const q = o as THREE.Mesh; if (q.isMesh) { (Array.isArray(q.material) ? q.material : [q.material]).forEach(m => m.dispose()); if (!(q as THREE.InstancedMesh).isInstancedMesh) q.geometry.dispose(); } }); this.gl.dispose(); this.gl.forceContextLoss(); }

  // ── where things are ──
  private mine() { return this.people.find(b => b.who === this.me)!; }
  private spotOf(at: Isle | 'raft'): [number, number, number, number] { if (at === 'raft') return [this.plan.raft[0], 0.21, this.plan.raft[1] + 0.1, 1]; const [x, z] = this.plan.at[at]; return [x + SPOT[0], GROUND, z + SPOT[1], SMALL]; }
  private lay() {
    for (const i of ISLES) this.isles[i].position.set(this.plan.at[i][0], 0, this.plan.at[i][1]);
    this.raft.position.set(this.plan.raft[0], 0.02, this.plan.raft[1]); this.sea.place(this.plan);
    const [ax, az] = this.plan.at.arcade; this.wheel.position.set(ax - 0.95, 0.27 + 1.28 * 1.12, az - 0.62); this.wheel.scale.setScalar(1.06); this.beam?.position.set(ax + 1.32, 1.94, az - 0.92);
  }
  /** Everybody at their place, at once. */
  private stand() {
    const s = this.spotOf(this.meAt), b = this.mine(); [b.x, b.y, b.z, b.size] = s; b.way = 0;
    let n = 0; for (const p of this.people) if (p !== b) { const isle = ISLES[(n++ + 1) % 6], [x, z] = this.plan.at[isle]; p.x = x + FRIEND[0]; p.z = z + FRIEND[1]; p.y = GROUND - 0.015; p.size = SMALL * 0.94; p.way = -0.25; }
  }
  private jump(from: [number, number, number, number], to: [number, number, number, number], time: number) { this.stand(); const b = this.mine(); [b.x, b.y, b.z, b.size] = from; const far = Math.hypot(from[0] - to[0], from[2] - to[2]); this.leap = { from, to, t: 0, time, high: 1.6 + far * 0.16, spin: far > 5, done: () => { this.dust(to[0], to[1], to[2]); b.hop = 0.35; } }; this.dust(from[0], from[1], from[2]); }
  private wake(s: number) { this.busyTill = Math.max(this.busyTill, this.time + s); }
  /** The sharp part of the shadows follows the camera. */
  private tighten() {
    const c = this.sun.shadow.camera, p = this.plan, at = this.where === 'door' ? p.raft : this.where === 'sea' ? [0, 0] : p.at[this.where], r = this.where === 'door' ? 3.4 : this.where === 'sea' ? (p.shape === 'tall' ? 15 : p.shape === 'strip' ? 20 : 12.5) : 5.2;
    Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 70 }); c.updateProjectionMatrix();
    const [sx, sy, sz] = this.mood.from, l = 30 / Math.hypot(sx, sy, sz); this.sun.position.set(at[0] + sx * l, sy * l, at[1] + sz * l); this.sun.target.position.set(at[0], 0, at[1]); this.sun.target.updateMatrixWorld();
  }
  private burst(x: number, y: number, z: number, color: string) { const s = this.meAt === 'raft' ? 1 : 0.7; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, v = 2.1 + Math.random() * 1.5; this.sparks.add('star', x, y + 0.3, z, { v: [Math.cos(a) * v * s, 2.2 + Math.random() * 1.6, Math.sin(a) * v * 0.7 * s], g: 7, life: 0.7 + Math.random() * 0.3, size: (0.1 + Math.random() * 0.08) * s, spin: 5, color: i % 3 ? color : '#ffe28a' }); } this.dust(x, y, z); }
  private dust(x: number, y: number, z: number) { const s = this.meAt === 'raft' ? 1 : 0.65; for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283; this.sparks.add('puff', x + Math.cos(a) * 0.2 * s, y + 0.06, z + Math.sin(a) * 0.2 * s, { v: [Math.cos(a) * 1.6 * s, 0.5, Math.sin(a) * 1.3 * s], g: -0.3, life: 0.55, size: 0.22 * s, grow: 0.5 * s, color: '#fff3dc' }); } }

  // ── every picture ──
  private draw(now: number) {
    if (this.held || this.gone) return;
    const raw = this.last ? (now - this.last) / 1000 : 0; this.last = now;
    // Nothing going on: every second picture is enough for waves and clouds, and saves the battery.
    const live = this.flight < 1 || !!this.leap || this.time < this.busyTill; this.odd++; this.pending += Math.min(0.1, raw);
    if (!live && this.odd % 2 && this.seen > 4) return;
    this.tune(raw); this.move(Math.min(0.066, this.pending)); this.pending = 0;
    this.gl.shadowMap.needsUpdate = live || this.odd % 4 === 0 || this.seen < 4; this.shoot();
  }
  private pending = 0;
  private put = new THREE.Matrix4(); private pos = new THREE.Vector3(); private rot = new THREE.Quaternion(); private grow = new THREE.Vector3(); private turn = new THREE.Euler(0, 0, 0, 'YXZ');
  private move(dt: number) {
    const calm = REDUCED(), T = (this.time += dt), p = this.plan; this.shared.time.value = calm ? 0 : T; this.sparks.step(dt);
    // The camera.
    if (this.flight < 1) { this.flight = Math.min(1, this.flight + dt / this.flightTime); this.eye = this.flight >= 1 ? this.goal : between(this.from, this.goal, smooth(this.flight)); }
    this.drag.x += (this.drag.tx - this.drag.x) * Math.min(1, dt * 3); this.drag.y += (this.drag.ty - this.drag.y) * Math.min(1, dt * 3);
    // The big wheel and its cabins.
    const spin = calm ? 0.3 : T * 0.16; this.wheel.rotation.z = spin; const wp = this.wheel.position;
    for (let i = 0; i < 8; i++) { const a = spin + (i / 8) * Math.PI * 2; this.turn.set(0, 0, calm ? 0 : Math.sin(T * 1.2 + i) * 0.07); this.cabins.setMatrixAt(i, this.put.compose(this.pos.set(wp.x + Math.cos(a) * 0.94 * 1.06, wp.y + Math.sin(a) * 0.94 * 1.06, wp.z), this.rot.setFromEuler(this.turn), this.grow.setScalar(1.05))); } this.cabins.instanceMatrix.needsUpdate = true;
    if (this.beam) this.beam.rotation.y = calm ? 0.6 : T * 0.4;
    // The boat goes round between the islands.
    { const wide = p.shape === 'wide', a = calm ? 0.8 : T * (wide ? 0.05 : 0.045), rx = p.shape === 'tall' ? 1.1 : p.shape === 'strip' ? 17 : 11.2, rz = p.shape === 'tall' ? 14.5 : p.shape === 'strip' ? 4.6 : 0.7, x = Math.cos(a) * rx, z = Math.sin(a) * rz + (wide ? -0.6 : p.shape === 'tall' ? -1 : 0), dx = -Math.sin(a) * rx, dz = Math.cos(a) * rz; this.boat.position.set(x, 0.03 + (calm ? 0 : Math.sin(T * 1.5) * 0.03), z); this.boat.rotation.set(calm ? 0 : Math.sin(T * 1.1) * 0.05, Math.atan2(-dz, dx), calm ? 0 : Math.sin(T * 1.3 + 1) * 0.04, 'YXZ'); this.boat.scale.setScalar(0.92); }
    if (this.school.visible) { this.school.position.set(p.school[0], 0.02 + (calm ? 0 : Math.sin(T * 1.2) * 0.03), p.school[1]); this.school.rotation.set(calm ? 0 : Math.sin(T * 0.9) * 0.03, 0.15, 0); }
    this.raft.rotation.set(calm ? 0 : Math.sin(T * 0.9) * 0.012, 0, calm ? 0 : Math.sin(T * 0.7 + 1) * 0.014); this.raft.position.y = 0.02 + (calm ? 0 : Math.sin(T * 1.1) * 0.014);
    this.dive(T, calm); this.drift(T, calm); this.smoke(T, calm); this.crowd(dt, T, calm);
  }
  /** Now and then a whale comes up for air. */
  private dive(T: number, calm: boolean) {
    const w = this.whale; if (calm) { w.visible = false; return; }
    if (this.whaleAt < 0) this.whaleAt = T + 6; const k = (T - this.whaleAt) / 5.2; if (k < 0) { w.visible = false; return; }
    if (k >= 1) { this.whaleAt = T + 16 + ((T * 7.3) % 12); w.visible = false; return; }
    if (!w.visible) { const l: [number, number, number][] = this.where === 'door' ? [[-4.5, this.plan.raft[1] - 5, 1], [4.6, this.plan.raft[1] - 6, -1]] : this.plan.shape === 'tall' ? [[0.2, -6, 1], [0.1, 4.2, -1]] : this.plan.shape === 'strip' ? [[-6.4, 3.6, 1], [0, -3.4, 1], [6.4, 3.4, -1]] : [[-3.6, -0.4, 1], [3.7, -0.2, -1], [-3.4, 7.4, 1]]; this.whaleSpot = l[Math.floor(T * 3.7) % l.length]; w.visible = true; }
    const [x, z, d] = this.whaleSpot, up = Math.sin(k * Math.PI), s = 0.95; w.scale.setScalar(s); w.position.set(x + (k - 0.5) * 2.4 * d, -0.62 + up * 0.62, z); w.rotation.set(0, d > 0 ? -0.2 : Math.PI + 0.2, (0.5 - k) * 0.55, 'YXZ');
    if (k > 0.36 && k < 0.6 && Math.random() < 0.5) for (let i = 0; i < 2; i++) this.sparks.add('puff', w.position.x + 0.12 * d, w.position.y + 0.42, z, { v: [(Math.random() - 0.5) * 1.1, 3.1 + Math.random(), (Math.random() - 0.5) * 1.1], g: 6.5, life: 0.75, size: 0.1, grow: 0.14, color: '#e9fbff' });
  }
  private drift(T: number, calm: boolean) {
    const p = this.plan, t = calm ? 0 : T, wide = p.shape === 'tall' ? 11 : p.shape === 'strip' ? 27 : 17, back = p.shape === 'tall' ? 17 : p.shape === 'strip' ? 7 : 11, door = this.where === 'door';
    for (let i = 0; i < 14; i++) {
      const r = (i * 0.618) % 1, q = (i * 0.377) % 1, side = i % 2 ? 1 : -1; let x: number, y: number, z: number, s = 0.8 + r * 0.7;
      if (i < 8) { x = ((((r * 2 * wide + t * (0.16 + q * 0.1)) % (2 * wide)) + 2 * wide) % (2 * wide)) - wide; z = -back - 1.5 - q * 5; y = 1.6 + r * 2; s *= 1.25; } // behind the last islands
      else if (i < 12) { x = side * (wide * 0.78 + q * 2.4) + Math.sin(t * 0.07 + i) * 0.7; z = back * (0.35 + 0.5 * q) * (i < 10 ? 1 : -0.4); y = 2.4 + r; } // at the sides
      else { x = side * wide * (door ? 0.4 : 0.62) + Math.sin(t * 0.06 + i * 2) * 1.2; z = p.raft[1] - (door ? 9 : 1.6); y = 2.9; }
      this.puffs.setMatrixAt(i, this.put.compose(this.pos.set(x, y + (calm ? 0 : Math.sin(t * 0.4 + i) * 0.08), z), this.rot.setFromEuler(this.turn.set(0, r * 6, 0)), this.grow.set(s, s * 0.86, s)));
    }
    this.puffs.instanceMatrix.needsUpdate = true;
  }
  private smoke(T: number, calm: boolean) { if (calm || T < this.smokeAt) return; this.smokeAt = T + 0.34; const [x, z] = this.plan.at.me; this.sparks.add('puff', x + 0.1, 2.16, z - 0.66, { v: [0.32, 0.62, -0.05], g: -0.32, life: 2.6, size: 0.1, grow: 0.15, color: this.mood.id === 'night' ? '#aab4dd' : '#ffffff' }); }
  private crowd(dt: number, T: number, calm: boolean) {
    const me = this.mine(), L = this.leap; let tip = 0;
    if (L) {
      L.t = Math.min(1, L.t + dt / L.time); const k = L.high ? L.t * L.t * (3 - 2 * L.t) * 0.5 + L.t * 0.5 : L.t * L.t; me.x = L.from[0] + (L.to[0] - L.from[0]) * k; me.z = L.from[2] + (L.to[2] - L.from[2]) * k; me.y = L.from[1] + (L.to[1] - L.from[1]) * k + 4 * L.high * L.t * (1 - L.t); me.size = L.from[3] + (L.to[3] - L.from[3]) * k;
      const way = L.high && Math.hypot(L.to[0] - L.from[0], L.to[2] - L.from[2]) > 0.5 ? Math.atan2(L.to[0] - L.from[0], L.to[2] - L.from[2]) : 0; me.way = L.t < 0.82 ? way : way * (1 - (L.t - 0.82) / 0.18); tip = L.spin ? easeOut(L.t) * Math.PI * 2 : 0;
      if (L.high && Math.random() < dt * 40) this.sparks.add('star', me.x, me.y + 0.4 * me.size, me.z, { v: [0, 0.2, 0], g: 1.2, life: 0.5, size: 0.09 * me.size + 0.03, spin: 4, color: '#ffe28a' });
      if (L.t >= 1) { this.leap = null; L.done?.(); }
    }
    this.people.forEach((b, i) => {
      b.hop = Math.max(0, b.hop - dt * 1.7); const mine = b === me, wait = calm ? 0 : Math.max(0, Math.sin(T * 0.7 + b.seed * 2.3) - 0.93) * 12, h = calm ? 0 : Math.abs(Math.sin(b.hop * Math.PI * 1.7)) * 0.55 * Math.min(1, b.hop * 2) + Math.abs(Math.sin(T * 7 + b.seed)) * 0.1 * Math.min(1, wait), breath = calm ? 0 : Math.sin(T * 2.1 + b.seed) * 0.013, squash = b.hop > 0 && h < 0.06 ? (0.06 - h) * 1.8 : 0, s = b.size;
      this.turn.set(mine ? tip : 0, b.way + (calm || (mine && this.leap) ? 0 : Math.sin(T * 0.5 + b.seed) * 0.12), 0); this.rot.setFromEuler(this.turn); this.pos.set(b.x, b.y + h * s, b.z);
      if (tip && mine) { const mid = this.grow.set(0, 0.62 * s, 0).applyQuaternion(this.rot); this.pos.y += 0.62 * s - mid.y; this.pos.x -= mid.x; this.pos.z -= mid.z; }
      b.mesh.setMatrixAt(0, this.put.compose(this.pos, this.rot, this.grow.set(s * (1 + squash * 0.6), s * (1 - squash + breath), s * (1 + squash * 0.6)))); b.mesh.instanceMatrix.needsUpdate = true;
      const up = this.where === 'door' ? 0.04 : 0.3, yaw = calm ? 0 : Math.sin(T * 0.6 + b.seed * 2) * 0.3 + (this.where === 'door' && mine ? this.drag.x * 0.5 : 0), nod = -up + (calm ? 0 : Math.sin(T * 1.3 + b.seed) * 0.04), e = Math.min(1, dt * 5); b.look[0] += (yaw - b.look[0]) * e; b.look[1] += (nod - b.look[1]) * e; b.head.setXY(0, b.look[0], b.look[1]); b.head.needsUpdate = true;
      const floor = mine && L ? (L.t < 0.5 ? L.from[1] : L.to[1]) : b.y, d = Math.max(0.25, 1 - (this.pos.y - floor) * 0.5) * s * 1.25, over = mine && L && L.high && L.t > 0.12 && L.t < 0.88 ? 0 : d; this.dark.setMatrixAt(i, this.put.makeScale(over, 1, over).setPosition(b.x, floor + 0.022, b.z));
    });
    this.dark.instanceMatrix.needsUpdate = true;
  }
  private shoot() {
    const { w, h } = this.plan, L = LEVELS[this.level], d = Math.min(window.devicePixelRatio || 1, L.dpr), calm = REDUCED(); if (!w || !h) return;
    if (w !== this.w || h !== this.h || d !== this.dpr) { this.w = w; this.h = h; this.dpr = d; this.gl.setPixelRatio(d); this.gl.setSize(w, h, false); this.lens.size(Math.round(w * d), Math.round(h * d), L.samples); }
    const e = this.eye, c = this.camera, sway = calm ? 0 : Math.sin(this.time * 0.21) * 0.012, yaw = e.yaw + sway - this.drag.x * 0.045, pitch = e.pitch + this.drag.y * 0.03, cp = Math.cos(pitch); c.fov = e.fov; c.aspect = w / h; c.near = Math.max(0.4, e.far * 0.12); c.position.set(e.to[0] + Math.sin(yaw) * cp * e.far, e.to[1] + Math.sin(pitch) * e.far, e.to[2] + Math.cos(yaw) * cp * e.far); c.lookAt(e.to[0], e.to[1], e.to[2]); c.setViewOffset(w, h, e.shift[0], e.shift[1], w, h); c.updateMatrixWorld(); this.dome.position.copy(c.position); this.sea.far.value = e.far * 1.12 + 5; (this.scene.fog as THREE.Fog).near = e.far * 1.2 + 6; (this.scene.fog as THREE.Fog).far = e.far * 1.2 + 90;
    // The miniature look: sharp in the middle, soft at the far and the near edge.
    if (this.where === 'door' && this.flight > 0.5) { const [x, y] = [0.5 + ((this.room.x + this.room.w / 2) / w - 0.5), 1 - (this.room.y + this.room.h * 0.55) / h]; this.lens.focus.set(x, y, 0.75); this.lens.band.set(-0.2, 1.2); } else { this.lens.focus.set(0.5, 0.5, 0); this.lens.band.set(this.where === 'sea' ? 0.07 : 0.04, this.where === 'sea' ? 0.9 : 0.94); }
    this.sparks.show(); this.gl.info.reset(); this.lens.shoot(this.scene, c, calm ? 0 : this.time);
    if (this.seen++ === 1) { if (this.gl.info.programs?.some(q => (q as unknown as { diagnostics?: { runnable: boolean } }).diagnostics?.runnable === false)) { this.onLost(); return; } this.onReady(); }
  }
  private tune(raw: number) {
    if (PINNED || raw > 1.5 || this.seen < 14) return;
    const last = this.level >= LEVELS.length - 1, busy = this.flight < 1 || this.time < this.busyTill; this.slow = clamp(this.slow + (raw > (last ? 1 / 15 : 1 / 42) ? Math.min(raw, 0.5) * (busy ? 1 : 0.6) : -raw * 1.2), 0, 9); if (this.slow < (last ? 3 : 1.5)) return;
    if (last) { this.slow = 0; this.onLost(); return; }
    this.slow = 0; this.seen = 4; this.level++; const L = LEVELS[this.level]; this.dpr = 0; this.lens.fancy = L.fancy; this.grass.forEach(g => { g.count = Math.round(g.userData.all * L.grass); g.visible = g.count > 0; });
    if (this.sun.shadow.mapSize.x !== L.sun) { this.sun.shadow.mapSize.setScalar(L.sun); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
  }
}

/** Blades of grass that move in the wind, wherever an island is green and flat. */
function blades(g: THREE.BufferGeometry, time: { value: number }, seed: number, snow: boolean): THREE.InstancedMesh | null {
  const pos = g.attributes.position, nor = g.attributes.normal, tint = g.attributes.aTint, idx = g.index!, tri = idx.count / 3, places: number[] = []; let s = 11 + seed * 97; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const most = snow ? 420 : 1500, green = (i: number) => { const a = tint.getX(i), b = tint.getY(i), c = tint.getZ(i); return b > a * 1.12 && b > c * 1.12 && b > 0.5 && nor.getY(i) > 0.88 && pos.getY(i) < 0.62 && pos.getY(i) > 0.2; };
  for (let k = 0; k < most * 24 && places.length < most * 4; k++) { const t = Math.floor(r() * tri) * 3, a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2); if (!green(a) || !green(b) || !green(c)) continue; let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, at = (n: 'getX' | 'getY' | 'getZ') => pos[n](a) * w + pos[n](b) * u + pos[n](c) * v, x = at('getX'), z = at('getZ'); if (Math.hypot(x - SPOT[0], z - SPOT[1]) < 0.42) continue; places.push(x, at('getY'), z, a); }
  const n = places.length / 4; if (n < 20) return null;
  const b = 0.024, v: number[] = []; for (const [y, w] of [[0, 1], [0.4, 0.8], [0.75, 0.5]]) v.push(-b * w, y, 0, b * w, y, 0); v.push(0, 1, 0);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); q.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.65 }); m.customProgramCacheKey = () => 'isle-grass';
  m.onBeforeCompile = o => {
    o.uniforms.uTime = time;
    o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vHigh = position.y; vec3 w = instanceMatrix[3].xyz + modelMatrix[3].xyz; float k = position.y * position.y, gust = sin(uTime * 1.6 + w.x * 1.7 + w.z * 0.9) * 0.5 + sin(uTime * 2.9 + w.x * 4.1) * 0.22 + 0.5; transformed.z += k * 0.05 * gust / max(0.04, length(instanceMatrix[2].xyz)); transformed.y -= k * 0.08 * gust; }');
    o.fragmentShader = o.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.5, 1.22, vHigh);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);');
  };
  const mesh = new THREE.InstancedMesh(q, m, n), M = new THREE.Matrix4(), R = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), light = new THREE.Color('#d8f59a');
  for (let i = 0; i < n; i++) { const a = places[i * 4 + 3]; R.setFromAxisAngle(up, r() * 6.3); mesh.setMatrixAt(i, M.compose(new THREE.Vector3(places[i * 4], places[i * 4 + 1] - 0.01, places[i * 4 + 2]), R, new THREE.Vector3(0.8 + r() * 0.7, 0.045 + r() * 0.06, 1))); mesh.setColorAt(i, C.setRGB(tint.getX(a), tint.getY(a), tint.getZ(a), THREE.SRGBColorSpace).lerp(light, 0.06 + r() * 0.2)); }
  mesh.receiveShadow = true; mesh.userData.all = n; return mesh;
}
