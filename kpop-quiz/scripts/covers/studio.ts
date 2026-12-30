// The photo studio for the covers of the games. Because a cover is taken once, it can have what a game
// can't: the light of a whole sky and a soft sun, worked out by taking the same picture many times with
// the lamps moved a little, and adding them up.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { dressed, newShared, readModel } from '../../src/components/games/ludo/three/models';
import { paint, room } from '../../src/components/games/ludo/three/surfaces';
import letters from './letters.json';

type V3 = [number, number, number];
export type Thing = THREE.Object3D;
const font = new Font(letters as never);
let shared: ReturnType<typeof newShared>, soil: THREE.Texture, gl: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, sum: THREE.WebGLRenderTarget, env: THREE.Texture;
const models: Record<string, THREE.BufferGeometry> = {};

// ── building blocks ──
export const skin = (color: THREE.ColorRepresentation, o: { rough?: number; metal?: number; glow?: number; coat?: number; see?: number } = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.32, metalness: o.metal ?? 0, clearcoat: o.coat ?? 0.65, clearcoatRoughness: 0.14, emissive: o.glow ? color : '#000', emissiveIntensity: o.glow ?? 0, transparent: o.see !== undefined, opacity: o.see ?? 1 });
const mesh = (g: THREE.BufferGeometry, m: THREE.ColorRepresentation | THREE.Material) => { const q = new THREE.Mesh(g, m instanceof THREE.Material ? m : skin(m)); q.castShadow = q.receiveShadow = true; return q; };
type Skin = THREE.ColorRepresentation | THREE.Material;
export const box = (w: number, h: number, d: number, m: Skin, r = 0.08) => mesh(new RoundedBoxGeometry(w, h, d, 6, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m);
export const ball = (r: number, m: Skin) => mesh(new THREE.SphereGeometry(r, 48, 32), m);
export const post = (r: number, h: number, m: Skin, top = r, soft = 0.05) => { const s = Math.min(soft, r * 0.5, h * 0.45), p: THREE.Vector2[] = [new THREE.Vector2(0, 0)]; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push(new THREE.Vector2(r - s + Math.sin(a) * s, s - Math.cos(a) * s)); } for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push(new THREE.Vector2(top - s + Math.cos(a) * s, h - s + Math.sin(a) * s)); } p.push(new THREE.Vector2(0, h)); return mesh(new THREE.LatheGeometry(p, 56), m); };
export const turned = (pts: [number, number][], m: Skin) => mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(70), 56), m);
export const tube = (pts: V3[], r: number, m: Skin, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), 160, r, 20, closed), m);
export const ringOf = (R: number, r: number, m: Skin, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(R, r, 24, 80, arc), m);
/** A flat shape with soft edges, standing up. `path` draws it. */
export const plate = (path: (s: THREE.Shape) => void, deep: number, m: Skin, soft = 0.05) => { const s = new THREE.Shape(); path(s); const g = new THREE.ExtrudeGeometry(s, { depth: deep, bevelSize: soft, bevelThickness: soft, bevelSegments: 6, curveSegments: 24 }); g.translate(0, 0, -deep / 2); return mesh(g, m); };
export const say = (text: string, size: number, m: Skin, deep = 0.12) => { const g = new TextGeometry(text, { font, size, depth: deep, curveSegments: 10, bevelEnabled: true, bevelSize: size * 0.025, bevelThickness: size * 0.04, bevelSegments: 4 }); g.computeBoundingBox(); const b = g.boundingBox!; g.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -deep / 2); return mesh(g, m); };
export const star = (R: number, m: Skin, deep = 0.12, n = 5, inner = 0.52) => plate(s => { for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? R * inner : R; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); }, deep, m, R * 0.12);
export const heart = (R: number, m: Skin, deep = 0.14) => plate(s => { s.moveTo(0, -R * 0.82); s.bezierCurveTo(-R * 1.5, 0, -R * 0.95, R * 1.02, 0, R * 0.42); s.bezierCurveTo(R * 0.95, R * 1.02, R * 1.5, 0, 0, -R * 0.82); }, deep, m, R * 0.14);
/** Something from the islands, by name; `coat` for heroes, the die and pads. */
export const model = (name: string, coat = '#ffffff') => { const g = models[name]; if (!g) throw new Error(`no model ${name}`); const land = !['cat', 'fox', 'frog', 'panda', 'monkey', 'unicorn', 'die'].includes(name), m = dressed({ shared, bump: land ? 0.6 : 0.55, sheen: land ? 0 : 0.4, clearcoat: name === 'die' ? 0.5 : 0, bumps: ['cottage', 'pine', 'tree', 'palm', 'rock'].includes(name) ? soil : undefined, coat: new THREE.Color(coat), key: `cover${land}${name === 'die'}` }); const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; };
export const at = <T extends Thing>(o: T, x: number, y: number, z: number, s = 1, ry = 0, rx = 0, rz = 0): T => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(rx, ry, rz, 'YXZ'); return o; };
export const all = (...l: Thing[]) => { const g = new THREE.Group(); g.add(...l); return g; };
/** Two eyes and a smile on the front (+z) of something round, r = how far out. */
export const face = (r: number, k = 1, o: { mouth?: 'smile' | 'open' | 'none'; cheeks?: boolean } = {}) => { const g = new THREE.Group(), ink = skin('#231a3a', { rough: 0.12 }); for (const x of [-1, 1]) { const e = ball(0.085 * k, ink); e.scale.set(1, 1.25, 0.6); g.add(at(e, x * 0.2 * k, 0.08 * k, r)); e.scale.set(1, 1.25, 0.6); const w = ball(0.028 * k, skin('#fff', { glow: 0.6 })); g.add(at(w, x * 0.2 * k - 0.025 * k, 0.125 * k, r + 0.05 * k)); if (o.cheeks !== false) { const c = ball(0.07 * k, skin('#ff8fb0', { rough: 0.7 })); g.add(at(c, x * 0.36 * k, -0.05 * k, r - 0.045 * k)); c.scale.set(1, 0.7, 0.3); } }
  if (o.mouth !== 'none') { const m = ringOf(0.075 * k, 0.02 * k, ink, Math.PI); g.add(at(m, 0, 0.02 * k, r + 0.01 * k, 1, 0, 0, Math.PI)); } return g; };

export interface Scene { /** The wall and the floor. */ back: [string, string]; things: Thing[]; /** Where the camera looks, how far up it is, round, and how wide the picture is in the world. */ look?: V3; up?: number; round?: number; wide?: number; sun?: string }

export async function open() {
  gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping;
  shared = newShared(); shared.bumps.value = paint(gl, 'bumps', 512).normal; soil = paint(gl, 'soil', 512).normal; env = room(gl);
  target = new THREE.WebGLRenderTarget(1200, 900, { type: THREE.HalfFloatType }); sum = new THREE.WebGLRenderTarget(1200, 900, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const get = async (folder: string, names: string[]) => { for (const n of names) { const r = await fetch(`${folder}/${n}.bin`); models[n] = readModel(await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } };
  await get('/models/ludo', ['cat', 'fox', 'frog', 'panda', 'monkey', 'unicorn', 'die', 'crown', 'gift']); await get('/models/islands', ['whale', 'boat', 'puff', 'school', 'raft']);
  await get('/scripts/covers/models', ['joystick', 'question', 'books', 'drum', 'xylophone', 'brush', 'pot', 'pencil', 'tent', 'balloons', 'cottage', 'jigsaw', 'stage', 'pine', 'palm', 'mushroom', 'rock', 'tree', 'flower', 'daisy', 'violet']);
}
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(), paper = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); flat.add(quad); quad.frustumCulled = false;
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** Takes the picture: `n` shots, each with the lamps and the camera moved a little. */
export function shoot(s: Scene, n = 40, W = 480, H = 360): string {
  const scene = new THREE.Scene(), wide = s.wide ?? 4, to = new THREE.Vector3(...(s.look ?? [0, 0.7, 0])), up = s.up ?? 0.42, round = s.round ?? 0, fov = 20, far = wide / 2 / Math.tan((fov * Math.PI) / 360) / (4 / 3), cam = new THREE.PerspectiveCamera(fov, 4 / 3, 1, 80), dir = new THREE.Vector3(Math.sin(round) * Math.cos(up), Math.sin(up), Math.cos(round) * Math.cos(up));
  scene.environment = env; scene.environmentIntensity = 0.55;
  // Floor and wall in one sheet of paper, so there is no corner.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: s.back[1], roughness: 0.95, envMapIntensity: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); scene.fog = new THREE.Fog(new THREE.Color(s.back[0]), far * 1.12, far * 1.75); scene.background = new THREE.Color(s.back[0]);
  s.things.forEach(t => scene.add(t));
  const sun = new THREE.DirectionalLight(s.sun ?? '#fff0d8', 2.3), sky = new THREE.DirectionalLight('#e6f0ff', 2.5);
  for (const l of [sun, sky]) { l.castShadow = true; l.shadow.mapSize.setScalar(1024); l.shadow.radius = 2; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.025; const r = wide * 0.95; Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 40 }); l.target.position.copy(to); scene.add(l, l.target); }
  const add = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv; uniform sampler2D u; uniform float k; void main() { gl_FragColor = vec4(min(texture2D(u, vUv).rgb, vec3(9.0)) * k, 1.0); }', uniforms: { u: { value: target.texture }, k: { value: 1 / n } }, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  gl.setRenderTarget(sum); gl.setClearColor(0, 1); gl.clear(); gl.autoClear = false;
  const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  for (let i = 0; i < n; i++) {
    const a = halton(i + 1, 2), b = halton(i + 1, 3), c = halton(i + 1, 5), e = halton(i + 1, 7);
    sun.position.copy(to).add(new THREE.Vector3(-5 + (a - 0.5) * 2.4, 8.5, 5.5 + (b - 0.5) * 2.4).multiplyScalar(1.6));
    { const r = Math.sqrt(a) * 0.96, t = b * 6.2832; sky.position.copy(to).addScaledVector(new THREE.Vector3(r * Math.cos(t), Math.sqrt(1 - r * r) + 0.12, r * Math.sin(t)), 16); }
    // The lens: what is far from the middle goes a little soft.
    const lens = 0.16, t = e * 6.2832, q = Math.sqrt(c) * lens; cam.position.copy(to).addScaledVector(dir, far); const right = new THREE.Vector3(Math.cos(round), 0, -Math.sin(round)); cam.position.addScaledVector(right, Math.cos(t) * q).add(new THREE.Vector3(0, Math.sin(t) * q, 0)); cam.lookAt(to); cam.setViewOffset(1200, 900, a - 0.5, b - 0.5, 1200, 900); cam.updateProjectionMatrix();
    gl.setRenderTarget(target); gl.clear(); gl.render(scene, cam); quad.material = add; gl.setRenderTarget(sum); gl.render(flat, paper);
  }
  gl.autoClear = true;
  const last = new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, uniforms: { u: { value: sum.texture } }, fragmentShader: `varying vec2 vUv; uniform sampler2D u;
    vec3 film(vec3 c) { c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6); c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0); }
    void main() { vec3 c = texture2D(u, vUv).rgb, g = vec3(0.0); for (int i = 0; i < 40; i++) { float a = float(i) * 2.399963, r = sqrt(float(i) + 0.5) * 0.0085; vec3 p = texture2D(u, vUv + vec2(cos(a), sin(a) * 1.333) * r).rgb; g += p * smoothstep(1.4, 3.2, max(p.r, max(p.g, p.b))); } c += g / 40.0 * 0.5;
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.32; c = film(c * 1.12); c = clamp(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.2), 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); gl_FragColor = vec4(c, 1.0); }` });
  quad.material = last; gl.setPixelRatio(1); gl.setSize(1200, 900, false); gl.setRenderTarget(null); gl.render(flat, paper);
  const k = document.createElement('canvas'); k.width = W; k.height = H; const x = k.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(gl.domElement, 0, 0, W, H); return k.toDataURL('image/webp', 0.84);
}
