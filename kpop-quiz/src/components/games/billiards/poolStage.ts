// The pool table in 3D: worsted cloth, rubber cushions, walnut with inlays, balls that mirror the lamps, a cue.
// It only looks at the game (poolShow.ts) and never changes it. One unit is the radius of a ball; y = 0 is
// the cloth, x across the table, z along it (y in poolPhysics.ts).
import * as THREE from 'three';
import { clamp } from '../art/kit';
import { Lens } from '../ludo/three/lens';
import { Pace, safely } from '../ludo/three/pace';
import { paint } from '../ludo/three/surfaces';
import { BAULK, HALF_L, HALF_W, POCKETS, SPOT, WALLS } from './poolPhysics';
import { CLOTHS, ballSkin } from './poolShow';
import type { Cloth, PoolPicture, PoolShow, View } from './poolShow';

const LEVELS = [{ dpr: 1.8, samples: 4, fancy: true, sun: 2048 }, { dpr: 1.4, samples: 4, fancy: true, sun: 2048 }, { dpr: 1, samples: 4, fancy: true, sun: 1024 }, { dpr: 1, samples: 0, fancy: false, sun: 1024 }];
const ASKED = new URLSearchParams(window.location.search).get('level'), PINNED = ASKED !== null;
const WOOD_IN = 2.35, WOOD_OUT = 6, FLOOR = -26, { PI } = Math, FOV = 24;
const holeR = (i: number) => (POCKETS[i].corner ? 2.5 : 2.2);

/** The hall the balls mirror: two long lamps over the table, coloured tubes on the walls, the cloth below. */
function hall(gl: THREE.WebGLRenderer, cloth: string, glow: string): THREE.Texture {
  const s = new THREE.Scene(), bar = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, k: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  s.background = new THREE.Color('#0d0a1c'); bar(60, 0.5, 60, 0, -9, 0, cloth, 0.5); bar(60, 0.5, 60, 0, 30, 0, '#1a1430', 1);
  for (const x of [-3.4, 3.4]) bar(1.5, 0.3, 17, x, 13, 0, '#fff4e2', 26); bar(9.5, 0.4, 19, 0, 14, 0, '#2a2238', 0.8);
  bar(0.4, 0.5, 34, -24, 7, 0, glow, 14); bar(0.4, 0.5, 34, 24, 7, 0, '#ff4fa8', 9); bar(34, 0.5, 0.4, 0, 9, -24, '#7a5bff', 9); bar(12, 7, 0.4, 0, 6, 25, '#ffb56a', 1.6);
  const pm = new THREE.PMREMGenerator(gl), t = pm.fromScene(s, 0.006, 0.1, 100).texture; pm.dispose(); s.traverse(o => { const q = o as THREE.Mesh; if (q.isMesh) { q.geometry.dispose(); (q.material as THREE.Material).dispose(); } }); return t;
}
const AT = (q: { vertexShader: string; fragmentShader: string }) => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vUp;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz; vUp = normalize(mat3(modelMatrix) * objectNormal);'); };
/** A bump map laid over the world, from above or from the side. */
const BUMP = (scale: string, k: string) => `{ vec2 g = (abs(vUp.y) > 0.6 ? vAt.xz : abs(vUp.x) > abs(vUp.z) ? vAt.zy : vAt.xy) * ${scale}; vec3 b = texture2D(uBump, g).xyz * 2.0 - 1.0; normal = normalize(normal + (viewMatrix * vec4(b.x, 0.0, b.y, 0.0)).xyz * ${k}); }`;

export class PoolStage implements PoolPicture {
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(FOV, 1, 20, 600); private lens: Lens; private env: THREE.Texture | null = null;
  private balls: Record<number, THREE.Mesh> = {}; private sun = new THREE.DirectionalLight('#ffe9cc', 1.7); private hemi = new THREE.HemisphereLight('#8f86c8', '#123', 0.3); private side = new THREE.DirectionalLight('#ff5fb4', 0.35);
  private U = { uBalls: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uCloth: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uBump: { value: null as THREE.Texture | null }, uHand: { value: 0 }, uTime: { value: 0 } };
  private cue = new THREE.Group(); private cueRing: THREE.MeshStandardMaterial; private lines: THREE.Mesh[] = []; private ghost: THREE.Mesh; private rings: THREE.InstancedMesh; private hand: THREE.Mesh; private strip: THREE.MeshBasicMaterial;
  private cloth: Cloth | null = null; private key = ''; private w = 0; private h = 0; private dpr = 0; private level = PINNED ? clamp(Number(ASKED) || 0, 0, 3) : 0; private slow = 0; private seen = 0; private pace = new Pace(); private onLost: () => void; private last = 0; private gone = false; private ray = new THREE.Raycaster(); private flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1); private tmp = new THREE.Object3D(); private aimed = 0; private skins: THREE.Texture[] = [];

  constructor(canvas: HTMLCanvasElement, onLost: () => void) {
    this.onLost = onLost;
    const gl = this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!this.gone) onLost(); }, { once: true });
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.info.autoReset = false; this.lens = new Lens(gl); this.lens.grain = 0.01; this.lens.focus.z = 0; this.lens.band.set(-1, 2); this.lens.fancy = LEVELS[this.level].fancy;
    const { scene, sun, U } = this, bumps = paint(gl, 'soil', 1024), wood = paint(gl, 'wood', 1024); U.uBump.value = bumps.normal; scene.background = new THREE.Color('#0a0716');
    sun.position.set(-14, 62, -16); sun.castShadow = true; sun.shadow.mapSize.setScalar(LEVELS[this.level].sun); sun.shadow.radius = 4; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 10, far: 110 }); this.side.position.set(40, 18, 30); scene.add(sun, sun.target, this.hemi, this.side);
    const add = (g: THREE.BufferGeometry, m: THREE.Material, cast = true, get = true) => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = get; scene.add(q); return q; };

    // ── the cloth, also over the cushions ──
    const felt = (bed: boolean) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, envMapIntensity: 0.35 }); m.customProgramCacheKey = () => `felt${bed}`;
      m.onBeforeCompile = q => { Object.assign(q.uniforms, U); AT(q); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vUp; uniform vec4 uBalls[16]; uniform vec3 uCloth, uGlow; uniform sampler2D uBump; uniform float uHand, uTime;')
        .replace('#include <color_fragment>', `diffuseColor.rgb = uCloth; { float w = texture2D(uBump, vAt.xz * 0.13).w, big = texture2D(uBump, vAt.zx * mat2(0.8, 0.6, -0.6, 0.8) * 0.017).w; diffuseColor.rgb *= 0.74 + 0.24 * w + 0.16 * (big - 0.5); ${bed ? `
          ${POCKETS.map((p, i) => `if (distance(vAt.xz, vec2(${p.x.toFixed(3)}, ${p.y.toFixed(3)})) < ${holeR(i).toFixed(2)}) discard;`).join(' ')}
          float mark = smoothstep(0.075, 0.035, abs(vAt.z - ${BAULK.toFixed(1)})) * step(abs(vAt.x), ${HALF_W.toFixed(1)}); mark = max(mark * 0.5, smoothstep(0.26, 0.2, min(length(vAt.xz - vec2(0.0, ${SPOT.toFixed(1)})), length(vAt.xz - vec2(0.0, ${BAULK.toFixed(1)}))))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85, 0.87, 0.95), mark * 0.55);
          float zone = uHand > 1.5 ? 1.0 : uHand > 0.5 ? smoothstep(${(BAULK - 0.1).toFixed(1)}, ${(BAULK + 0.1).toFixed(1)}, vAt.z) : 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, uGlow, zone * (0.07 + 0.03 * sin(uTime * 3.0)));` : ''} }`)
        .replace('#include <normal_fragment_maps>', BUMP('0.21', bed ? '0.22' : '0.26'))
        .replace('#include <aomap_fragment>', `{ float ao = 1.0; for (int i = 0; i < 16; i++) { vec4 b = uBalls[i]; if (b.w < 0.5) continue; vec3 d = b.xyz - vAt; float l2 = dot(d, d); ao *= 1.0 - clamp(${bed ? 'd.y' : 'max(0.0, dot(d, normalize(vUp)))'} / (l2 * sqrt(l2)), 0.0, 1.0) * 0.92; }
          ${bed ? `float e = min(${HALF_W.toFixed(1)} - abs(vAt.x), ${HALF_L.toFixed(1)} - abs(vAt.z)); ao *= 0.5 + 0.5 * smoothstep(-0.6, 2.2, e);` : ''}
          reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= mix(1.0, ao, 0.55); float lamp = exp(-pow(abs(vAt.x) / 19.0, 2.4) - pow(abs(vAt.z) / 33.0, 2.4)); reflectedLight.directDiffuse *= 0.2 + 0.98 * lamp; }`); }; return m; };
    const bed = new THREE.PlaneGeometry(2 * HALF_W + 5, 2 * HALF_L + 5); bed.rotateX(-PI / 2); add(bed, felt(true), false); const P: number[] = [];
    // A cushion: its nose stands over the cloth, its ends run into the pockets.
    const profile: [number, number][] = [[0, 1.12], [0, 1.34], [0.16, 1.5], [0.6, 1.62], [2.5, 1.98], [2.5, 0], [0.75, 0], [0, 1.12]];
    for (const [x1, y1, x2, y2] of WALLS) {
      if (Math.abs(x1 - x2) > 0.01 && Math.abs(y1 - y2) > 0.01) continue; const long = x1 === x2, out = long ? Math.sign(x1) : Math.sign(y1), a = Math.min(long ? y1 : x1, long ? y2 : x2), b = Math.max(long ? y1 : x1, long ? y2 : x2), slope = (v: number) => (Math.abs(v) < 5 ? 0.2 : 2.7 / 2.3), base = long ? HALF_W : HALF_L;
      const p = (end: 0 | 1, [d, h]: [number, number]): [number, number, number] => { const v = end ? b + slope(b) * d : a - slope(a) * d, o = out * (base + d); return long ? [o, h, v] : [v, h, o]; }, tri = (...t: [number, number, number][]) => { const [u, v, w] = t, n = new THREE.Vector3(v[0] - u[0], v[1] - u[1], v[2] - u[2]).cross(new THREE.Vector3(w[0] - u[0], w[1] - u[1], w[2] - u[2])); P.push(...(n.dot(face) >= 0 ? [...u, ...v, ...w] : [...u, ...w, ...v])); }, face = new THREE.Vector3();
      for (let i = 0; i < profile.length - 1; i++) { const [d0, h0] = profile[i], [d1, h1] = profile[i + 1], nd = h1 - h0, nh = d0 - d1; face.set(long ? out * nd * -1 : 0, -nh, long ? 0 : out * nd * -1); tri(p(0, profile[i]), p(1, profile[i]), p(1, profile[i + 1])); tri(p(0, profile[i]), p(1, profile[i + 1]), p(0, profile[i + 1])); }
      for (const end of [0, 1] as const) { face.set(long ? 0 : end ? 1 : -1, 0, long ? (end ? 1 : -1) : 0); for (let i = 1; i < profile.length - 2; i++) tri(p(end, profile[0]), p(end, profile[i]), p(end, profile[i + 1])); }
    }
    const soft = new THREE.BufferGeometry(); soft.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); soft.computeVertexNormals(); add(soft, felt(false));

    // ── wood, with room for the pockets ──
    const X = HALF_W + WOOD_OUT, Z = HALF_L + WOOD_OUT, x = HALF_W + WOOD_IN, shape = new THREE.Shape(), r = 2.6; shape.moveTo(-X + r, -Z); shape.lineTo(X - r, -Z); shape.absarc(X - r, -Z + r, r, -PI / 2, 0, false); shape.lineTo(X, Z - r); shape.absarc(X - r, Z - r, r, 0, PI / 2, false); shape.lineTo(-X + r, Z); shape.absarc(-X + r, Z - r, r, PI / 2, PI, false); shape.lineTo(-X, -Z + r); shape.absarc(-X + r, -Z + r, r, PI, PI * 1.5, false);
    const hole = new THREE.Path(), sideP = POCKETS[3], cornerP = POCKETS[5], sr = holeR(3) + 0.42, cr = holeR(5) + 0.42, da = Math.asin(clamp((x - sideP.x) / sr, -1, 1)), ca = Math.asin(clamp((x - cornerP.x) / cr, -1, 1)), arcs: [number, number, number, number, number][] = [];
    // Clockwise from the right pocket in the middle: each pocket is an arc that bulges into the wood.
    const arc = (cx: number, cy: number, R: number, from: number, to: number) => arcs.push([cx, cy, R, from, to]); arc(sideP.x, 0, sr, PI / 2 - da, -PI / 2 + da); arc(cornerP.x, -cornerP.y, cr, PI / 2 - ca, -PI + ca); arc(-cornerP.x, -cornerP.y, cr, -ca, -PI * 1.5 + ca); arc(-sideP.x, 0, sr, -PI / 2 - da, -PI * 1.5 + da); arc(-cornerP.x, cornerP.y, cr, -PI / 2 - ca, -PI * 2 + ca); arc(cornerP.x, cornerP.y, cr, PI - ca, -PI / 2 + ca);
    arcs.forEach(([cx, cy, R, from, to], i) => { for (let k = 0; k <= 20; k++) { const a = from + ((to - from) * k) / 20, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R; if (!i && !k) hole.moveTo(px, py); else hole.lineTo(px, py); } }); hole.closePath(); shape.holes.push(hole);
    const rail = new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelSize: 0.38, bevelOffset: -0.38, bevelThickness: 0.38, bevelSegments: 5, curveSegments: 20 }); rail.rotateX(-PI / 2); rail.translate(0, 0.18, 0);
    const walnut = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.62, clearcoat: 0.22, clearcoatRoughness: 0.3, envMapIntensity: 0.4 }); walnut.onBeforeCompile = q => { Object.assign(q.uniforms, { uWood: { value: wood.map }, uBump: { value: wood.normal } }); AT(q); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vUp; uniform sampler2D uWood, uBump;').replace('#include <color_fragment>', `{ float cut = (abs(vAt.z) - ${HALF_L.toFixed(1)}) - (abs(vAt.x) - ${HALF_W.toFixed(1)}); vec2 g = cut > 0.0 ? vec2(vAt.z * 0.045 + vAt.y * 0.03, vAt.x * 0.03) : vec2(vAt.x * 0.045 + vAt.y * 0.03, vAt.z * 0.03); vec3 c = texture2D(uWood, g).rgb; diffuseColor.rgb = pow(c, vec3(1.45)) * vec3(0.5, 0.235, 0.17) * (1.0 - 0.55 * smoothstep(0.09, 0.02, abs(cut))); }`); }; add(rail, walnut);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2 * X - 2.4, 6, 2 * Z - 2.4), Array.from({ length: 6 }, (_, i) => new THREE.MeshStandardMaterial({ color: '#0c0813', roughness: 0.6, visible: i !== 2 }))); body.position.y = -3.4; scene.add(body);
    // Inlays: a row of mother-of-pearl diamonds.
    const pearl = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 4), new THREE.MeshPhysicalMaterial({ color: '#f1ecff', roughness: 0.16, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1, envMapIntensity: 1.3 }), 18); let k = 0; const gem = (gx: number, gz: number, turn: boolean) => { this.tmp.position.set(gx, 2.06, gz); this.tmp.rotation.set(0, 0, 0); this.tmp.scale.set(turn ? 1.5 : 0.85, 1, turn ? 0.85 : 1.5); this.tmp.updateMatrix(); pearl.setMatrixAt(k++, this.tmp.matrix); };
    for (const s of [-1, 1]) { for (const i of [-3, -2, -1, 1, 2, 3]) gem(s * (HALF_W + 4.25), i * 7.5, false); for (const i of [-1, 0, 1]) gem(i * 7.5, s * (HALF_L + 4.25), true); } scene.add(pearl);
    // Pockets: a dark cup and a collar of brushed metal round the outer half.
    const cup = new THREE.MeshStandardMaterial({ color: '#0a070e', roughness: 0.9, side: THREE.BackSide, envMapIntensity: 0.1 }), metal = new THREE.MeshStandardMaterial({ color: '#8d89a0', roughness: 0.34, metalness: 1, envMapIntensity: 0.8 });
    POCKETS.forEach((p, i) => { const R = holeR(i), c = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.86, 7, 40, 1, true), cup); c.position.set(p.x, -3.5, p.y); const end = new THREE.Mesh(new THREE.CircleGeometry(R, 32), new THREE.MeshBasicMaterial({ color: '#020104' })); end.rotation.x = -PI / 2; end.position.set(p.x, -6.8, p.y); scene.add(c, end);
      const wide = p.corner ? PI * 1.36 : PI * 0.96, ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.3, 0.32, 14, 60, wide), metal), out = Math.atan2(p.y, p.x); ring.rotation.set(PI / 2, 0, (p.corner ? Math.atan2(Math.sign(p.y), Math.sign(p.x)) : out) - wide / 2); ring.position.set(p.x, 1.92, p.y); ring.scale.z = 0.62; ring.castShadow = ring.receiveShadow = true; scene.add(ring);
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 2.1, 48, 1, true, PI / 2 - (p.corner ? Math.atan2(Math.sign(p.y), Math.sign(p.x)) : out) - wide / 2, wide), new THREE.MeshStandardMaterial({ color: '#17101c', roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.3 })); wall.position.set(p.x, 0.9, p.y); scene.add(wall); });
    // A tube of light under the edge, and its glow on the floor of the hall.
    this.strip = new THREE.MeshBasicMaterial({ color: '#fff' }); const tube = new THREE.CatmullRomCurve3([[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([a, b]) => new THREE.Vector3(a * (X - (b && a ? 0.9 : 0.1)), -0.75, b * (Z - (b && a ? 0.9 : 0.1)))), true, 'catmullrom', 0.12); scene.add(new THREE.Mesh(new THREE.TubeGeometry(tube, 160, 0.16, 8, true), this.strip));
    const ground = new THREE.PlaneGeometry(420, 420); ground.rotateX(-PI / 2); const dark = new THREE.ShaderMaterial({ uniforms: { ...U, uWood: { value: wood.map } }, vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vAt; uniform vec3 uGlow; uniform sampler2D uWood; void main() { vec2 q = abs(vAt.xz) - vec2(${X.toFixed(1)}, ${Z.toFixed(1)}); float d = length(max(q, 0.0)); vec3 w = texture2D(uWood, vAt.xz * 0.012).rgb; float g = exp(-d * 0.052); vec3 c = w * vec3(0.05, 0.035, 0.10) + (w * 1.2 + 0.03) * uGlow * g * 0.55; c += w * vec3(0.4, 0.06, 0.3) * exp(-distance(vAt.xz, vec2(120.0, -60.0)) * 0.012) * 0.8; gl_FragColor = vec4(c, 1.0); }` }); const g0 = new THREE.Mesh(ground, dark); g0.position.y = FLOOR; scene.add(g0);

    // ── the balls ──
    const sphere = new THREE.SphereGeometry(1, 48, 32); sphere.rotateX(-PI / 2);
    for (let n = 0; n <= 15; n++) { const t = new THREE.CanvasTexture(ballSkin(n)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); this.skins.push(t); const m = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5 }); this.balls[n] = add(sphere, m); this.balls[n].visible = false; }
    // ── the cue: tip, ferrule, maple, a ring of light, the grip ──
    const part = (from: number, to: number, a: number, b: number, m: THREE.Material) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(a, b, to - from, 20), m); c.rotation.z = PI / 2 * -1; c.position.x = -(from + to) / 2; c.castShadow = true; this.cue.add(c); }, std = (color: string, rough: number, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, ...o });
    this.cueRing = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveIntensity: 2.4 }); part(0, 0.32, 0.2, 0.21, std('#2f6fc0', 0.95)); part(0.32, 1.15, 0.21, 0.22, std('#f6f1e6', 0.3)); part(1.15, 27, 0.22, 0.4, std('#e0b070', 0.28, { clearcoat: 0.8 })); part(27, 27.8, 0.41, 0.42, this.cueRing); part(27.8, 33, 0.41, 0.46, std('#1a1226', 0.25, { clearcoat: 1 })); part(33, 33.5, 0.47, 0.47, this.cueRing); part(33.5, 45, 0.46, 0.55, std('#2a2036', 0.8)); part(45, 52, 0.55, 0.6, std('#120c1c', 0.22, { clearcoat: 1 })); this.cue.rotation.order = 'YZX'; scene.add(this.cue);
    // ── lines on the cloth ──
    const strip = new THREE.PlaneGeometry(1, 1); strip.rotateX(-PI / 2); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(strip, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uC: { value: new THREE.Vector4() }, uL: { value: new THREE.Vector4() }, uTime: U.uTime }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform vec4 uC, uL; uniform float uTime; void main() { float x = vUv.x * uL.x, y = abs(vUv.y - 0.5) * 2.0, a = smoothstep(1.0, 0.45, y) * uC.a; if (uL.y > 0.5) a *= smoothstep(0.42, 0.5, abs(fract(x / 1.7 - uTime * 0.9) - 0.5) + 0.22); a *= mix(1.0, 1.0 - vUv.x, uL.z); gl_FragColor = vec4(uC.rgb * a, a); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.renderOrder = 2; m.visible = false; scene.add(m); this.lines.push(m); }
    const veil = (c: string) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: 'varying vec3 vN, vV; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: `varying vec3 vN, vV; void main() { float e = 1.0 - max(0.0, dot(normalize(vN), vV)); gl_FragColor = vec4(${c} * (0.10 + 0.95 * pow(e, 2.4)), 1.0); }` });
    this.ghost = new THREE.Mesh(sphere, veil('vec3(0.85, 0.92, 1.1)')); this.ghost.renderOrder = 5; scene.add(this.ghost);
    const loop = new THREE.RingGeometry(1.2, 1.5, 48); loop.rotateX(-PI / 2); this.rings = new THREE.InstancedMesh(loop, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 8); this.rings.count = 0; this.rings.frustumCulled = false; this.rings.renderOrder = 1; scene.add(this.rings);
    const big = new THREE.RingGeometry(1.75, 2.0, 56); big.rotateX(-PI / 2); this.hand = new THREE.Mesh(big, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.hand.renderOrder = 3; scene.add(this.hand);
  }

  private dress(id: Cloth) {
    if (this.cloth === id) return; this.cloth = id; const c = CLOTHS.find(q => q.id === id)!; this.U.uCloth.value.set(c.color); this.U.uGlow.value.set(c.glow); this.strip.color.set(c.glow).multiplyScalar(3.2); this.cueRing.emissive.set(c.glow); (this.rings.material as THREE.MeshBasicMaterial).color.set(c.glow); this.hemi.groundColor.set(c.color); this.side.color.set(c.glow);
    this.env?.dispose(); this.env = hall(this.gl, c.color, c.glow); this.scene.environment = this.env; this.scene.environmentIntensity = 0.5;
  }
  /** Moves the camera back until the whole table fits into the free part of the glass, and puts it in the middle of it. */
  private fit(v: View) {
    const { room: r } = v, key = [r.w, r.h, r.x, r.y, r.rw, r.rh].join(); if (key === this.key) return; this.key = key; const c = this.camera, lying = r.rw > r.rh, tilt = lying ? 0.44 : 0.27, back = lying ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 0, 1), p = new THREE.Vector3(); c.aspect = r.w / r.h; c.clearViewOffset(); let lo = 40, hi = 1200, box = [0, 0, 0, 0];
    const look = (far: number) => { c.position.set(0, Math.cos(tilt) * far, 0).addScaledVector(back, Math.sin(tilt) * far); c.up.set(0, 1, 0); c.lookAt(0, 0, 0); c.near = Math.max(1, far - 90); c.far = far + 260; c.updateProjectionMatrix(); c.updateMatrixWorld(); box = [1e9, 1e9, -1e9, -1e9]; for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [-1, 2]) { p.set(sx * (HALF_W + WOOD_OUT), y, sz * (HALF_L + WOOD_OUT)).project(c); const px = (p.x * 0.5 + 0.5) * r.w, py = (0.5 - p.y * 0.5) * r.h; box = [Math.min(box[0], px), Math.min(box[1], py), Math.max(box[2], px), Math.max(box[3], py)]; } };
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; look(mid); if (box[2] - box[0] > r.rw || box[3] - box[1] > r.rh) lo = mid; else hi = mid; } look(hi);
    c.setViewOffset(r.w, r.h, (box[0] + box[2]) / 2 - (r.x + r.rw / 2), (box[1] + box[3]) / 2 - (r.y + r.rh / 2), r.w, r.h); c.updateMatrixWorld();
  }
  at(px: number, py: number): [number, number] { const q = new THREE.Vector2((px / Math.max(1, this.w)) * 2 - 1, 1 - (py / Math.max(1, this.h)) * 2), to = new THREE.Vector3(); this.ray.setFromCamera(q, this.camera); return this.ray.ray.intersectPlane(this.flat, to) ? [to.x, to.z] : [0, 0]; }
  on(x: number, y: number): [number, number] { const p = new THREE.Vector3(x, 1, y).project(this.camera); return [(p.x * 0.5 + 0.5) * this.w, (0.5 - p.y * 0.5) * this.h]; }
  private line(i: number, x: number, y: number, a: number, len: number, wide: number, color: [number, number, number, number], dash = false, fade = 0) { const m = this.lines[i]; m.visible = len > 0.05; if (!m.visible) return; m.position.set(x + (Math.cos(a) * len) / 2, 0.02 + i * 0.004, y + (Math.sin(a) * len) / 2); m.rotation.y = -a; m.scale.set(len, 1, wide); const u = (m.material as THREE.ShaderMaterial).uniforms; u.uC.value.set(...color); u.uL.value.set(len, dash ? 1 : 0, fade, 0); }

  draw(v: View, show: PoolShow) { safely(this.gl, () => this.picture(v, show), () => this.onLost()); }
  private picture(v: View, show: PoolShow) {
    const { room: r } = v; if (!r.w || this.gone) return; const now = performance.now(), raw = this.last ? (now - this.last) / 1000 : 0; this.last = now; this.tune(raw); this.dress(v.cloth);
    const L = LEVELS[this.level], d = Math.min(r.dpr, L.dpr); if (r.w !== this.w || r.h !== this.h || d !== this.dpr) { this.w = r.w; this.h = r.h; this.dpr = d; this.gl.setPixelRatio(d); this.gl.setSize(r.w, r.h, false); this.lens.size(Math.round(r.w * d), Math.round(r.h * d), L.samples); } this.fit(v);
    const { U } = this; U.uTime.value = v.calm ? 0 : v.time; U.uHand.value = v.hand === 'line' ? 1 : v.hand === 'all' ? 2 : 0; let k = 0, i = 0; for (const n in this.balls) this.balls[n].visible = false; for (const b of U.uBalls.value) b.w = 0;
    for (const b of v.balls) { if (b.down) continue; const m = this.balls[b.n], [x, y] = show.place(b, v.alpha), up = b.n === 0 && v.held ? 1.9 : 1, q = show.turn[b.n]; m.visible = true; m.position.set(x, up, y); if (q) m.quaternion.set(-q[0], -q[2], -q[1], q[3]); U.uBalls.value[i++]?.set(x, up, y, 1);
      if (v.aim && !v.aim.quiet && v.mine.includes(b.n) && k < 8) { const s = 1 + (v.calm ? 0 : 0.05 * Math.sin(v.time * 4)); this.tmp.position.set(x, 0.03, y); this.tmp.rotation.set(0, 0, 0); this.tmp.scale.set(s, 1, s); this.tmp.updateMatrix(); this.rings.setMatrixAt(k++, this.tmp.matrix); } }
    this.rings.count = k; this.rings.instanceMatrix.needsUpdate = true;
    for (const f of show.falls) { const p = POCKETS[f.pocket], m = this.balls[f.n], t = Math.min(1, f.t * 2.2), q = show.turn[f.n]; m.visible = true; m.position.set(f.x + (p.x - f.x) * t, 1 - 7.5 * f.t * f.t, f.y + (p.y - f.y) * t); if (q) m.quaternion.set(-q[0], -q[2], -q[1], q[3]); }
    const w = v.balls.find(b => b.n === 0)!, [wx, wy] = show.place(w, v.alpha), a = v.aim; this.lines.forEach(m => { m.visible = false; }); this.ghost.visible = false;
    if (a && !a.quiet) {
      const g = a.sight, len = Math.hypot(g.x - wx, g.y - wy); this.line(0, wx + Math.cos(a.angle) * 1.2, wy + Math.sin(a.angle) * 1.2, a.angle, len - 1.2, 0.4, [0.95, 0.98, 1.1, 0.9], true); this.ghost.visible = true; this.ghost.position.set(g.x, 1, g.y);
      if (g.n !== null) { const b = v.balls.find(q => q.n === g.n)!, ok = v.mine.includes(g.n); this.line(1, b.x + Math.cos(g.to) * 1.05, b.y + Math.sin(g.to) * 1.05, g.to, 2 + 10 * g.full, 0.5, ok ? [1.5, 1.25, 0.3, 0.95] : [1.5, 0.25, 0.35, 0.95], false, 0.55); if (g.keep > 0.08) this.line(2, g.x + Math.cos(g.on), g.y + Math.sin(g.on), g.on, 6.5 * g.keep, 0.34, [0.8, 0.85, 1, 0.6], false, 0.8); }
      else this.line(3, g.x, g.y, g.on, 8, 0.34, [0.8, 0.85, 1, 0.55], false, 0.9);
    }
    this.hand.visible = !!v.hand; if (v.hand) { const s = 1 + (v.calm ? 0 : 0.07 * Math.sin(v.time * 5)); this.hand.position.set(wx, 0.05, wy); this.hand.scale.set(s, 1, s); (this.hand.material as THREE.MeshBasicMaterial).opacity = 0.6 + (v.calm ? 0.2 : 0.3 * Math.sin(v.time * 5)); }
    // The cue lies a little higher at its back end, over the cushion.
    this.cue.visible = !!a || show.struck > 0; if (this.cue.visible) { const s = show.strike, x = a ? wx : s.x, y = a ? wy : s.y, angle = a ? a.angle : s.angle, back = a ? 1.45 + a.power * 7.5 : 1.15 - (1 - show.struck) * 2.4, lift = 0.085; this.aimed = angle; this.cue.position.set(x - Math.cos(angle) * back, 1 + back * lift, y - Math.sin(angle) * back); if (a) { const sx = -Math.sin(angle), sy = Math.cos(angle); this.cue.position.x += sx * a.spin.side * 0.5; this.cue.position.z += sy * a.spin.side * 0.5; this.cue.position.y += a.spin.top * 0.5; } this.cue.rotation.set(0, -angle, -lift); }
    const j = v.calm ? 0 : show.shake * 0.35, c = this.camera, was = c.position.x; c.position.x += Math.sin(v.time * 95) * j; c.updateMatrixWorld(); this.gl.info.reset(); this.lens.shoot(this.scene, c, v.calm ? 0 : v.time); c.position.x = was; c.updateMatrixWorld(); this.seen++;
  }
  private tune(raw: number) {
    if (!PINNED && this.seen > 2 && this.pace.hopeless(raw)) { this.onLost(); return; }
    if (PINNED || raw > 1.5 || this.seen < 14) return; const last = this.level >= LEVELS.length - 1; this.slow = clamp(this.slow + (raw > (last ? 1 / 15 : 1 / 42) ? Math.min(raw, 0.5) : -raw * 1.2), 0, 9); if (this.slow < (last ? 3 : 1.5)) return;
    if (last) { this.slow = 0; this.onLost(); return; } // still far too slow: the drawn table
    this.slow = 0; this.seen = 4; this.level++; const L = LEVELS[this.level]; this.dpr = 0; this.lens.fancy = L.fancy; if (this.sun.shadow.mapSize.x !== L.sun) { this.sun.shadow.mapSize.setScalar(L.sun); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
  }
  info() { return { level: this.level, calls: this.gl.info.render.calls, triangles: this.gl.info.render.triangles, angle: this.aimed }; }
  dispose() { this.gone = true; this.lens.dispose(); this.env?.dispose(); this.skins.forEach(t => t.dispose()); this.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach(q => q.dispose()); } }); this.gl.dispose(); this.gl.forceContextLoss(); }
}
