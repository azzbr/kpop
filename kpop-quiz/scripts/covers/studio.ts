// The photo studio for the covers of the games: dark, with coloured light from behind and a wet floor,
// like the pictures of games for older kids. Because a cover is taken once, it can have what a game can't:
// soft lamps, a real lens and a blurred reflection, worked out by taking the same picture many times with
// the lamps moved a little, and adding them up.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { dressed, newShared, readModel } from '../../src/components/games/ludo/three/models';
import { paint, room } from '../../src/components/games/ludo/three/surfaces';
import { FIGURE_MODELS, figure } from '../../src/looks/islands/three/hero';
import type { Mood } from '../../src/looks/islands/three/hero';
// @ts-expect-error these two bring no types with them
import { geoEquirectangular, geoGraticule10, geoInterpolate, geoPath } from 'd3-geo';
// @ts-expect-error no types here either
import { feature } from 'topojson-client';
import { ballSkin } from '../../src/components/games/billiards/poolShow';
import letters from './letters.json';
import world from '../../src/components/games/flightCompass/data/world110.json';

type V3 = [number, number, number];
export type Thing = THREE.Object3D;
const font = new Font(letters as never);
let shared: ReturnType<typeof newShared>, soil: THREE.Texture, gl: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, mirror: THREE.WebGLRenderTarget, sum: THREE.WebGLRenderTarget, env: THREE.Texture;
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
/** One of the sculpted models, by name; `coat` colours what can have a colour. */
export const model = (name: string, coat = '#ffffff') => { const g = models[name]; if (!g) throw new Error(`no model ${name}`); const m = dressed({ shared, bump: 0.6, sheen: 0, clearcoat: name === 'die' ? 0.5 : 0, bumps: ['cottage', 'pine', 'tree', 'palm', 'rock'].includes(name) ? soil : undefined, coat: new THREE.Color(coat) }); const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; };
/** One of our heroes, about 1.8 tall, feet on 0. */
export const hero = (who: string, coat: string, world: 'city' | 'sky' = 'city', o: { mood?: Mood; look?: [number, number]; arms?: [number, number, number, number] } = {}) => figure(shared, world, [models[world], models[world], models[`${world}-${who}`]], coat, o);
export const at = <T extends Thing>(o: T, x: number, y: number, z: number, s = 1, ry = 0, rx = 0, rz = 0): T => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(rx, ry, rz, 'YXZ'); return o; };
export const all = (...l: Thing[]) => { const g = new THREE.Group(); g.add(...l); return g; };
/** A stone that is cut: `n` sides, a table on top, a point below, every facet a little lighter or darker. */
export const gem = (color: string, n = 6, s = 0.5, glow = 0.3) => {
  const rings: [number, number, number][] = [[0, -0.62, 0], [0.62, 0, 0.5], [0.66, 0.09, 0], [0.42, 0.32, 0.5], [0.0, 0.32, 0]], P: number[] = [], C: number[] = [], v = (r: number, i: number): V3 => { const [q, y, o] = rings[r], a = ((i + o) / n) * Math.PI * 2; return [Math.cos(a) * q * s, y * s, Math.sin(a) * q * s]; }; let k = 0;
  const tri = (...t: V3[]) => { const w = 0.55 + 0.75 * Math.abs(Math.sin(++k * 2.7)); for (const p of t) { P.push(...p); C.push(w, w, w); } };
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const up = rings[r][2] < rings[r + 1][2]; if (up) { tri(v(r, i), v(r + 1, i), v(r, i + 1)); tri(v(r, i + 1), v(r + 1, i), v(r + 1, i + 1)); } else { tri(v(r, i), v(r + 1, i + 1), v(r, i + 1)); tri(v(r, i), v(r + 1, i), v(r + 1, i + 1)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const m = skin(color, { rough: 0.04, coat: 1, glow }); m.vertexColors = true; m.side = THREE.DoubleSide; m.flatShading = true; m.envMapIntensity = 1.8; m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.r * vColor.r;'); }; m.customProgramCacheKey = () => 'gem'; return mesh(g, m);
};
const TURN = -2.42; // which side of the Earth looks at us
const onEarth = (r: number, lon: number, lat: number): V3 => { const a = (lon * Math.PI) / 180 + TURN + Math.PI / 2, b = (lat * Math.PI) / 180; return [r * Math.cos(b) * Math.sin(a), r * Math.sin(b), r * Math.cos(b) * Math.cos(a)]; };
/** The way a plane flies from one place to another, a little above the ground. */
export const over = (r: number, from: [number, number], to: [number, number]): V3[] => { const way: (t: number) => [number, number] = geoInterpolate(from, to); return Array.from({ length: 40 }, (_, i) => { const t = i / 39, [lon, lat] = way(t); return onEarth(r * (1.004 + Math.sin(t * Math.PI) * 0.12), lon, lat); }); };
/** The Earth with its real coasts, land that glows a little, lines of the grid. */
export const earth = (r: number) => {
  const topo = world.land110 as never as { objects: { land: never } }, land = feature(topo as never, topo.objects.land) as never;
  const draw = (sea: string, ground: string, coast: string, grid: string) => { const k = document.createElement('canvas'); k.width = 2048; k.height = 1024; const x = k.getContext('2d')!, path = geoPath(geoEquirectangular().translate([1024, 512]).scale(2048 / Math.PI / 2), x); x.fillStyle = sea; x.fillRect(0, 0, 2048, 1024); x.beginPath(); path(geoGraticule10() as never); x.strokeStyle = grid; x.lineWidth = 1.5; x.stroke(); x.beginPath(); path(land); x.fillStyle = ground; x.fill(); x.strokeStyle = coast; x.lineWidth = 3; x.stroke(); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const m = new THREE.MeshPhysicalMaterial({ map: draw('#0c4a86', '#3fae6a', '#c8ffe0', '#1a5f9f'), emissiveMap: draw('#021428', '#0c4a2c', '#7dffc4', '#0a3560'), emissive: '#ffffff', emissiveIntensity: 1, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.2 }), g = new THREE.SphereGeometry(r, 96, 64), q = mesh(g, m);
  // Three.js begins its map at -x; turned so that `onEarth` and the picture agree.
  q.rotation.y = TURN; const all = new THREE.Group(); all.add(q); return all;
};
/** A ball from the billiards table, its number to the front. */
export const poolBall = (n: number) => { const t = new THREE.CanvasTexture(ballSkin(n, 1024)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 })); };
/** Something that shines by itself. */
export const neon = (color: THREE.ColorRepresentation, k = 2) => skin(color, { glow: k, rough: 0.4 });
export const steel = (color: THREE.ColorRepresentation = '#aab4c8', rough = 0.24) => skin(color, { metal: 0.92, rough, coat: 0.3 });
/** Small lights in the air, most of them out of focus. */
export const dust = (n: number, color: THREE.ColorRepresentation, w = 4, h = 2.6, k = 2.4) => { const g = new THREE.Group(), m = neon(color, k), r = (i: number, q: number) => { const v = Math.sin(i * 127.1 + q * 311.7) * 43758.5453; return v - Math.floor(v); }; for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.008 + r(i, 4) ** 3 * 0.02, 10, 8), m); b.position.set((r(i, 1) - 0.5) * w, 0.05 + r(i, 2) * h, (r(i, 3) - 0.6) * 5); g.add(b); } return g; };

export interface Scene {
  /** The dark of the room and the light behind the things. */ back: [string, string]; things: Thing[];
  /** Where the camera looks, how far up it is, round, and how wide the picture is in the world. */ look?: V3; up?: number; round?: number; wide?: number; roll?: number;
  /** The two lamps behind, left and right, and how bright the white one in front is. */ rims?: [string, string]; key?: number; sun?: string;
  /** How much the floor mirrors (0 = no floor) and its colour. */ wet?: number; floor?: string;
  /** Where the light behind stands on the picture, and beams that come from it. */ at?: [number, number]; beams?: number; glow?: number;
}

export async function open() {
  gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping;
  shared = newShared(); shared.bumps.value = paint(gl, 'bumps', 512).normal; soil = paint(gl, 'soil', 512).normal; env = room(gl);
  target = new THREE.WebGLRenderTarget(1200, 900, { type: THREE.HalfFloatType }); mirror = new THREE.WebGLRenderTarget(1200, 900, { type: THREE.HalfFloatType }); sum = new THREE.WebGLRenderTarget(1200, 900, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const get = async (folder: string, names: string[]) => { for (const n of names) { const r = await fetch(`${folder}/${n}.bin`); models[n] = readModel(await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } };
  await get('/models/ludo', ['die', 'crown', 'gift']); await get('/models/islands', FIGURE_MODELS);
  await get('/scripts/covers/models', ['cottage', 'pine', 'palm', 'rock', 'tree', 'flower', 'daisy', 'violet']);
}
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(), paper = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); flat.add(quad); quad.frustumCulled = false;
export const HERO_COATS = { pink: '#ff2f86', red: '#ff3b35', gold: '#ffb020', green: '#1fd17a', blue: '#2f86ff', violet: '#8c4dff' };
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BACK = `varying vec2 vUv; uniform vec3 uDark, uGlow; uniform vec4 uAt; uniform float uSeed; float h1(float n) { return fract(sin(n * 91.7) * 43758.5453); }
void main() { vec2 p = (vUv - uAt.xy) * vec2(1.3333, 1.0); float d = length(p), a = atan(p.x, -p.y), r = 0.0; for (int i = 0; i < 7; i++) { float f = float(i), c = (h1(f + uSeed) - 0.5) * 5.6, w = 0.05 + 0.13 * h1(f + uSeed + 9.0); r += smoothstep(w, 0.0, abs(a - c)) * (0.4 + 0.6 * h1(f + 3.0)); }
  vec3 c = mix(uDark, uGlow, exp(-d * d * 5.5) * uAt.z); c += uGlow * exp(-d * d * 26.0) * uAt.z * 0.7; c += uGlow * r * uAt.w * exp(-d * 2.1) * smoothstep(0.02, 0.2, d); gl_FragColor = vec4(c, 1.0); }`;
/** Takes the picture: `n` shots, each with the lamps and the camera moved a little. */
export function shoot(s: Scene, n = 40, W = 480, H = 360): string {
  const scene = new THREE.Scene(), wide = s.wide ?? 4, to = new THREE.Vector3(...(s.look ?? [0, 0.7, 0])), up = s.up ?? 0.3, round = s.round ?? 0, fov = 24, far = wide / 2 / Math.tan((fov * Math.PI) / 360) / (4 / 3), dir = new THREE.Vector3(Math.sin(round) * Math.cos(up), Math.sin(up), Math.cos(round) * Math.cos(up)), wet = s.wet ?? 0.55, rims = s.rims ?? ['#ff3d9a', '#33d6ff'];
  scene.environment = env; scene.environmentIntensity = 0.3;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }', fragmentShader: BACK, depthWrite: false, uniforms: { uDark: { value: new THREE.Color(s.back[0]) }, uGlow: { value: new THREE.Color(s.back[1]) }, uAt: { value: new THREE.Vector4(s.at?.[0] ?? 0.5, s.at?.[1] ?? 0.56, s.glow ?? 1, s.beams ?? 0.25) }, uSeed: { value: wide * 7 + up * 13 } } })); back.frustumCulled = false; back.renderOrder = -10; scene.add(back);
  // The floor: dark, a little wet, and gone in the dark further back.
  const slip = { uMirror: { value: mirror.texture }, uWet: { value: wet }, uSlip: { value: new THREE.Vector2() }, uFade: { value: new THREE.Vector3(to.x, to.z, wide * 1.15) } }, ground = new THREE.MeshStandardMaterial({ color: s.floor ?? s.back[0], roughness: 0.55, metalness: 0.1, envMapIntensity: 0.4, transparent: true });
  ground.onBeforeCompile = q => { Object.assign(q.uniforms, slip); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform sampler2D uMirror; uniform float uWet; uniform vec2 uSlip; uniform vec3 uFade;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    vec2 at = gl_FragCoord.xy / vec2(1200.0, 900.0); at.y = 1.0 - at.y; float f = pow(1.0 - clamp(dot(normalize(vViewPosition), normalize(vNormal)), 0.0, 1.0), 2.0), rough = 0.6 + 0.4 * sin(vAt.x * 3.1 + sin(vAt.z * 2.3) * 2.0); totalEmissiveRadiance += min(texture2D(uMirror, at + uSlip * rough).rgb, vec3(4.0)) * uWet * (0.35 + 0.65 * f);`).replace('#include <opaque_fragment>', 'diffuseColor.a = smoothstep(1.0, 0.35, length(vAt.xz - uFade.xy) / uFade.z);\n#include <opaque_fragment>'); };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), ground); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.visible = wet > 0; scene.add(floor);
  s.things.forEach(t => scene.add(t));
  const lamp = (c: string, k: number, size = 1024) => { const l = new THREE.DirectionalLight(c, k), r = wide * 0.95; l.castShadow = true; l.shadow.mapSize.setScalar(size); l.shadow.radius = 2; l.shadow.bias = -0.0008; l.shadow.normalBias = 0.025; Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 40 }); l.target.position.copy(to); scene.add(l, l.target); return l; };
  const sun = lamp(s.sun ?? '#fff1e2', 1.9 * (s.key ?? 1)), sky = lamp('#aab4ff', 0.8), left = lamp(rims[0], 5.2), right = lamp(rims[1], 5.2), eye = () => new THREE.PerspectiveCamera(fov, 4 / 3, 0.5, 80), cam = eye(), low = eye();
  const add = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv; uniform sampler2D u; uniform float k; void main() { gl_FragColor = vec4(min(texture2D(u, vUv).rgb, vec3(12.0)) * k, 1.0); }', uniforms: { u: { value: target.texture }, k: { value: 1 / n } }, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  gl.setRenderTarget(sum); gl.setClearColor(0, 1); gl.clear(); gl.autoClear = false;
  const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, side = new THREE.Vector3(Math.cos(round), 0, -Math.sin(round)), away = new THREE.Vector3(-Math.sin(round), 0, -Math.cos(round));
  for (let i = 0; i < n; i++) {
    const a = halton(i + 1, 2), b = halton(i + 1, 3), c = halton(i + 1, 5), e = halton(i + 1, 7), from = (x: number, y: number, z: number, o = 1.6) => to.clone().addScaledVector(side, x * o).addScaledVector(away, z * o).add(new THREE.Vector3(0, y * o, 0));
    sun.position.copy(from(-3.6 + (a - 0.5) * 2.6, 7, -6.5 + (b - 0.5) * 2.6)); { const r = Math.sqrt(a) * 0.96, t = b * 6.2832; sky.position.copy(to).addScaledVector(new THREE.Vector3(r * Math.cos(t), Math.sqrt(1 - r * r) + 0.12, r * Math.sin(t)), 16); }
    left.position.copy(from(-8 + (c - 0.5) * 2, 3.4 + (a - 0.5) * 2, 5.2)); right.position.copy(from(8 + (e - 0.5) * 2, 2.8 + (b - 0.5) * 2, 4.6));
    // The lens: what is far from the middle goes soft.
    const lens = wide * 0.032, t = e * 6.2832, q = Math.sqrt(c) * lens; cam.position.copy(to).addScaledVector(dir, far).addScaledVector(side, Math.cos(t) * q).add(new THREE.Vector3(0, Math.sin(t) * q, 0)); cam.lookAt(to); cam.rotateZ(s.roll ?? 0); cam.setViewOffset(1200, 900, a - 0.5, b - 0.5, 1200, 900); cam.updateProjectionMatrix();
    if (wet) { low.position.set(cam.position.x, -cam.position.y, cam.position.z); low.lookAt(to.x, -to.y, to.z); low.rotateZ(-(s.roll ?? 0)); low.setViewOffset(1200, 900, a - 0.5, 0.5 - b, 1200, 900); low.updateProjectionMatrix(); floor.visible = false; gl.setRenderTarget(mirror); gl.clear(); gl.render(scene, low); floor.visible = true; const r = Math.sqrt(b) * 0.012, w = c * 6.2832; slip.uSlip.value.set(Math.cos(w) * r, Math.sin(w) * r * 2.4); }
    gl.setRenderTarget(target); gl.clear(); gl.render(scene, cam); quad.material = add; gl.setRenderTarget(sum); gl.render(flat, paper);
  }
  gl.autoClear = true;
  const last = new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, uniforms: { u: { value: sum.texture } }, fragmentShader: `varying vec2 vUv; uniform sampler2D u;
    vec3 film(vec3 c) { c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6); c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0); }
    vec3 around(float size) { vec3 g = vec3(0.0); for (int i = 0; i < 64; i++) { float a = float(i) * 2.399963, r = sqrt((float(i) + 0.5) / 64.0) * size; vec3 p = texture2D(u, vUv + vec2(cos(a), sin(a) * 1.333) * r).rgb; g += p * smoothstep(0.9, 2.4, max(p.r, max(p.g, p.b))) * (1.0 - r / size * 0.7); } return g / 64.0; }
    void main() { vec3 c = texture2D(u, vUv).rgb; c += around(0.02) * 0.5 + around(0.06) * 0.62 + around(0.16) * 0.5;
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.7; c = film(c * 1.08); c = clamp(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.16), 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); gl_FragColor = vec4(c, 1.0); }` });
  quad.material = last; gl.setPixelRatio(1); gl.setSize(1200, 900, false); gl.setRenderTarget(null); gl.render(flat, paper); add.dispose(); last.dispose(); for (const l of [sun, sky, left, right]) l.shadow.map?.dispose();
  const k = document.createElement('canvas'); k.width = W; k.height = H; const x = k.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(gl.domElement, 0, 0, W, H); return k.toDataURL('image/webp', 0.86);
}
