// The toolbox of the two worlds. Nothing is loaded for them: every tower, rock and light is made here
// from numbers. Colour, relief and lit windows are worked out in the material itself.
import * as THREE from 'three';

export type V3 = [number, number, number];
export const rnd = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ── noise ──
/** A block of noise that fits onto itself on every side: r soft, g ridges, b fine, a another soft one. The chip looks it up instead of working it out, which is about ten times as fast. */
let block: THREE.Data3DTexture | null = null;
export function noiseBlock(): THREE.Data3DTexture {
  if (block) return block;
  const N = 48, out = new Uint8Array(N ** 3 * 4), r = rnd(7), soft = (t: number) => t * t * (3 - 2 * t);
  const lattice = (P: number) => { const g = new Float32Array(P ** 3).map(() => r()), S = N / P, F = Array.from({ length: N }, (_, i) => { const a = Math.floor(i / S); return [a, (a + 1) % P, soft(i / S - a)] as const; }); return (x: number, y: number, z: number) => { const [a, A, u] = F[x], [b, B, v] = F[y], [c, C, w] = F[z], q = (i: number, j: number, k: number) => g[i + P * (j + P * k)], m = (p: number, o: number, t: number) => p + (o - p) * t; return m(m(m(q(a, b, c), q(A, b, c), u), m(q(a, B, c), q(A, B, c), u), v), m(m(q(a, b, C), q(A, b, C), u), m(q(a, B, C), q(A, B, C), u), v), w); }; };
  const a = [6, 12, 24].map(lattice), b = [6, 12, 24].map(lattice), rid = (v: number) => (1 - Math.abs(v * 2 - 1)) ** 2;
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    const p = a.map(f => f(x, y, z)), q = b.map(f => f(x, y, z));
    out[i] = 255 * (0.06 + p[0] * 0.5 + p[1] * 0.25 + p[2] * 0.125); out[i + 1] = 255 * (0.03 + rid(q[0]) * 0.5 + rid(q[1]) * 0.25 + rid(q[2]) * 0.125); out[i + 2] = 255 * q[2]; out[i + 3] = 255 * (0.06 + q[0] * 0.5 + q[1] * 0.25 + p[2] * 0.125);
  }
  const t = new THREE.Data3DTexture(out, N, N, N); t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return (block = t);
}
export const NOISE = `
uniform highp sampler3D uVol;
float hash1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float fbm(vec3 p) { return texture(uVol, p / 6.0).r; }
float ridge(vec3 p) { return texture(uVol, p / 6.0).g; }
float fine(vec3 p) { return texture(uVol, p / 24.0).b; }
`;

// ── air ──
/** Haze that lies low and glows towards the light. */
export class Air {
  u = { uVol: { value: null as THREE.Texture | null }, uTime: { value: 0 }, uAirC: { value: new THREE.Color() }, uAirG: { value: new THREE.Color() }, uAirS: { value: new THREE.Vector3() }, uAirK: { value: new THREE.Vector4() } };
  constructor(o: { color: string; glow: string; sun: V3; density: number; base: number; fall: number; low: number }) { this.u.uVol.value = noiseBlock(); this.u.uAirC.value.set(o.color); this.u.uAirG.value.set(o.glow); this.u.uAirS.value.set(...o.sun).normalize(); this.u.uAirK.value.set(o.density, o.base, o.fall, o.low); }
  static readonly VERT = `varying float vDeep; varying vec3 vW;`;
  static readonly PLACE = `{ vec4 fw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nfw = instanceMatrix * fw;\n#endif\nfw = modelMatrix * fw; vW = fw.xyz; vDeep = -(viewMatrix * fw).z; }`;
  static readonly FRAG = `varying float vDeep; varying vec3 vW; uniform vec3 uAirC, uAirG, uAirS; uniform vec4 uAirK; uniform float uTime;
vec3 airOn(vec3 c, vec3 w, float d) { float f = 1.0 - exp(-d * uAirK.x * (uAirK.w + exp(-max(w.y - uAirK.y, 0.0) * uAirK.z))), s = max(dot(normalize(w - cameraPosition), uAirS), 0.0), s2 = s * s, s4 = s2 * s2; return mix(c, mix(uAirC, uAirG, 0.2 * s2 + 0.8 * s4 * s4 * s), f); }`;
}

// ── materials ──
const BUMP = `vec3 bumpBy(vec3 n, float h) { vec3 p = -vViewPosition, dx = dFdx(p), dy = dFdy(p), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g); }`;
export interface Stuff { rough?: number; metal?: number; /** Moves the point (`transformed`), before anything else. */ vert?: string; /** What that needs to declare. */ head?: string; uniforms?: Record<string, { value: unknown }>; side?: THREE.Side; colors?: boolean }
/**
 * A lit material written in a few lines of shader: change `col`, `glow`, `rough`, `metal`, `bump`.
 * `W` = the place in the world, `O` = on the model (in its own size), `N` = which way it looks,
 * `vS` / `vI` = size and place of one of many, `T` = the time.
 */
export function stuff(air: Air, code: string, o: Stuff = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, side: o.side ?? THREE.FrontSide, vertexColors: !!o.colors });
  m.customProgramCacheKey = () => code + (o.vert ?? '');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, air.u, o.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vN, vO, vS, vI; uniform float uTime;\n${Air.VERT}\n${o.head ?? ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 inS = vec3(1.0), inP = vec3(0.0), wn = objectNormal;
      #ifdef USE_INSTANCING
        inS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); inP = instanceMatrix[3].xyz; wn = mat3(instanceMatrix) * (wn / (inS * inS));
      #endif
      ${o.vert ?? ''}
      vO = transformed * inS; vS = inS; vI = inP; vN = mat3(modelMatrix) * wn;\n${Air.PLACE}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vN, vO, vS, vI;\n${NOISE}\n${Air.FRAG}`).replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${BUMP}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 W = vW, N = normalize(vN), O = vO, col = diffuseColor.rgb, glow = vec3(0.0); float rough = ${(o.rough ?? 0.85).toFixed(3)}, metal = ${(o.metal ?? 0).toFixed(3)}, bump = 0.0, T = uTime;\n${code}\ndiffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <normal_fragment_maps>', /\bbump\b/.test(code) ? 'normal = bumpBy(normal, bump);' : '').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glow;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = airOn(gl_FragColor.rgb, vW, vDeep);');
  };
  return m;
}
/** Light itself: the colour of every point is how bright it shines. */
export function shine(air: Air, o: { vert?: string; frag?: string } = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ vertexColors: true, side: THREE.DoubleSide, uniforms: air.u, vertexShader: `#include <common>\n${Air.VERT} varying vec3 vC; uniform float uTime;
    void main() { vec3 transformed = position; vC = color.rgb;\n#ifdef USE_INSTANCING_COLOR\nvC *= instanceColor;\n#endif\n${o.vert ?? ''}\n${Air.PLACE}\ngl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: `${Air.FRAG} varying vec3 vC; void main() { vec3 c = vC; ${o.frag ?? ''} gl_FragColor = vec4(airOn(c, vW, vDeep * 0.7), 1.0); }` });
}

// ── shapes ──
export const BOX = new THREE.BoxGeometry(1, 1, 1);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
export const at = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s: number | V3 = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
/** Many shapes in many colours become one, so the chip draws them in one go. */
export class Pile {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private i: number[] = [];
  add(g: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.ColorRepresentation, k = 1): this {
    const P = g.attributes.position, N = g.attributes.normal, base = this.p.length / 3, v = new THREE.Vector3(), q = new THREE.Matrix3().getNormalMatrix(m), c = new THREE.Color(color).multiplyScalar(k), ix = g.index;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(q).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(c.r, c.g, c.b); }
    if (ix) for (let i = 0; i < ix.count; i++) this.i.push(base + ix.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(base + i);
    return this;
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.ColorRepresentation, k = 1, ry = 0, rz = 0) { return this.add(BOX, at(x, y, z, ry, 0, rz, [w, h, d]), color, k); }
  hoop(m: THREE.Matrix4, R: number, r: number, color: THREE.ColorRepresentation, k = 1, seg = 72) { return this.add(new THREE.TorusGeometry(R, r, 5, seg), m, color, k); }
  tube(pts: V3[], r: number, color: THREE.ColorRepresentation, k = 1, closed = false, seg = 120, round = 5) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), seg, r, round, closed), M.identity(), color, k); }
  get empty() { return !this.i.length; }
  done(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  mesh(m: THREE.Material) { return new THREE.Mesh(this.done(), m); }
}
/** Many of one thing: [x, y, z, sx, sy, sz, turn y, turn x, turn z]. */
export function many(g: THREE.BufferGeometry, m: THREE.Material, list: number[][], colors?: THREE.Color[]): THREE.InstancedMesh {
  const q = new THREE.InstancedMesh(g, m, list.length); q.frustumCulled = false;
  list.forEach((v, i) => { q.setMatrixAt(i, at(v[0], v[1], v[2], v[6] ?? 0, v[7] ?? 0, v[8] ?? 0, [v[3], v[4] ?? v[3], v[5] ?? v[3]])); if (colors) q.setColorAt(i, colors[i % colors.length]); }); return q;
}
/** A beam of light in the air, along y from 0 to 1; stretch it with its matrix. */
export function beams(list: { m: THREE.Matrix4; r0: number; r1: number; color: string; k: number; swing?: number }[], air: Air) {
  const p = new Pile(); for (const b of list) { const g = new THREE.CylinderGeometry(b.r1, b.r0, 1, 28, 1, true); g.translate(0, 0.5, 0); p.add(g, b.m, b.color, b.k); }
  const g = p.done(), along: number[] = [], per = 58; for (let i = 0; i < g.attributes.position.count; i++) along.push(i % per < per / 2 ? 1 : 0, Math.floor(i / per), list[Math.floor(i / per)].swing ?? 0); g.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: air.u, vertexShader: 'attribute vec3 aAlong; varying vec3 vN, vP, vC; varying float vT; uniform float uTime; void main() { vT = aAlong.x; vC = color.rgb * (0.82 + 0.18 * sin(uTime * 1.7 + aAlong.y * 2.1)); vN = normalMatrix * normal; vec3 q = position; q.x += sin(uTime * 0.7 + aAlong.y * 1.9) * vT * aAlong.z; vec4 p = modelViewMatrix * vec4(q, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN, vP, vC; varying float vT; void main() { float f = abs(dot(normalize(vN), normalize(-vP))); gl_FragColor = vec4(vC * f * f * pow(max(0.0, 1.0 - vT), 1.6) * 0.5, 1.0); }' })); m.renderOrder = 5; m.frustumCulled = false; return m;
}

// ── sky ──
const VIEW = `const vec2 SPAN = vec2(2.3, 1.1); vec2 toUv(vec3 d) { return vec2(atan(d.x, -d.z) / SPAN.x + 0.5, (asin(clamp(d.y, -1.0, 1.0)) + 0.16) / SPAN.y); }`;
/** The sky is painted once onto a picture (it has clouds, stars and a moon that would cost too much sixty times a second) and hung all round. */
export function paintSky(gl: THREE.WebGLRenderer, code: string, w: number): { dome: THREE.Mesh; picture: THREE.WebGLRenderTarget; env: THREE.Texture; dispose(): void } {
  const picture = new THREE.WebGLRenderTarget(w, w >> 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { uVol: { value: noiseBlock() } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 vUv; ${VIEW} ${NOISE.replace(/float fbm[^\n]*/, 'float fbm(vec3 p) { return texture(uVol, p / 6.0).r * 0.82 + texture(uVol, p / 1.37 + 0.31).r * 0.14 + 0.02; }')} void main() { float a = (vUv.x - 0.5) * SPAN.x, y0 = vUv.y * SPAN.y - 0.16; vec3 d = vec3(sin(a) * cos(y0), sin(y0), -cos(a) * cos(y0)), c = vec3(0.0); ${code} gl_FragColor = vec4(c, 1.0); }` })), s = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false; s.add(quad); const was = gl.getRenderTarget(); gl.setRenderTarget(picture); gl.render(s, eye); gl.setRenderTarget(was); quad.geometry.dispose(); quad.material.dispose();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uSky: { value: picture.texture } }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vD; uniform sampler2D uSky; ${VIEW} void main() { gl_FragColor = vec4(texture2D(uSky, clamp(toUv(normalize(vD)), 0.002, 0.998)).rgb, 1.0); }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 48, 24), m); dome.frustumCulled = false; dome.renderOrder = -10;
  const p = new THREE.PMREMGenerator(gl), room = new THREE.Scene(), small = dome.clone(); small.scale.setScalar(0.01); room.add(small); const env = p.fromScene(room, 0.03, 0.1, 100); p.dispose();
  return { dome, picture, env: env.texture, dispose() { picture.dispose(); env.dispose(); dome.geometry.dispose(); m.dispose(); } };
}
/** Everything in a scene goes back to the chip's memory. */
export function clear(s: THREE.Object3D) { s.traverse(o => { const q = o as THREE.Mesh; if (!q.isMesh && !(o as THREE.LineSegments).isLineSegments) return; for (const m of Array.isArray(q.material) ? q.material : [q.material]) m.dispose(); if (q.geometry !== BOX) q.geometry.dispose(); (o as THREE.InstancedMesh).dispose?.(); }); }

/** One world: what the camera sees behind the hero. */
export interface Realm {
  scene: THREE.Scene; env: THREE.Texture; sky: THREE.Mesh;
  /** Every place goes where the page has it. */
  lay(at: Record<string, { x: number; y: number; z: number; s: number }>): void;
  /** Things that move. */
  tick(T: number, dt: number, still: boolean): void;
  /** Before every picture: what lies in the mirror of the water. */
  before?(gl: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, level: number): void;
  /** Somebody tapped this place. */
  poke(isle: string): void;
  dispose(): void;
}
