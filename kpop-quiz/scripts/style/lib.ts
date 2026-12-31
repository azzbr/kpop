// The darkroom for the style study: a far scene and a near scene, soft sun and sky light by adding up
// many shots, air with height and sun glow in it, still water that mirrors, glow and film colours.
import * as THREE from 'three';
import { dressed, newShared, readModel } from '../../src/components/games/ludo/three/models';
import { paint } from '../../src/components/games/ludo/three/surfaces';

export type V3 = [number, number, number];
export const NOISE = `
float hash1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash1(i), hash1(i + vec3(1,0,0)), f.x), mix(hash1(i + vec3(0,1,0)), hash1(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash1(i + vec3(0,0,1)), hash1(i + vec3(1,0,1)), f.x), mix(hash1(i + vec3(0,1,1)), hash1(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float ridge(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { float n = 1.0 - abs(vnoise(p) * 2.0 - 1.0); s += a * n * n; p = p * 2.07 + 9.3; a *= 0.5; } return s; }
`;
export interface Air { color: string; glow: string; sun: V3; density: number; base: number; fall: number; low?: number }
const lit = (c: string) => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(5)}, ${k.g.toFixed(5)}, ${k.b.toFixed(5)})`; }, vec = (v: V3) => { const l = Math.hypot(...v); return `vec3(${v.map(a => (a / l).toFixed(4)).join(', ')})`; };
export function air(a: Air) {
  const C = THREE.ShaderChunk as Record<string, string>;
  C.fog_pars_vertex = 'varying float vFogDepth; varying vec3 vFogW;';
  C.fog_vertex = 'vFogDepth = -mvPosition.z; { vec4 fw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nfw = instanceMatrix * fw;\n#endif\nvFogW = (modelMatrix * fw).xyz; }';
  C.fog_pars_fragment = `varying float vFogDepth; varying vec3 vFogW; uniform vec3 fogColor; uniform float fogDensity;
  vec3 airOn(vec3 c, vec3 w, float d) { float h = exp(-max(w.y - ${a.base.toFixed(2)}, 0.0) * ${a.fall.toFixed(4)}), f = 1.0 - exp(-d * fogDensity * (${(a.low ?? 0.3).toFixed(2)} + h)); float s = max(dot(normalize(w - cameraPosition), ${vec(a.sun)}), 0.0); return mix(c, mix(${lit(a.color)}, ${lit(a.glow)}, 0.2 * s * s + 0.8 * pow(s, 9.0)), f); }`;
  C.fog_fragment = 'gl_FragColor.rgb = airOn(gl_FragColor.rgb, vFogW, vFogDepth);';
  return new THREE.FogExp2(a.color, a.density);
}
/** Fine relief from any height, worked out from its neighbours on the screen. */
export const BUMP = `vec3 bumpBy(vec3 n, float h, float k) { vec3 p = -vViewPosition, dx = dFdx(p), dy = dFdy(p), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - k * g); }`;
/** A lit material whose colour, roughness, relief and glow are written in a few lines of shader. `W` = the place, `N` = which way it looks. */
export function stuff(code: string, o: { rough?: number; metal?: number; vert?: string; head?: string; side?: THREE.Side; phys?: boolean; alpha?: boolean } = {}) {
  const m = new (o.phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide, transparent: !!o.alpha, depthWrite: !o.alpha });
  m.customProgramCacheKey = () => code + (o.vert ?? '') + (o.head ?? '');
  m.onBeforeCompile = s => {
    s.uniforms.uTime = { value: 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vN; varying vec3 vO; varying vec3 vS; varying vec3 vI;\n${o.head ?? ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 inS = vec3(1.0), inP = vec3(0.0), wn = objectNormal;
      #ifdef USE_INSTANCING
        inS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); inP = instanceMatrix[3].xyz; wn = mat3(instanceMatrix) * (wn / (inS * inS));
      #endif
      ${o.vert ?? ''}
      vO = transformed * inS; vS = inS; vI = inP; vN = normalize(mat3(modelMatrix) * wn);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vN; varying vec3 vO; varying vec3 vS; varying vec3 vI;\n${NOISE}`).replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${BUMP}`)
      .replace('#include <color_fragment>', `vec3 W = vFogW, N = normalize(vN), O = vO, col = diffuseColor.rgb, glow = vec3(0.0); float rough = ${(o.rough ?? 0.85).toFixed(3)}, metal = ${(o.metal ?? 0).toFixed(3)}, bump = 0.0, alpha = 1.0;\n${code}\ndiffuseColor.rgb = col; diffuseColor.a = alpha;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <normal_fragment_maps>', 'normal = bumpBy(normal, bump, 1.0);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glow;');
  };
  return m;
}
export const glowing = (c: THREE.ColorRepresentation, k = 1, o: { see?: number; add?: boolean } = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: o.see !== undefined || !!o.add, opacity: o.see ?? 1, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: o.see === undefined && !o.add, side: THREE.DoubleSide, fog: true });
export const rnd = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Many of one thing: [x, y, z, sx, sy, sz, turn]. */
export function many(g: THREE.BufferGeometry, m: THREE.Material, list: number[][], shade = true) {
  const q = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(); q.frustumCulled = false;
  list.forEach((v, i) => { o.position.set(v[0], v[1], v[2]); o.scale.set(v[3], v[4] ?? v[3], v[5] ?? v[3]); o.rotation.set(v[7] ?? 0, v[6] ?? 0, v[8] ?? 0); o.updateMatrix(); q.setMatrixAt(i, o.matrix); }); q.castShadow = q.receiveShadow = shade; return q;
}
/** The sky as a ball around everything; the same sky lights the scene. */
export const sky = (code: string) => { const m = new THREE.Mesh(new THREE.SphereGeometry(4000, 64, 40), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vD; ${NOISE} void main() { vec3 d = normalize(vD), c = vec3(0.0); ${code} gl_FragColor = vec4(c, 1.0); }` })); m.frustumCulled = false; m.renderOrder = -10; return m; };

let gl: THREE.WebGLRenderer, shared: ReturnType<typeof newShared>; const heroes: Record<string, THREE.BufferGeometry> = {};
export async function open(names: string[]) {
  gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping;
  shared = newShared(); shared.bumps.value = paint(gl, 'bumps', 512).normal;
  for (const n of names) { const r = await fetch(`/scripts/style/models/${n}.bin?${Math.random()}`); heroes[n] = readModel(await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
}
export const hero = (name: string) => { const m = dressed({ shared, bump: 0.4, bumpScale: 6, clearcoat: 0.35, key: `style${name}` }), q = new THREE.Mesh(heroes[name], m); q.castShadow = q.receiveShadow = true; return q; };
export const envOf = (dome: THREE.Mesh, floor?: string) => { const s = new THREE.Scene(), p = new THREE.PMREMGenerator(gl), d = dome.clone(); d.scale.setScalar(0.01); s.add(d); if (floor) { const f = new THREE.Mesh(new THREE.CircleGeometry(39, 40), new THREE.MeshBasicMaterial({ color: floor })); f.rotation.x = -Math.PI / 2; f.position.y = -4; s.add(f); } return p.fromScene(s, 0.02, 0.1, 100).texture; };

export interface Light { dir: V3; color: string; power: number; soft?: number; sky: string; skyPower: number }
export interface Layer { scene: THREE.Scene; /** Middle and size of the part that gets shadows. */ at: V3; size: number; light: Light; map?: number }
export interface Shot { far: Layer; near?: Layer; cam: THREE.PerspectiveCamera; W: number; H: number; n?: number; /** Height of still water and the things to hide in the mirror. */ mirror?: { y: number; mesh: THREE.Mesh }; lens?: { focus: number; r: number }; grade: string; bloom?: number; cut?: number; expose?: number }
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(), paper = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); flat.add(quad); quad.frustumCulled = false;
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export const mirrorTexture = { value: null as THREE.Texture | null }, mirrorView = { value: new THREE.Matrix4() };
/** Dark water that mirrors what stands on it, drawn out downwards like city lights. */
export function water(y: number, deep: string, wave = 1, size = 3000, far = 0.004, grain = 1) {
  const m = new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uM: mirrorTexture, uV: mirrorView }, vertexShader: `#include <common>
    varying vec4 vC; uniform mat4 uV;
    #include <fog_pars_vertex>
    void main() { vec3 transformed = position; vec4 w = modelMatrix * vec4(position, 1.0); vC = uV * w; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
    }`, fragmentShader: `varying vec4 vC; uniform sampler2D uM; ${NOISE}
    #include <fog_pars_fragment>
    void main() { vec3 W = vFogW, v = normalize(cameraPosition - W); vec2 uv = vC.xy / vC.w * 0.5 + 0.5; float d = vFogDepth, near = 1.0 / (1.0 + d * ${far.toFixed(5)});
      vec2 n = vec2(fbm(vec3(W.xz * vec2(0.16, 0.42) * ${grain.toFixed(3)}, 1.0)) - 0.5, fbm(vec3(W.xz * vec2(0.2, 0.6) * ${grain.toFixed(3)}, 7.0)) - 0.5) * ${wave.toFixed(2)}; vec3 r = vec3(0.0); float t = 0.0;
      for (int i = 0; i < 14; i++) { float k = float(i) / 13.0, g = 1.0 - k * 0.7; r += min(texture2D(uM, clamp(uv + vec2(n.x * 0.018 * (1.0 + k), (n.y * 0.05 + k * 0.05 * sign(0.5 - fract(float(i) * 0.5) * 1.99)) * (0.4 + near)), 0.002, 0.998)).rgb, vec3(4.0)) * g; t += g; }
      float f = 0.12 + 0.88 * pow(1.0 - max(v.y, 0.0), 4.0); vec3 c = ${lit(deep)} + r / t * f; c = airOn(c, W, d); gl_FragColor = vec4(c, 1.0); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 60, 60), m); q.rotation.x = -Math.PI / 2; q.position.y = y; return q;
}
/** A beam of light in the air. */
export function beam(from: V3, to: V3, r0: number, r1: number, color: string, k = 1) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), l = a.distanceTo(b), g = new THREE.CylinderGeometry(r1, r0, l, 40, 1, true); g.translate(0, l / 2, 0);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color).multiplyScalar(k) } }, vertexShader: 'varying vec3 vN; varying vec3 vP; varying float vT; void main() { vT = uv.y; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN; varying vec3 vP; varying float vT; uniform vec3 c; void main() { float f = abs(dot(normalize(vN), normalize(-vP))); gl_FragColor = vec4(c * f * f * pow(1.0 - vT, 1.6) * 0.5, 1.0); }' })); m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); return m;
}
/** Where something is on the picture, in parts of its width and height. */
export const spot = (cam: THREE.PerspectiveCamera, p: V3) => { const v = new THREE.Vector3(...p).project(cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
/** The place that shows at (sx, sy) of the picture, on the level y. */
export const under = (cam: THREE.PerspectiveCamera, sx: number, sy: number, y: number): V3 => { const v = new THREE.Vector3(sx * 2 - 1, 1 - sy * 2, 0.5).unproject(cam).sub(cam.position); const k = (y - cam.position.y) / v.y; return [cam.position.x + v.x * k, y, cam.position.z + v.z * k]; };
const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export function shoot(s: Shot): string {
  const { W, H, cam } = s, n = s.n ?? 24, half = { type: THREE.HalfFloatType }, target = new THREE.WebGLRenderTarget(W, H, half), sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), glass = new THREE.WebGLRenderTarget(W >> 1, H >> 1, half); mirrorTexture.value = glass.texture;
  const layers = [s.far, ...(s.near ? [s.near] : [])].map(l => { const sun = new THREE.DirectionalLight(l.light.color, l.light.power), dome = new THREE.DirectionalLight(l.light.sky, l.light.skyPower); for (const q of [sun, dome]) { q.castShadow = true; q.shadow.mapSize.setScalar(l.map ?? 2048); q.shadow.radius = 1.5; q.shadow.bias = -0.0005; q.shadow.normalBias = l.size * 0.0012; Object.assign(q.shadow.camera, { left: -l.size, right: l.size, top: l.size, bottom: -l.size, near: 1, far: l.size * 6 }); q.target.position.set(...l.at); l.scene.add(q, q.target); } return { ...l, sun, dome }; });
  const add = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv; uniform sampler2D u; uniform float k; void main() { gl_FragColor = vec4(min(texture2D(u, vUv).rgb, vec3(14.0)) * k, 1.0); }', uniforms: { u: { value: target.texture }, k: { value: 1 / n } }, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  gl.autoClear = false; gl.setClearColor(0, 1); gl.setRenderTarget(sum); gl.clear(); const eye = cam.position.clone(), turn = cam.quaternion.clone(), right = new THREE.Vector3(1, 0, 0).applyQuaternion(turn), top = new THREE.Vector3(0, 1, 0).applyQuaternion(turn), ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(turn);
  for (let i = 0; i < n; i++) {
    const a = halton(i + 1, 2), b = halton(i + 1, 3), c = halton(i + 1, 5), e = halton(i + 1, 7);
    for (const l of layers) { const at = new THREE.Vector3(...l.at), d = new THREE.Vector3(...l.light.dir).normalize(), k = l.light.soft ?? 0.05; l.sun.position.copy(at).addScaledVector(d.add(new THREE.Vector3((a - 0.5) * k, (c - 0.5) * k, (b - 0.5) * k)).normalize(), l.size * 3); const r = Math.sqrt(a) * 0.96, t = b * 6.2832; l.dome.position.copy(at).addScaledVector(new THREE.Vector3(r * Math.cos(t), Math.sqrt(1 - r * r) + 0.1, r * Math.sin(t)).normalize(), l.size * 3); }
    const f = s.lens ?? { focus: 5, r: 0 }, q = Math.sqrt(c) * f.r, t = e * 6.2832; cam.position.copy(eye).addScaledVector(right, Math.cos(t) * q).addScaledVector(top, Math.sin(t) * q); cam.lookAt(eye.clone().addScaledVector(ahead, f.focus)); cam.setViewOffset(W, H, a - 0.5, b - 0.5, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (s.mirror) { // The same view from under the water.
      const y = s.mirror.y, m = new THREE.PerspectiveCamera(), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); m.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z); m.up.set(-up.x, up.y, -up.z); m.lookAt(m.position.x + fwd.x, m.position.y - fwd.y, m.position.z + fwd.z); m.updateMatrixWorld(); m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mirrorView.value.copy(m.projectionMatrix).multiply(m.matrixWorldInverse);
      s.mirror.mesh.visible = false; gl.setRenderTarget(glass); gl.clear(); gl.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -y)]; gl.render(s.far.scene, m); gl.clippingPlanes = []; s.mirror.mesh.visible = true; }
    gl.setRenderTarget(target); gl.clear(); gl.render(s.far.scene, cam); if (s.near) { gl.clearDepth(); gl.render(s.near.scene, cam); }
    quad.material = add; gl.setRenderTarget(sum); gl.render(flat, paper);
  }
  // Glow in three widths, the edges a little darker, film colours, a fine grain.
  const cutR = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { ...half, depthBuffer: false }), blur = [0, 1, 2].map(k => [0, 1].map(() => new THREE.WebGLRenderTarget(W >> (k + 1), H >> (k + 1), { ...half, depthBuffer: false })));
  const run = (code: string, u: Record<string, unknown>, to: THREE.WebGLRenderTarget | null) => { quad.material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `varying vec2 vUv; ${code}`, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false }); gl.setRenderTarget(to); gl.render(flat, paper); };
  run(`uniform sampler2D u; void main() { vec3 c = texture2D(u, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(${(s.cut ?? 1).toFixed(2)}, ${((s.cut ?? 1) * 2.4).toFixed(2)}, l), 1.0); }`, { u: sum.texture }, cutR);
  let from = cutR.texture; blur.forEach((p, k) => { const w = W >> (k + 1), h = H >> (k + 1); [0, 1].forEach(d => { run(`uniform sampler2D u; uniform vec2 s; void main() { vec3 c = vec3(0.0); float t = 0.0; for (int i = -12; i <= 12; i++) { float g = exp(-float(i * i) / 50.0); c += texture2D(u, vUv + s * float(i)).rgb * g; t += g; } gl_FragColor = vec4(c / t, 1.0); }`, { u: from, s: d ? new THREE.Vector2(0, 1.6 / h) : new THREE.Vector2(1.6 / w, 0) }, p[d]); from = p[d].texture; }); });
  gl.setPixelRatio(1); gl.setSize(W, H, false);
  run(`uniform sampler2D u, a, b, c0; uniform float glowK; ${NOISE}
    vec3 film(vec3 c) { c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6); c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0); }
    void main() { vec3 c = texture2D(u, vUv).rgb; c += (texture2D(a, vUv).rgb * 0.9 + texture2D(b, vUv).rgb * 0.7 + texture2D(c0, vUv).rgb * 0.6) * glowK; vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.55; c = film(c * ${(s.expose ?? 1).toFixed(3)}); ${s.grade} c = clamp(c, 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); c += (hash1(vec3(gl_FragCoord.xy, 3.0)) - 0.5) * 0.012; gl_FragColor = vec4(c, 1.0); }`, { u: sum.texture, a: blur[0][1].texture, b: blur[1][1].texture, c0: blur[2][1].texture, glowK: s.bloom ?? 0.5 }, null);
  gl.autoClear = true; for (const l of layers) l.scene.remove(l.sun, l.sun.target, l.dome, l.dome.target); return gl.domElement.toDataURL('image/png');
}
