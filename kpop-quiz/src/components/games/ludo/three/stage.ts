// The Ludo table in 3D. What happens is in ludoShow.ts, the furniture in board.ts, the lens in lens.ts;
// here everything is put in its place for every picture, and the camera and the light are set up.
import * as THREE from 'three';
import type { Game } from '../../ludoLogic';
import { REDUCED, Shake, Words, backOut, clamp, easeOut, lerp } from '../../art/kit';
import type { Ctx } from '../../art/kit';
import { LANDS, PATH, mul, placeOf, spin } from '../ludoArt';
import type { M3 } from '../ludoArt';
import { panelsFor, roomFor } from '../ludoLayout';
import type { TableLayout } from '../ludoLayout';
import { GOLD, LudoShow } from '../ludoShow';
import type { Pawn, Spray } from '../ludoShow';
import { LAND_MODELS, MIDS, TABLE, buildBoard, laid } from './board';
import type { BoardParts, Models, Pictures } from './board';
import { PAD_TOP, clamp01 } from './hills';
import { Lens } from './lens';
import { dressed, headShadow, loadModels, newShared } from './models';
import { Pace, safely } from './pace';
import { Sparks } from './sparks';
import { paint, room } from './surfaces';

const FIGURES = ['cat', 'fox', 'frog', 'panda', 'monkey', 'unicorn'] as const, REST = ['home', 'pad', 'die', 'gift', 'cloud', 'again', 'crown'] as const;
/** What the table needs from the net, fetched once. */
export interface Kit { models: Models; light: ImageBitmap }
export async function fetchKit(): Promise<Kit> {
  const [models, light] = await Promise.all([loadModels([...LAND_MODELS, ...FIGURES, ...REST]), fetch('/models/ludo/light.png').then(async r => { if (!r.ok) throw new Error(`light: ${r.status}`); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); })]);
  return { models, light };
}

interface View { key: string; lay: TableLayout; eye: THREE.Vector3; to: THREE.Vector3; shift: [number, number]; at: Record<number, [number, number]>; wide: number; band: [number, number] }
/** Steps down when the pictures come too slowly: fewer pixels first, then a simpler lens, then smaller shadows. */
const LEVELS = [{ dpr: 1.6, samples: 4, fancy: true, sun: 2048, steps: 22 }, { dpr: 1.3, samples: 4, fancy: true, sun: 2048, steps: 14 }, { dpr: 1, samples: 4, fancy: true, sun: 1024, steps: 10 }, { dpr: 1, samples: 0, fancy: false, sun: 1024, steps: 7 }];
/** `?level=0–3` keeps one quality (tests, trying things out). */
const ASKED = new URLSearchParams(window.location.search).get('level'), PINNED = ASKED !== null;
const TILT = 0.62, TILT_UP = 0.5, TILT_FLAT = 0.16, FOV = 25;
const RING = `varying vec2 vUv; varying vec4 vC; uniform float uTime;
void main() { vec2 p = vUv * 2.0 - 1.0; float r = length(p), a, k = floor(vC.a + 0.5), n = atan(p.y, p.x); vec3 c = vC.rgb;
  if (k < 0.5) { a = exp(-r * r * 4.2) * 0.62 * smoothstep(1.0, 0.75, r); gl_FragColor = vec4(vec3(0.035, 0.012, 0.03) * a, a * fract(vC.a + 0.5) * 2.0); return; } /* the soft dark under a piece */
  if (k < 1.5) { float w = 0.74 + 0.05 * sin(uTime * 6.0); a = smoothstep(0.1, 0.03, abs(r - w)); c = vec3(1.0, 0.98, 0.9) * 1.5; } /* this one can move */
  else { float w = 0.74 + 0.05 * sin(uTime * 6.0), dash = smoothstep(-0.25, 0.1, sin(n * 9.0 - uTime * 2.4)); a = smoothstep(0.11, 0.04, abs(r - w)) * dash + smoothstep(0.78, 0.6, r) * (0.8 + 0.12 * sin(uTime * 6.0)); c = mix(c * 1.15, vec3(1.8, 1.7, 1.4), smoothstep(0.11, 0.04, abs(r - w)) * dash); if (k > 2.5) { float s = 0.4 + 0.16 * abs(cos(n * 4.0 + uTime)); a = max(a, smoothstep(s, s - 0.08, r)); c = mix(c, vec3(2.2, 1.35, 0.25), smoothstep(s, s - 0.08, r)); } } /* here it would go; with a star when somebody gets bumped */
  gl_FragColor = vec4(c * a, a * 0.95); }`;

export class LudoStage extends LudoShow {
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(FOV, 1, 4, 260);
  private lens: Lens; private shared = newShared(); private P: Pictures; private G: Models; private lightPic: THREE.Texture;
  private board: BoardParts; private sun = new THREE.DirectionalLight('#ffeed8', 3.1);
  private people: THREE.InstancedMesh[] = []; private skin: THREE.MeshStandardMaterial; private skinDark: THREE.Material; private heads: THREE.InstancedBufferAttribute[] = []; private cast = '';
  private dieMesh: THREE.Mesh; private ghosts: THREE.Mesh[] = []; private diceSkin: THREE.MeshStandardMaterial;
  private bubbles: THREE.InstancedMesh; private marks: THREE.InstancedMesh; private markLook: THREE.InstancedBufferAttribute; private glow: THREE.Mesh;
  private gifts: Record<string, THREE.InstancedMesh> = {}; private crown: THREE.Mesh; private trays: { rim: THREE.Mesh; felt: THREE.Mesh }[] = [];
  private sparks = new Sparks(); private words = new Words(); private shake = new Shake();
  private time = 0; private last = 0; private began = 0; private fired = 0; private odd = false; private slow = 0; private seen = 0; private level = PINNED ? clamp(Number(ASKED) || 0, 0, 3) : 0; private dpr = 0; private w = 0; private h = 0;
  private view: View | null = null; private laid = ''; private lookUp = 0.3; private flown = 0; private tall: number[][] = []; private way: number[][] = [];
  private was = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; private env: THREE.Texture | null = null;
  private gone = false; private onLost: () => void; private pace = new Pace();
  /** Nothing in the scene has moved since the last picture of the shadows. */
  private stillFor = 0;

  constructor(canvas: HTMLCanvasElement, kit: Kit, onLost: () => void) {
    super();
    const gl = this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.onLost = onLost; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!this.gone) onLost(); }, { once: true });
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.shadowMap.autoUpdate = false; gl.info.autoReset = false;
    this.G = kit.models; this.lens = new Lens(gl); this.lens.grain = REDUCED() ? 0.008 : 0.016;
    this.P = Object.fromEntries((['bumps', 'soil', 'glaze', 'wood', 'cherry'] as const).map(k => [k, paint(gl, k, k === 'wood' || k === 'cherry' ? 1024 : 512)])) as Pictures;
    this.shared.bumps.value = this.P.bumps.normal;
    const light = this.lightPic = new THREE.Texture(kit.light as unknown as HTMLImageElement); light.flipY = false; light.generateMipmaps = false; light.minFilter = light.magFilter = THREE.LinearFilter; light.needsUpdate = true;
    const { scene, sun, shared } = this;
    scene.background = new THREE.Color('#1c0f0c'); scene.environment = room(gl); scene.environmentIntensity = 0.62;
    sun.position.set(7.5 - 6.2, 12, 7.5 + 1.5); sun.target.position.set(7.5, 0, 7.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.radius = 3.2; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -11.5, right: 11.5, top: 11.5, bottom: -11.5, near: 2, far: 26 }); scene.add(sun, sun.target);
    this.board = buildBoard(shared, this.P, light, this.G); scene.add(this.board.group);

    this.skin = dressed({ shared, bump: 0.62, sheen: 0.5, bounce: 1.5, heads: true, key: 'figure' }); this.skinDark = headShadow();
    this.diceSkin = dressed({ shared, bump: 0.1, clearcoat: 0.45, bounce: 1.1, key: 'die' });
    this.dieMesh = new THREE.Mesh(this.G.die, this.diceSkin); this.dieMesh.castShadow = this.dieMesh.receiveShadow = true; scene.add(this.dieMesh);
    // Motion blur: while it flies the dice leaves three paler copies on its way.
    for (const o of [0.34, 0.22, 0.12]) { const m = dressed({ shared, bump: 0, key: 'ghost' }); m.transparent = true; m.opacity = o; m.depthWrite = false; const q = new THREE.Mesh(this.G.die, m); q.visible = false; q.renderOrder = 4; scene.add(q); this.ghosts.push(q); }
    this.crown = new THREE.Mesh(this.G.crown, dressed({ shared, bump: 0, key: 'crown' })); this.crown.castShadow = true; this.crown.visible = false; scene.add(this.crown);
    for (const k of ['gift', 'cloud', 'again']) { const g = this.G[k].clone(), n = 8; g.setAttribute('aCoat', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4)); const m = this.gifts[k] = new THREE.InstancedMesh(g, dressed({ shared, bump: 0.3, bounce: 1, clearcoat: 0.6, key: 'gift' }), n); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
    this.bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: shared.time },
      vertexShader: 'varying vec3 vN, vV; varying float vS; void main() { vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); vV = normalize(-m.xyz); vS = position.y * 3.0 + position.x * 2.0; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying vec3 vN, vV; varying float vS; uniform float uTime; void main() { vec3 n = normalize(vN); float e = pow(1.0 - max(0.0, dot(n, vV)), 2.2); vec3 film = 0.6 + 0.4 * cos(vec3(0.0, 2.1, 4.2) + e * 7.0 + vS + uTime * 0.7); float spot = smoothstep(0.93, 0.97, dot(n, normalize(vec3(-0.5, 0.62, 0.6)))) * 2.2 + smoothstep(0.975, 0.99, dot(n, normalize(vec3(0.5, -0.45, 0.7)))) * 0.9; float a = 0.13 + e * 0.8; gl_FragColor = vec4(film * vec3(0.75, 0.95, 1.2) * a * 1.15 + spot, a * 0.72); }' }), 24);
    this.bubbles.count = 0; this.bubbles.frustumCulled = false; this.bubbles.renderOrder = 7; scene.add(this.bubbles);
    const flatSquare = new THREE.PlaneGeometry(1, 1); flatSquare.rotateX(-Math.PI / 2); this.markLook = new THREE.InstancedBufferAttribute(new Float32Array(48 * 4), 4); flatSquare.setAttribute('aC', this.markLook);
    this.marks = new THREE.InstancedMesh(flatSquare, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uTime: shared.time }, vertexShader: 'attribute vec4 aC; varying vec2 vUv; varying vec4 vC; void main() { vUv = uv; vC = aC; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: RING }), 48);
    this.marks.count = 0; this.marks.frustumCulled = false; this.marks.renderOrder = 2; scene.add(this.marks);
    // The golden line round the yard of whoever's turn it is lights up.
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.time, uC: { value: new THREE.Color('#fff') } }, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vP; uniform vec3 uC; uniform float uTime; void main() { vec2 a = abs(vP) - 2.73 + 0.56; float d = abs(length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - 0.56), k = 0.72 + 0.28 * sin(uTime * 4.0); gl_FragColor = vec4((vec3(2.4, 1.9, 1.0) * smoothstep(0.065, 0.02, d) + uC * exp(-d * 5.0) * 0.6 * smoothstep(0.75, 0.3, d)) * k, 1.0); }' }));
    this.glow.rotation.x = -Math.PI / 2; this.glow.renderOrder = 3; scene.add(this.glow);
    // Dice trays: turned from cherry, with velvet in the colour of the land.
    const profile = ([[0.8, 0.02], [0.84, 0.05], [0.86, 0.14], [0.9, 0.185], [0.95, 0.19], [0.99, 0.15], [1, 0.08], [0.98, 0]] as const).map(([x, y]) => new THREE.Vector2(x, y)).reverse(), rim = new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(26), 64), wood = laid({ shared, light, look: this.P.cherry, scale: 1 / 5, bump: 0.4, way: 'x', coat: 0.8, key: 'tray' }), cloth = new THREE.CircleGeometry(0.84, 48);
    for (let n = 0; n < 4; n++) { const f = new THREE.MeshStandardMaterial({ color: new THREE.Color(LANDS[n].color).multiplyScalar(0.4), roughness: 0.95, normalMap: this.P.bumps.normal, normalScale: new THREE.Vector2(0.8, 0.8) }), a = new THREE.Mesh(rim, wood), b = new THREE.Mesh(cloth, f); b.rotation.x = -Math.PI / 2; a.castShadow = a.receiveShadow = b.receiveShadow = true; a.visible = b.visible = false; scene.add(a, b); this.trays.push({ rim: a, felt: b }); }
    scene.add(this.sparks.mesh);
    this.lens.fancy = LEVELS[this.level].fancy; sun.shadow.mapSize.setScalar(LEVELS[this.level].sun);
    this.bounce();
  }

  /** Takes a small picture of the lit board from above, for the light that comes off it, and one all round from its middle, for what figures and dice reflect. */
  private bounce() {
    const { gl, scene, shared } = this, hide = [this.dieMesh, this.marks, this.glow, this.board.smoke, this.sparks.mesh, this.bubbles]; hide.forEach(o => { o.visible = false; });
    gl.shadowMap.needsUpdate = true;
    const from = new THREE.OrthographicCamera(-10.5, 10.5, 10.5, -10.5, 1, 40); from.position.set(7.5, 20, 7.5); from.up.set(0, 0, 1); from.lookAt(7.5, 0, 7.5); from.scale.x = -1; from.updateMatrixWorld();
    const t = new THREE.WebGLRenderTarget(128, 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); t.texture.colorSpace = THREE.LinearSRGBColorSpace;
    gl.setRenderTarget(t); gl.render(scene, from); shared.ground.value = t.texture;
    const cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eyes = new THREE.CubeCamera(0.1, 60, cube), was = scene.background; eyes.position.set(7.5, 1.1, 8.4); scene.background = scene.environment; scene.backgroundIntensity = 1; eyes.update(gl, scene); scene.background = was;
    const pm = new THREE.PMREMGenerator(gl); this.env = pm.fromCubemap(cube.texture).texture; pm.dispose(); cube.dispose(); gl.setRenderTarget(null);
    for (const m of [this.skin, this.diceSkin, this.crown.material as THREE.MeshStandardMaterial, ...Object.values(this.gifts).map(g => g.material as THREE.MeshStandardMaterial)]) { m.envMap = this.env; m.envMapIntensity = m === this.skin ? 0.75 : 0.95; }
    hide.forEach(o => { o.visible = true; });
  }

  // ── the camera ──
  fit(w: number, h: number, turned: boolean): TableLayout { return this.look(w, h, turned).lay; }
  private look(w: number, h: number, turned: boolean): View {
    const key = `${w}/${h}/${turned}`; if (this.view?.key === key) return this.view;
    const { upright, min } = roomFor(w, h), tilt = turned ? TILT_FLAT : upright ? TILT_UP : TILT, free = { w: upright ? w - 6 : w - 2 * min, h: upright ? h - 2 * min : h - 6 }, to = new THREE.Vector3(7.5, 0, 7.5), dir = new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt)), cam = new THREE.PerspectiveCamera(FOV, w / h, 4, 260), p = new THREE.Vector3();
    const rim = [[-0.5, 0.1, -0.5], [15.5, 0.1, -0.5], [-0.5, 0.1, 15.5], [15.5, 0.1, 15.5], [-0.5, TABLE, 15.5], [15.5, TABLE, 15.5], [1, 0.75, 0.2], [14, 0.75, 0.2]];
    let far = 40, box = [0, 0, 0, 0];
    for (let i = 0; i < 14; i++) {
      cam.position.copy(to).addScaledVector(dir, far); cam.lookAt(to); cam.updateMatrixWorld(); box = [1e9, 1e9, -1e9, -1e9];
      for (const [x, y, z] of rim) { p.set(x, y, z).project(cam); const a = (p.x * 0.5 + 0.5) * w, b = (0.5 - p.y * 0.5) * h; box = [Math.min(box[0], a), Math.min(box[1], b), Math.max(box[2], a), Math.max(box[3], b)]; }
      far *= Math.max((box[2] - box[0]) / free.w, (box[3] - box[1]) / free.h);
    }
    const shift: [number, number] = [(box[0] + box[2]) / 2 - w / 2, (box[1] + box[3]) / 2 - h / 2], eye = to.clone().addScaledVector(dir, far); cam.position.copy(eye); cam.setViewOffset(w, h, shift[0], shift[1], w, h); cam.updateMatrixWorld();
    const px = (x: number, y: number, z: number) => { p.set(x, y, z).project(cam); return [(p.x * 0.5 + 0.5) * w, (0.5 - p.y * 0.5) * h]; }, u = px(8, 0, 7.5)[0] - px(7, 0, 7.5)[0], gap = upright ? (h - (box[3] - box[1])) / 2 : (w - (box[2] - box[0])) / 2, panels = panelsFor(w, h, gap, turned);
    // The trays lie on the table, right under where the page puts the panels' round places.
    const at: Record<number, [number, number]> = {}; let wide = 1;
    const ground = (x: number, y: number) => { const r = p.set((x / w) * 2 - 1, 1 - (y / h) * 2, 0.5).unproject(cam).clone().sub(eye), k = (TABLE - eye.y) / r.y; return [eye.x + r.x * k, eye.z + r.z * k] as [number, number]; };
    for (const n of [0, 1, 2, 3]) { const [x, y] = panels.trays[n]; at[n] = ground(x, y); wide = Math.min(n ? wide : 99, Math.abs(ground(x + panels.tray / 2, y)[0] - at[n][0])); }
    const band: [number, number] = upright ? [0.02, 1 - (box[1] - shift[1]) / h * 0.35] : [-0.2, 1.2];
    return (this.view = { key, eye, to, shift, at, wide, band, lay: { w, h, u, x: (w - 15 * u) / 2, y: (h - 15 * u) / 2, ...panels } });
  }
  private aim(v: View, dt: number, calm: boolean) {
    const c = this.camera, age = this.time - this.began, come = calm ? 1 : easeOut(clamp(age / 1.5)), win = this.party ? easeOut(clamp(this.party / 1.6)) : 0; this.flown += ((this.die.tray < 0 && this.busy ? 1 : 0) - this.flown) * Math.min(1, dt * 4);
    const to = v.to.clone(), out = v.eye.clone().sub(to), far = out.length() * (1 + (1 - come) * 0.28) * (1 - win * (calm ? 0 : 0.2)), a = (1 - come) * 0.5 + (calm ? 0 : win * Math.sin(this.party * 0.5) * 0.3), n = out.normalize();
    const flatness = Math.hypot(n.x, n.z), up = n.y; n.set(Math.sin(a) * flatness, up, Math.cos(a) * flatness); const [sx, sy] = this.shake.at; to.x += sx * 0.7; to.z += sy * 0.7; to.y += win * 0.5;
    c.aspect = v.lay.w / v.lay.h; c.position.copy(to).addScaledVector(n, far); c.lookAt(to); c.setViewOffset(v.lay.w, v.lay.h, v.shift[0], v.shift[1], v.lay.w, v.lay.h); c.updateMatrixWorld();
  }
  private flatOf(v: THREE.Vector3): [number, number] { const l = this.view?.lay; if (!l) return [0, 0]; v.project(this.camera); return [(v.x * 0.5 + 0.5) * l.w, (0.5 - v.y * 0.5) * l.h]; }
  private spotted = new THREE.Vector3();
  protected pixel(x: number, y: number, up: number): [number, number] { return this.flatOf(this.spotted.set(x, up + this.ground(x, y), y)); }
  protected trayAt(corner: number): [number, number] { return this.view?.at[corner] ?? [7.5, 20]; }

  // ── small things that fly ──
  protected jolt(power: number) { this.shake.hit(power * 1.6); }
  protected say(x: number, y: number, text: string, color: string, size: number) { const [a, b] = this.pixel(x, y + 0.6, 1.1), u = this.view?.lay.u ?? 40, k = Math.max(1, 26 / u / size); this.words.add((a / u) * 100, (b / u) * 100, text, color, size * k * 100, 1.15); }
  protected spray(x: number, y: number, o: Spray) {
    for (let i = 0; i < o.n; i++) { const a = Math.random() * 6.283, s = o.speed * (0.45 + Math.random() * 0.75), up = o.kind === 'puff' ? 0.35 : 1.15; this.sparks.add(o.kind === 'puff' && o.n <= 3 ? 'puff' : o.kind, x + Math.cos(a) * 0.12, this.ground(x, y) + (o.kind === 'puff' ? 0.08 : 0.5), y - 0.2 + Math.sin(a) * 0.12, { v: [Math.cos(a) * s, up * s * (0.4 + Math.random() * 0.8), Math.sin(a) * s * 0.8], g: o.kind === 'puff' ? -0.4 : 9, life: o.life * (0.7 + Math.random() * 0.6), size: o.size * (o.kind === 'puff' ? 1.1 : 0.8) * (0.7 + Math.random() * 0.6), grow: o.kind === 'puff' ? 0.55 : 0, spin: (Math.random() - 0.5) * 12, color: o.color[i % o.color.length] }); }
  }
  protected trail(w: Pawn) { this.sparks.add('puff', w.x + 0.5 + (Math.random() - 0.5) * 0.4, w.lift + 0.05, w.y + 0.5 + (Math.random() - 0.5) * 0.3, { v: [0, -0.6, 0], life: 0.55, size: 0.3, grow: 0.2 }); }

  /** How high the ground is here. */
  private ground(x: number, z: number) { for (const [a, b] of MIDS) if (Math.abs(x - a) < 2.9 && Math.abs(z - b) < 2.9) return PAD_TOP; return Math.abs(x - 7.5) < 1.44 && Math.abs(z - 7.5) < 1.44 ? 0.07 : 0; }

  set(g: Game) { super.set(g); this.cast = ''; this.stillFor = 0; if (!this.began) this.began = this.time || 0.001; }
  /** One flock of figures for every player. */
  private invite(g: Game) {
    const key = g.players.map(p => `${p.who}${p.corner}`).join() + g.players[0].at.length; if (key === this.cast) return; this.cast = key;
    this.people.forEach(m => { this.scene.remove(m); m.geometry.dispose(); m.dispose(); });
    this.heads = [];
    this.people = g.players.map(p => { const geo = this.G[p.who].clone(), n = p.at.length, coat = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), c = new THREE.Color(LANDS[p.corner].color); for (let i = 0; i < n; i++) coat.setXYZW(i, c.r, c.g, c.b, 1); geo.setAttribute('aCoat', coat); const head = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); head.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aHead', head); this.heads.push(head); const m = new THREE.InstancedMesh(geo, this.skin, n); m.customDepthMaterial = this.skinDark; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); return m; });
    this.tall = g.players.map(p => p.at.map(() => 0)); this.way = g.players.map(p => p.at.map(() => 0)); this.board.pads(g.players[0].at.length);
    const here = new Set(g.players.map(p => p.corner)); this.trays.forEach((t, n) => { t.rim.visible = t.felt.visible = here.has(n); });
  }

  draw(words: Ctx, lay: TableLayout, dpr: number, now: number, rate: number) { safely(this.gl, () => this.picture(words, lay, dpr, now, rate), () => this.onLost()); }
  private picture(words: Ctx, lay: TableLayout, dpr: number, now: number, rate: number) {
    const raw = this.last ? (now - this.last) / 1000 : 0, dt = Math.min(0.05, raw); this.last = now; this.time += dt; const T = this.time, calm = REDUCED(), v = this.view ?? this.look(lay.w, lay.h, false);
    this.step(dt, rate); this.sparks.step(dt); this.words.step(dt); this.shake.step(dt); this.shared.time.value = calm ? 0 : T;
    const g = this.game, live = this.busy || this.options.length > 0 || this.held || !!this.party || T - this.began < 1.8 || this.sparks.count > 0;
    words.setTransform(dpr, 0, 0, dpr, 0, 0); words.clearRect(0, 0, lay.w, lay.h); const k = lay.u / 100; words.save(); words.scale(k, k); this.words.draw(words, 90); words.restore();
    if (!g || !this.pawns.length) return;
    // Nothing going on: every second picture is enough for the waves, the grass and the waiting dice, and saves the battery.
    this.odd = !this.odd; if (!live && this.odd && this.seen > 3) return;
    if (this.laid !== v.key) { this.laid = v.key; this.lookUp = v.key.endsWith('true') ? 0.62 : 0.34; this.trays.forEach((t, n) => { const [x, z] = v.at[n], r = v.wide * 0.98; t.rim.position.set(x, TABLE, z); t.rim.scale.set(r, Math.min(1.5, r), r); t.felt.position.set(x, TABLE + 0.02, z); t.felt.scale.setScalar(r); }); }
    this.tune(raw); this.sizeUp(lay, dpr); this.invite(g); this.aim(v, dt, calm);
    this.standPeople(g, dt, T, calm); this.moveDie(v, T, calm, raw); this.surprises(T, calm); this.party3(g, T, calm);
    const [mx, mz] = MIDS[g.players[this.turn].corner]; this.glow.position.set(mx, 0.335, mz); ((this.glow.material as THREE.ShaderMaterial).uniforms.uC.value as THREE.Color).set(LANDS[g.players[this.turn].corner].color); this.glow.visible = g.phase !== 'over';
    this.sparks.show(put => this.dizzy(put, T));
    this.stillFor = live || this.waiting ? 0 : this.stillFor + 1; this.gl.shadowMap.needsUpdate = this.stillFor < 3;
    // The lens follows the dice while it flies.
    const [fx, fy] = this.flatOf(this.spotted.copy(this.dieMesh.position)); this.lens.focus.set(fx / lay.w, 1 - fy / lay.h, calm ? 0 : this.flown * clamp01(this.die.fast * 1.6) * 0.6); this.lens.band.set(...v.band);
    this.gl.info.reset(); this.lens.shoot(this.scene, this.camera, calm ? 0 : T);
    // A shader this graphics chip can't run: the drawn board takes over.
    if (this.seen++ === 1 && this.gl.info.programs?.some(p => (p as unknown as { diagnostics?: { runnable: boolean } }).diagnostics?.runnable === false)) this.onLost();
  }
  private sizeUp(lay: TableLayout, dpr: number) {
    const L = LEVELS[this.level], d = Math.min(dpr, L.dpr); if (lay.w === this.w && lay.h === this.h && d === this.dpr) return;
    this.w = lay.w; this.h = lay.h; this.dpr = d; this.gl.setPixelRatio(d); this.gl.setSize(lay.w, lay.h, false); this.lens.size(Math.round(lay.w * d), Math.round(lay.h * d), L.samples); this.stillFor = 0;
  }
  /** About a second and a half of slow pictures: one step down. Still far too slow on the last step: the drawn board. */
  private tune(raw: number) {
    if (!PINNED && this.seen > 2 && this.pace.hopeless(raw)) { this.onLost(); return; }
    if (PINNED || raw > 1.5 || this.seen < 12) return;
    const last = this.level >= LEVELS.length - 1; this.slow = clamp(this.slow + (raw > (last ? 1 / 15 : 1 / 42) ? Math.min(raw, 0.5) : -raw * 1.2), 0, 9); if (this.slow < (last ? 3 : 1.5)) return;
    if (last) { this.slow = 0; this.onLost(); return; }
    this.slow = 0; this.seen = 4; this.level++; const L = LEVELS[this.level]; this.dpr = 0; this.lens.fancy = L.fancy; (this.board.smoke.material as THREE.ShaderMaterial).uniforms.uSteps.value = L.steps;
    if (this.sun.shadow.mapSize.x !== L.sun) { this.sun.shadow.mapSize.setScalar(L.sun); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
  }

  private put = new THREE.Matrix4(); private pos = new THREE.Vector3(); private rot = new THREE.Quaternion(); private size3 = new THREE.Vector3(); private turnTo = new THREE.Euler(0, 0, 0, 'YXZ'); private dye = new THREE.Color();
  private mark(x: number, y: number, z: number, wide: number, kind: number, a: number, color?: string) {
    const n = this.marks.count; if (n >= 48) return; this.marks.count = n + 1; this.marks.setMatrixAt(n, this.put.makeScale(wide, 1, wide).setPosition(x, y, z));
    if (kind) this.dye.set(color ?? '#fff'); this.markLook.setXYZW(n, this.dye.r, this.dye.g, this.dye.b, kind || Math.min(0.49, a * 0.5));
  }
  private standPeople(g: Game, dt: number, T: number, calm: boolean) {
    this.marks.count = 0; let bubbles = 0;
    g.players.forEach((pl, p) => { const flock = this.people[p]; pl.at.forEach((_, k) => {
      const w = this.pawns[p][k], [x, z, size] = this.standing(p, k), X = x + 0.5, Z = z + 0.5, can = p === this.turn && this.options.some(m => m.piece === k), beat = T * 5.5 + k * 0.7, won = this.party && p === g.winner;
      const hop = can && !calm ? Math.abs(Math.sin(beat)) * 0.3 : won && !calm ? Math.abs(Math.sin(T * 7 + k)) * 0.55 : 0, floor = this.ground(X, Z); this.tall[p][k] += (floor - this.tall[p][k]) * Math.min(1, dt * (w.free ? 30 : 12));
      const y = this.tall[p][k] + w.lift + hop, breath = calm ? 0 : Math.sin(T * 2 + p * 1.3 + k * 2.1) * 0.012, squash = Math.sin(w.land * Math.PI) * 0.2 * w.land + (hop && hop < 0.08 ? (0.08 - hop) * 1.4 : 0), s = size * w.size * (w.at < 0 && pl.at.length > 2 ? 0.94 : 1) * 0.94;
      let d = w.dir - this.way[p][k]; d = Math.atan2(Math.sin(d), Math.cos(d)); this.way[p][k] += d * Math.min(1, dt * 16);
      const sway = w.mood === 'dizzy' && w.free && !calm ? Math.sin(T * 7) * 0.13 * clamp(w.moodFor) : 0;
      this.turnTo.set(w.rot ? w.rot : w.lift > 0.05 ? 0.12 : 0, this.way[p][k] + (won && !calm ? Math.sin(T * 3 + k) * 0.5 : 0), sway); this.rot.setFromEuler(this.turnTo); this.pos.set(X, y, Z);
      if (w.rot) { const mid = this.size3.set(0, 0.62 * s, 0).applyQuaternion(this.rot); this.pos.y += 0.62 * s - mid.y; this.pos.x -= mid.x; this.pos.z -= mid.z; }
      this.size3.set(s * (1 + squash * 0.6), s * (1 - squash + breath), s * (1 + squash * 0.6)); flock.setMatrixAt(k, this.put.compose(this.pos, this.rot, this.size3));
      // They look up at whoever plays, and all watch the dice while it flies.
      const e = this.heads[p], watch = this.flown > 0.05 && !w.lift ? this.flown : 0, seeX = this.die.x - X, seeZ = this.die.y - Z, up = this.lookUp, yaw = clamp(Math.atan2(Math.sin(Math.atan2(seeX, seeZ) - this.way[p][k]), Math.cos(Math.atan2(seeX, seeZ) - this.way[p][k])), -1.15, 1.15) * watch + (calm || watch ? 0 : Math.sin(T * 0.6 + p * 2 + k * 1.7) * 0.18), nod = -up * (1 - watch * 0.45) + (can && !calm ? Math.sin(beat * 2) * 0.05 : 0), ease = Math.min(1, dt * 7);
      e.setXY(k, e.getX(k) + (yaw - e.getX(k)) * ease, e.getY(k) + (nod - e.getY(k)) * ease);
      const near = clamp01(1 - (w.lift + hop) * 0.55); this.mark(X + (w.lift + hop) * 0.16, floor + 0.012, Z, (1.25 + w.lift * 0.4) * s, 0, 0.35 + near * 0.6);
      if (can) this.mark(X, floor + 0.02, Z, 1.16, 1, 1);
      if (w.bubble && bubbles < 24) { const r = 0.8 * s * (1 + (calm ? 0 : Math.sin(T * 2.2 + p) * 0.02)); this.bubbles.setMatrixAt(bubbles++, this.put.makeScale(r, r, r).setPosition(X, y + 0.68 * s, Z)); }
    }); flock.instanceMatrix.needsUpdate = this.heads[p].needsUpdate = true; });
    for (const o of this.things) if (o.kind === 'bubble' && bubbles < 24) { const [x, z] = PATH[o.at], r = 0.42 * backOut(clamp(o.born / 0.35)); this.bubbles.setMatrixAt(bubbles++, this.put.makeScale(r, r, r).setPosition(x + 0.5, 0.46 + (calm ? 0 : Math.sin(T * 2.4 + o.at) * 0.06), z + 0.5)); this.mark(x + 0.5, 0.012, z + 0.5, 0.8, 0, 0.45); }
    const me = g.players[this.turn]; for (const m of this.options) { const [x, z] = placeOf(me.corner, m.to, m.piece, me.at.length); this.mark(x + 0.5, this.ground(x + 0.5, z + 0.5) + 0.025, z + 0.5, 1.3, m.bumps.length ? 3 : 2, 1, LANDS[me.corner].color); }
    this.bubbles.count = bubbles; this.bubbles.instanceMatrix.needsUpdate = this.marks.instanceMatrix.needsUpdate = this.markLook.needsUpdate = true;
  }
  /** Turned like ludoArt's dice (x right, y to the eye's feet, z up) → turned in the 3D world. */
  private turnOf(m: M3) { return this.rot.setFromRotationMatrix(this.put.set(m[0], m[2], m[1], 0, m[6], m[8], m[7], 0, m[3], m[5], m[4], 0, 0, 0, 0, 1)); }
  private moveDie(v: View, T: number, calm: boolean, raw: number) {
    const d = this.die, inTray = d.tray >= 0; let [x, z] = inTray ? this.trayAt(d.tray) : [d.x, d.y], up = Math.max(0, d.z - 0.5), m = d.m;
    const side = clamp(36 / v.lay.u, 1.25, 1.9), out = Math.max(Math.abs(x - 7.5), Math.abs(z - 7.5)), table = clamp01((out - 7.2) / 1.6), size = lerp(side, Math.min(side, v.wide * 0.86), table), floor = lerp(out < 1.45 ? 0.1 : 0.02, TABLE + 0.03, table);
    if (inTray && this.held) { m = mul(spin([Math.sin(T * 31), Math.cos(T * 27), Math.sin(T * 19)], calm ? 0 : 0.5), m); x += Math.sin(T * 60) * 0.07; z += Math.cos(T * 53) * 0.07; up = calm ? 0 : 0.18 + 0.1 * Math.sin(T * 47); } else if (inTray && this.waiting && !calm) { up = Math.abs(Math.sin(T * 3.4)) * 0.3; m = mul(spin([0, 0, 1], Math.sin(T * 3.4) * 0.16), m); }
    const q = this.dieMesh; this.was.p.copy(q.position); this.was.q.copy(q.quaternion); q.position.set(x, floor + (up + 0.5) * size, z); q.quaternion.copy(this.turnOf(m)); q.scale.setScalar(size); (this.diceSkin.userData.coat as THREE.Color).set(d.wished ? '#ffd766' : '#fffdf6');
    this.mark(x + up * 0.2, floor + 0.012, z, size * (1.75 + up * 0.4), 0, clamp01(1 - up * 0.45) * 0.95);
    const fast = !calm && d.fast > 0.25 && raw < 0.1; this.ghosts.forEach((o, i) => { o.visible = fast; if (fast) { const k = (i + 1) * 0.3; o.position.lerpVectors(q.position, this.was.p, k); o.quaternion.copy(q.quaternion).slerp(this.was.q, k); o.scale.setScalar(size * 0.995); } });
  }
  private surprises(T: number, calm: boolean) {
    const n: Record<string, number> = { gift: 0, cloud: 0, again: 0 };
    for (const o of this.things) { const flock = this.gifts[o.kind]; if (!flock || n[o.kind] >= 8) continue; const [x, z] = PATH[o.at], s = 0.92 * backOut(clamp(o.born / 0.35)), float = calm ? 0 : o.kind === 'gift' ? 0 : 0.05 + Math.sin(T * 2.4 + o.at) * 0.05; this.turnTo.set(0, calm ? 0.3 : Math.sin(T * 1.2 + o.at) * 0.45, 0); flock.setMatrixAt(n[o.kind]++, this.put.compose(this.pos.set(x + 0.5, float, z + 0.5), this.rot.setFromEuler(this.turnTo), this.size3.setScalar(Math.max(0.001, s)))); this.mark(x + 0.5, 0.012, z + 0.5, 0.95, 0, 0.6); }
    for (const [k, f] of Object.entries(this.gifts)) { f.count = n[k]; f.instanceMatrix.needsUpdate = true; }
  }
  private dizzy(put: Parameters<NonNullable<Parameters<Sparks['show']>[0]>>[0], T: number) {
    const gold = this.dye.set(GOLD);
    this.pawns.forEach((l, p) => l.forEach((w, k) => { if (w.mood !== 'dizzy' || !w.free) return; const [x, z, s] = this.standing(p, k); for (let i = 0; i < 3; i++) { const a = T * 5 + i * 2.09; put('star', x + 0.5 + Math.cos(a) * 0.36, 1.42 * s + PAD_TOP, z + 0.5 + Math.sin(a) * 0.36, 0.11, gold, clamp(w.moodFor), a); } }));
    if (!REDUCED()) for (let i = 0; i < 26; i++) { const a = i * 2.399, f = (T * (0.09 + (i % 5) * 0.012) + i * 0.137) % 1; put('flake', 3 + Math.sin(a) * 2.4 + Math.sin(T * 0.7 + i) * 0.16, 2.1 * (1 - f) + 0.12, 3 + Math.cos(a * 1.7) * 2.3, 0.022 + (i % 3) * 0.008, WHITE, Math.min(1, f * 5, (1 - f) * 5) * 0.9); }
  }
  private party3(g: Game, T: number, calm: boolean) {
    this.crown.visible = !!this.party; if (!this.party) return;
    const k = backOut(clamp(this.party / 0.6)) * 1.5; this.crown.position.set(7.5, 1.7 + (calm ? 0 : Math.sin(T * 2.4) * 0.12), 7.5); this.crown.rotation.set(0.12, calm ? 0 : T * 1.1, 0); this.crown.scale.setScalar(Math.max(0.001, k));
    const beat = Math.floor(this.party * 7); if (beat === this.fired || this.party > 3.4) return; this.fired = beat; const L = LANDS[g.players[Math.max(0, g.winner)].corner];
    for (let i = 0; i < 9; i++) this.sparks.add('paper', 7.5 + (Math.random() - 0.5) * 12, 4.2 + Math.random() * 1.5, 7.5 + (Math.random() - 0.5) * 11, { v: [(Math.random() - 0.5) * 2, -1, (Math.random() - 0.5) * 2], g: 2.4, life: 2.6, size: 0.13, spin: 6 + Math.random() * 6, color: [L.color, GOLD, '#fff', '#ff8fb8', '#8fd3ff'][i % 5] });
    if (beat % 4 === 0) this.spray(3 + Math.random() * 9, 3 + Math.random() * 8, { n: 16, color: [L.color, GOLD, '#fff'], kind: 'star', speed: 6, life: 1, size: 0.24 });
  }
  /** For the tests and the little meter. */
  info() { return { level: this.level, dpr: this.dpr, calls: this.gl.info.render.calls, triangles: this.gl.info.render.triangles, textures: this.gl.info.memory.textures }; }
  dispose() {
    this.scene.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach(q => q.dispose()); if ((m as THREE.InstancedMesh).isInstancedMesh) (m as THREE.InstancedMesh).dispose(); });
    for (const p of Object.values(this.P)) { p.map.dispose(); p.normal.dispose(); } this.env?.dispose(); this.scene.environment?.dispose(); this.shared.ground.value?.dispose(); this.lightPic.dispose(); this.sun.shadow.map?.dispose(); this.sparks.dispose(); this.lens.dispose(); this.gone = true; this.gl.dispose(); this.gl.forceContextLoss();
  }
}
const WHITE = new THREE.Color('#fff');
