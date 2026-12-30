// Everything on the 3D table that stays where it is: walnut table, cherry frame, glazed tiles, the four
// lands, the grass and the smoke of the volcano. World: one square = 1, x to the right, z down the
// board, y up; y = 0 is the top of the tiles. The table top lies at TABLE.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SAFE } from '../../ludoLogic';
import { LANDS, PATH, placeOf } from '../ludoArt';
import { PAD_TOP, clamp01, flat, levelled, meadow, noise } from './hills';
import { dressed } from './models';
import type { Shared } from './models';
import type { Surface } from './surfaces';

export const TABLE = -0.62;
export const MIDS: [number, number][] = [[3, 3], [12, 3], [12, 12], [3, 12]];
export const LAND_MODELS = ['snow', 'beach', 'volcano', 'meadow'] as const;
export type Pictures = Record<Surface, { map: THREE.Texture; normal: THREE.Texture }>;
export type Models = Record<string, THREE.BufferGeometry>;

/** A material for what lies flat on the table: a painted surface, seen in world places, with the worked-out light of the board on it. */
export function laid(o: { shared: Shared; light: THREE.Texture; look: { map: THREE.Texture; normal: THREE.Texture }; scale: number; bump: number; way?: 'x' | 'z' | 'frame'; rough?: number; metal?: number; color?: THREE.ColorRepresentation; coat?: number; own?: boolean; key: string }) {
  const m = o.coat ? new THREE.MeshPhysicalMaterial({ clearcoat: o.coat, clearcoatRoughness: 0.08 }) : new THREE.MeshStandardMaterial();
  m.color.set(o.color ?? '#fff'); m.metalness = o.metal ?? 0; m.roughness = 1;
  m.customProgramCacheKey = () => `laid/${o.key}`;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLook: { value: o.look.map }, uBumps: { value: o.look.normal }, uLight: { value: o.light }, uArea: o.shared.area });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace; varying vec3 vUp;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vPlace = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz; vUp = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
      #else
        vPlace = (modelMatrix * vec4(position, 1.0)).xyz; vUp = mat3(modelMatrix) * normal;
      #endif`);
    const way = o.way === 'x' ? 'g = vPlace.zx;' : o.way === 'frame' ? 'g = abs(vPlace.x - 7.5) > abs(vPlace.z - 7.5) ? vPlace.xz : vPlace.zx + vec2(3.7, 1.3); T = abs(vPlace.x - 7.5) > abs(vPlace.z - 7.5) ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);' : 'g = vPlace.xz;';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPlace; varying vec3 vUp; uniform sampler2D uLook, uBumps, uLight; uniform vec4 uArea; vec4 gLook; vec3 gDent; vec3 gLit;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 g; vec3 T = ${o.way === 'x' ? 'vec3(0.0, 0.0, 1.0)' : 'vec3(1.0, 0.0, 0.0)'}; ${way} vec3 B = vec3(T.z, 0.0, T.x);
        ${o.own ? 'g += floor(vPlace.xz) * vec2(0.37, 0.61); ' : ''}g *= ${o.scale.toFixed(4)}; gLook = texture2D(uLook, g); gLook.rgb = pow(gLook.rgb, vec3(2.0)); vec2 n = (texture2D(uBumps, g).xy - 0.5) * ${o.bump.toFixed(2)}; gDent = T * n.x + B * n.y;
        ${o.way === 'frame' ? 'float seam = abs(abs(vPlace.x - 7.5) - abs(vPlace.z - 7.5)); gLook.rgb *= mix(0.45, 1.0, smoothstep(0.0, 0.035, seam));' : ''}
        gLit = texture2D(uLight, (vPlace.xz - uArea.xy) / uArea.zw).rgb; gLit *= gLit; vec2 far = abs(vPlace.xz - 7.5); gLit = mix(gLit, vec3(1.0), smoothstep(8.6, 10.2, max(far.x, far.y)));
        diffuseColor.rgb *= gLook.rgb; }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = ${o.rough !== undefined ? `${o.rough.toFixed(3)} * (0.6 + gLook.a * 2.0)` : 'gLook.a'};`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(normalize(vUp) + gDent), 0.0)).xyz);')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= gLit * 1.12;
      { float shade = dot(gLit, vec3(0.3333)); reflectedLight.indirectSpecular *= clamp(shade * 1.25, 0.0, 1.0);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= clamp(shade * 1.25, 0.0, 1.0);
        #endif
      }`);
  };
  return m;
}

// ── shapes ──
function roundSquare(h: number, r: number, to: THREE.Shape | THREE.Path = new THREE.Shape()) {
  to.moveTo(-h + r, -h); to.lineTo(h - r, -h); to.absarc(h - r, -h + r, r, -Math.PI / 2, 0, false); to.lineTo(h, h - r); to.absarc(h - r, h - r, r, 0, Math.PI / 2, false); to.lineTo(-h + r, h); to.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI, false); to.lineTo(-h, -h + r); to.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false); return to;
}
/** Lays a shape drawn on paper flat on the board, `up` = how high its top is. */
const lay = (g: THREE.BufferGeometry, up: number) => { g.computeBoundingBox(); g.translate(0, 0, -g.boundingBox!.max.z); g.rotateX(-Math.PI / 2); g.translate(0, up, 0); return g; };
const ringOf = (out: number, inn: number, r: number, inner: number, deep: number, bevel: number, up: number) => { const s = roundSquare(out - bevel, r) as THREE.Shape; s.holes.push(roundSquare(inn + bevel, inner, new THREE.Path()) as THREE.Path); return lay(new THREE.ExtrudeGeometry(s, { depth: deep, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 14 }), up); };
const starShape = (R: number, r: number) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; };
const arrowShape = () => { const s = new THREE.Shape(); ([[-0.26, -0.085], [0.02, -0.085], [0.02, -0.24], [0.3, 0], [0.02, 0.24], [0.02, 0.085], [-0.26, 0.085]] as const).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };

// ── things that move by themselves, as lines of shader for the lands (see `paint` and `glow` in models.ts) ──
const SHORE = 'float shore = vOwn.z - 1.70 + 0.16 * sin(vOwn.x * 1.7 + 1.0);';
const LIVE: Record<(typeof LAND_MODELS)[number], { paint?: string; glow?: string }> = {
  snow: { glow: `if (vMat.a > 0.5 && vTint.b > 0.9 && vTint.r > 0.8) { vec2 cell = floor(vOwn.xz * 46.0 + vOwn.y * 31.0); float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453); totalEmissiveRadiance += vec3(0.8, 0.95, 1.2) * step(0.975, h) * pow(max(0.0, sin(uTime * 1.3 + h * 900.0)), 12.0) * 1.6; }` },
  beach: { paint: `if (vMat.r < 0.06 && vOwn.y < 0.11) { ${SHORE}
      vec2 p = vOwn.xz * 0.55; vec2 w = texture2D(uBumps, p + uTime * vec2(0.02, 0.031)).xy + texture2D(uBumps, p * 1.7 - uTime * vec2(0.027, 0.014)).xy - 1.0; gOwn = normalize(ownN + vec3(w.x, 0.0, w.y) * 1.15);
      float edge = 0.05 + 0.035 * sin(uTime * 0.9 + vOwn.x * 2.1), foam = smoothstep(edge + 0.05, edge, shore) + smoothstep(0.9, 1.0, sin(shore * 10.0 - uTime * 0.9 + w.x * 5.0)) * exp(-shore * 2.2) * 0.75;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 1.0, 1.0), clamp(foam, 0.0, 1.0)); }` },
  volcano: { glow: `if (vTint.a > 0.5) { vec2 p = vOwn.xz * 0.42 + vec2(-uTime * 0.012, vOwn.y * 0.5 + uTime * 0.018); float crust = smoothstep(0.42, 0.62, texture2D(uBumps, p).a * 0.7 + texture2D(uBumps, p * 2.3 + 0.3).a * 0.45);
        diffuseColor.rgb *= mix(1.0, 0.25, crust); totalEmissiveRadiance *= mix(2.1, 0.12, crust) * (0.92 + 0.08 * sin(uTime * 2.3 + vOwn.x * 3.0)); }
      else { float far = abs(vOwn.z - 2.15 - 0.18 * sin(vOwn.x * 2.2)) - 0.36; totalEmissiveRadiance += diffuseColor.rgb * vec3(1.6, 0.42, 0.08) * exp(-max(0.0, far) * 5.0) * smoothstep(0.7, 0.0, vOwn.y) * (0.9 + 0.1 * sin(uTime * 2.1)); }` },
  meadow: {},
};

/** Blades of grass that move in the wind. They stand on the sculpted ground and leave the waiting places free. */
function grass(shared: Shared, many: number) {
  const g = new THREE.BufferGeometry(), v: number[] = [], b = 0.016;
  for (const [y, w] of [[0, 1], [0.4, 0.8], [0.75, 0.5]]) v.push(-b * w, y, 0, b * w, y, 0); v.push(0, 1, 0);
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(v.flatMap((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.65 }), mesh = new THREE.InstancedMesh(g, m, many), at = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), H = levelled(meadow);
  m.onBeforeCompile = s => {
    s.uniforms.uTime = shared.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying float vHigh;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vHigh = position.y; vec3 w = instanceMatrix[3].xyz; float k = position.y * position.y; float gust = sin(uTime * 1.6 + w.x * 1.7 + w.z * 0.9) * 0.5 + sin(uTime * 2.9 + w.x * 4.1) * 0.22 + 0.5; transformed.z += k * 0.055 * gust / max(0.04, length(instanceMatrix[2].xyz)); transformed.y -= k * 0.08 * gust; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.42, 1.18, vHigh);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);');
  };
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  let n = 0;
  for (let i = 0; i < many * 6 && n < many; i++) {
    const x = (r() - 0.5) * 5.1, z = (r() - 0.5) * 5.1; if (flat(x, z) < 0.75 || Math.hypot(Math.max(0, Math.abs(x) - 2.1), Math.max(0, Math.abs(z) - 2.1)) > 0.45 || noise(x * 1.9 + 4, z * 1.9) < 0.34 + r() * 0.22) continue;
    const tall = 0.1 + r() * 0.13, wide = 0.8 + r() * 0.7; q.setFromAxisAngle(up, r() * 6.3);
    mesh.setMatrixAt(n, at.compose(new THREE.Vector3(x, H(x, z) - 0.01, z), q, new THREE.Vector3(wide, tall, 1))); mesh.setColorAt(n, c.set('#5cb83f').lerp(new THREE.Color('#b4ea62'), clamp01(noise(x * 3, z * 3) * 0.8 + r() * 0.3))); n++;
  }
  mesh.count = n; mesh.receiveShadow = true;
  return mesh;
}

/** Smoke over the volcano: the ray is followed through the cloud step by step, as light through real smoke. */
export function smoke(shared: Shared, soil: THREE.Texture) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.FrontSide,
    uniforms: { uTime: shared.time, uSoil: { value: soil }, uEye: { value: new THREE.Vector3() }, uSteps: { value: 20 } },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uTime, uSteps; uniform sampler2D uSoil; uniform vec3 uEye;
      float thick(vec3 p) { float h = p.y + 1.0; vec2 mid = vec2(0.10 * h * h + 0.09 * sin(h * 2.6 - uTime * 0.8), -0.05 * h * h + 0.07 * cos(h * 2.1 - uTime * 0.6)); float r = length(p.xz - mid), wide = 0.15 + 0.27 * h;
        float f = texture2D(uSoil, vec2(p.x + p.z * 0.6, h * 0.55 - uTime * 0.13) * 0.33).a * 0.65 + texture2D(uSoil, vec2(p.z - p.x * 0.4 + 0.4, h * 0.8 - uTime * 0.2) * 0.62).a * 0.5;
        return smoothstep(wide, wide * 0.15, r + (0.62 - f) * 0.34 * h) * smoothstep(0.0, 0.16, h) * smoothstep(2.0, 0.9, h); }
      void main() { vec3 d = normalize(vP - uEye), lo = (vec3(-1.0) - uEye) / d, hi = (vec3(1.0) - uEye) / d, b = max(lo, hi); float far = min(b.x, min(b.y, b.z)), near = length(vP - uEye), st = (far - near) / uSteps;
        float t = near + st * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), clear = 1.0; vec3 c = vec3(0.0);
        for (float i = 0.0; i < 32.0; i++) { if (i >= uSteps || clear < 0.03) break; vec3 p = uEye + d * t; float k = thick(p); if (k > 0.01) { float shade = exp(-thick(p + vec3(-0.16, 0.2, 0.14)) * 1.7), h = p.y + 1.0, a = 1.0 - exp(-k * st * 8.5); vec3 lit = mix(vec3(0.17, 0.12, 0.17), vec3(0.98, 0.90, 0.84), shade) + vec3(2.4, 0.7, 0.14) * exp(-h * 6.5); c += lit * a * clear; clear *= 1.0 - a; } t += st; }
        gl_FragColor = vec4(c, 1.0 - clear); }` });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), m); mesh.position.set(12 - 1.66, 2.08, 12 - 1.62); mesh.scale.set(1.05, 1.05, 1.05); mesh.renderOrder = 5;
  const inv = new THREE.Matrix4();
  mesh.onBeforeRender = (_r, _s, cam) => { m.uniforms.uEye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv.copy(mesh.matrixWorld).invert()); m.uniformsNeedUpdate = true; };
  return mesh;
}

export interface BoardParts { group: THREE.Group; smoke: THREE.Mesh; grass: THREE.InstancedMesh; pads(pieces: number): void }
export function buildBoard(shared: Shared, P: Pictures, light: THREE.Texture, G: Models): BoardParts {
  const group = new THREE.Group(), add = <T extends THREE.Object3D>(o: T, cast = false, get = true) => { o.traverse(q => { q.castShadow = cast; q.receiveShadow = get; }); group.add(o); return o; };
  const gold = laid({ shared, light, look: P.glaze, scale: 0.7, bump: 0.25, metal: 1, rough: 0.2, color: '#ffbe45', key: 'gold' });
  // Table, frame and the plaster under the tiles.
  const table = add(new THREE.Mesh(new THREE.PlaneGeometry(240, 240), laid({ shared, light, look: P.wood, scale: 1 / 9, bump: 0.6, way: 'x', color: '#fff', key: 'table' }))); table.rotation.x = -Math.PI / 2; table.position.set(7.5, TABLE, 7.5);
  const frame = add(new THREE.Mesh(ringOf(7.98, 7.56, 1.0, 0.8, 0.58, 0.09, 0.12), laid({ shared, light, look: P.cherry, scale: 1 / 5, bump: 0.5, way: 'frame', coat: 0.7, key: 'frame' })), true); frame.position.set(7.5, 0, 7.5);
  const line = add(new THREE.Mesh(ringOf(7.8, 7.745, 0.95, 0.91, 0.05, 0.012, 0.132), gold)); line.position.set(7.5, 0, 7.5);
  const base = add(new THREE.Mesh(new THREE.ShapeGeometry(roundSquare(7.68, 0.95) as THREE.Shape, 10), laid({ shared, light, look: P.glaze, scale: 0.4, bump: 0.8, rough: 0.8, color: '#c9ab84', key: 'base' }))); base.rotation.x = -Math.PI / 2; base.position.set(7.5, -0.12, 7.5);
  // Glazed tiles: cream on the way round, the colour of a land on its start and on its way home.
  const spots: { x: number; z: number; land: number }[] = PATH.map(([x, z], i) => ({ x, z, land: i % 13 === 0 ? i / 13 : -1 }));
  for (let n = 0; n < 4; n++) for (let k = 51; k <= 55; k++) { const [x, z] = placeOf(n, k, 0, 2); spots.push({ x, z, land: n }); }
  const tiles = add(new THREE.InstancedMesh(new RoundedBoxGeometry(0.93, 0.24, 0.93, 4, 0.075), laid({ shared, light, look: P.glaze, scale: 0.5, bump: 0.4, rough: 0.16, own: true, key: 'tile' }), spots.length), true);
  const at = new THREE.Matrix4(), c = new THREE.Color();
  spots.forEach((s, i) => { const h = Math.sin(i * 78.2) * 43758.5, w = h - Math.floor(h); tiles.setMatrixAt(i, at.makeRotationFromEuler(new THREE.Euler((w - 0.5) * 0.012, 0, (0.5 - ((w * 7) % 1)) * 0.012)).setPosition(s.x + 0.5, -0.12, s.z + 0.5)); tiles.setColorAt(i, s.land < 0 ? c.set('#fff3dc').multiplyScalar(0.93 + w * 0.07) : c.set(LANDS[s.land].color).multiplyScalar(0.94 + w * 0.08)); });
  // Stars on the safe squares, arrows where the pieces come out.
  const safe = SAFE.filter(s => s % 13), stars = add(new THREE.InstancedMesh(lay(new THREE.ExtrudeGeometry(starShape(0.29, 0.135), { depth: 0.02, bevelSize: 0.028, bevelThickness: 0.02, bevelSegments: 3 }), 0.026), gold, safe.length), true);
  safe.forEach((s, i) => stars.setMatrixAt(i, at.makeTranslation(PATH[s][0] + 0.5, 0, PATH[s][1] + 0.5)));
  const arrows = add(new THREE.InstancedMesh(lay(new THREE.ExtrudeGeometry(arrowShape(), { depth: 0.02, bevelSize: 0.024, bevelThickness: 0.02, bevelSegments: 3 }), 0.026), laid({ shared, light, look: P.glaze, scale: 0.7, bump: 0.2, rough: 0.14, color: '#fffaf0', key: 'arrow' }), 4), true);
  for (let n = 0; n < 4; n++) { const a = PATH[n * 13], b = PATH[n * 13 + 1]; arrows.setMatrixAt(n, at.makeRotationY(Math.atan2(-(b[1] - a[1]), b[0] - a[0])).setPosition(a[0] + 0.5, 0, a[1] + 0.5)); }
  // The lands, home and the waiting places.
  LAND_MODELS.forEach((name, n) => { const q = add(new THREE.Mesh(G[name], dressed({ shared, bumps: P.soil.normal, bump: 1.5, bumpScale: 0.62, grit: 0.55, ...LIVE[name], key: name })), true); q.position.set(MIDS[n][0], 0, MIDS[n][1]); });
  const home = add(new THREE.Mesh(G.home, dressed({ shared, bump: 0.2, clearcoat: 0.5, key: 'home' })), true); home.position.set(7.5, 0, 7.5);
  const pads = add(new THREE.InstancedMesh(G.pad, dressed({ shared, bump: 0.15, clearcoat: 0.4, key: 'pad' }), 16)), coat = new THREE.InstancedBufferAttribute(new Float32Array(64), 4); pads.geometry = G.pad.clone(); pads.geometry.setAttribute('aCoat', coat); pads.frustumCulled = false;
  const blades = grass(shared, 3400); blades.position.set(3, 0, 12); group.add(blades);
  const cloud = smoke(shared, P.soil.normal); group.add(cloud);
  return { group, smoke: cloud, grass: blades, pads: pieces => {
    pads.count = pieces * 4;
    for (let n = 0; n < 4; n++) for (let k = 0; k < pieces; k++) { const [x, z] = placeOf(n, -1, k, pieces), i = n * pieces + k; pads.setMatrixAt(i, at.makeTranslation(x + 0.5, PAD_TOP - 0.13, z + 0.5)); c.set(LANDS[n].color); coat.setXYZW(i, c.r, c.g, c.b, 1); }
    pads.instanceMatrix.needsUpdate = coat.needsUpdate = true;
  } };
}
