// Reads the sculpted models of scripts/buildLudoModels.ts and dresses them.
//
// Every point carries its colour (a = glow), the light that reaches it (worked out when it was
// sculpted: soft corners and the colours that bounce off its neighbours) and its material:
// roughness, metal, coat (takes the player's colour) and grain (how strong the fine bumps are).
import * as THREE from 'three';

export function readModel(buf: ArrayBuffer): THREE.BufferGeometry {
  const v = new DataView(buf);
  if (v.getUint32(0, true) !== 0x4f44554c) throw new Error('not a Ludo model');
  const n = v.getUint32(4, true), corners = v.getUint32(8, true), lo = [0, 1, 2].map(i => v.getFloat32(12 + i * 4, true)), size = [0, 1, 2].map(i => v.getFloat32(24 + i * 4, true));
  let at = 36;
  const packed = new Uint16Array(buf, at, n * 4); at += n * 8;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = lo[k] + (packed[i * 4 + k] / 65535) * size[k];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, at, n * 4), 4, true)); at += n * 4;
  for (const name of ['aTint', 'aLight', 'aMat']) { g.setAttribute(name, new THREE.BufferAttribute(new Uint8Array(buf, at, n * 4), 4, true)); at += n * 4; }
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(buf, at, corners) : new Uint16Array(buf, at, corners), 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
export async function loadModels<T extends string>(names: readonly T[], folder = 'ludo'): Promise<Record<T, THREE.BufferGeometry>> {
  const all = await Promise.all(names.map(async n => {
    const r = await fetch(`/models/${folder}/${n}.bin`);
    if (!r.ok) throw new Error(`${n}: ${r.status}`);
    // Zipped; a browser that can't unzip gets the drawn board (Safari can since 16.4).
    return [n, readModel(await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())] as const;
  }));
  return Object.fromEntries(all) as Record<T, THREE.BufferGeometry>;
}

/** What all dressed materials share. `ground` is a small blurred picture of the lit board: whatever stands on it is lit from below by it. */
export interface Shared { time: { value: number }; bumps: { value: THREE.Texture | null }; ground: { value: THREE.Texture | null }; area: { value: THREE.Vector4 } }
export const newShared = (): Shared => ({ time: { value: 0 }, bumps: { value: null }, ground: { value: null }, area: { value: new THREE.Vector4(-3, -3, 21, 21) } });

/** The head of a figure turns on its neck: aHead = left/right and up/down. */
const HEADS = `
attribute vec2 aHead;
vec3 headTurn(vec3 v, float k, float pivot) { v.y -= pivot; float a = aHead.x * k, b = aHead.y * k; v.yz = vec2(cos(b) * v.y - sin(b) * v.z, sin(b) * v.y + cos(b) * v.z); v.xz = vec2(cos(a) * v.x + sin(a) * v.z, cos(a) * v.z - sin(a) * v.x); v.y += pivot; return v; }
float headPart(vec3 v) { return smoothstep(0.6, 0.72, v.y) * smoothstep(-0.5, -0.3, v.z); }
`;
/** The shadow of a figure that is posed. */
export function poseShadow(pose: NonNullable<Dress['pose']>) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, pose.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aLight;\n${pose.code}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = pose(transformed, position, floor(aLight.a * 255.0 + 0.5), 1.0);'); };
  return m;
}
/** The same turn for the shadow it throws. */
export function headShadow() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEADS}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = headTurn(transformed, headPart(position), 0.66);'); };
  return m;
}
const VERT_HEAD = `
attribute vec4 aTint; attribute vec4 aLight; attribute vec4 aMat;
varying vec4 vTint; varying vec3 vLight; varying vec4 vMat; varying vec3 vPlace; varying vec3 vOwn; varying vec3 vOwnN;
varying vec3 vCoat; uniform vec3 uCoat;
#ifdef USE_INSTANCING
attribute vec4 aCoat;
#endif
`;
const FRAG_HEAD = `
varying vec4 vTint; varying vec3 vLight; varying vec4 vMat; varying vec3 vPlace; varying vec3 vOwn; varying vec3 vOwnN;
varying vec3 vCoat;
uniform sampler2D uBumps, uGround; uniform vec4 uArea; uniform float uTime, uBump, uBounce;
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 gOwn; float gGrit;
/* The same fine bumps from three sides, so nothing stretches. gGrit = how high they are here. */
vec3 bumpy(vec3 n, vec3 p, float k) {
  vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z;
  vec4 a = texture2D(uBumps, p.zy) - 0.5, b = texture2D(uBumps, p.xz) - 0.5, c = texture2D(uBumps, p.xy) - 0.5;
  gGrit = a.w * w.x + b.w * w.y + c.w * w.z;
  return normalize(n + k * (vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c.x, c.y, 0.0) * w.z));
}
`;
export interface Dress { shared: Shared; bump?: number; bumpScale?: number; bounce?: number; clearcoat?: number; coat?: THREE.Color; sheen?: number; /** Other bumps than the shared ones, and how much they darken and lighten the colour. */ bumps?: THREE.Texture; grit?: number;
  /** Figures: the head can turn (needs an aHead attribute). */ heads?: boolean;
  /** Figures whose parts carry tags (Part.tag): shader code with `vec3 pose(vec3 v, vec3 at, float tag, float place)`, which moves a point (place = 1) or turns a direction (0). The tag is `vTag` in `paint` and `glow`. */ pose?: { code: string; uniforms: Record<string, { value: unknown }> };
  /** Lines of shader for things that move: change `diffuseColor`, `gOwn` (which way the surface looks, on the model) or add to `totalEmissiveRadiance`. */ paint?: string; glow?: string; key?: string }
const kindOf = (v: unknown) => (typeof v === 'number' ? 'float' : v instanceof THREE.Vector4 ? 'vec4' : v instanceof THREE.Vector2 ? 'vec2' : 'vec3');
/** One material for everything that was sculpted; what it looks like comes from the model itself. */
export function dressed(o: Dress): THREE.MeshStandardMaterial {
  const m = o.clearcoat ? new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: o.clearcoat, clearcoatRoughness: 0.12 }) : new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 });
  const coat = { value: o.coat ?? new THREE.Color('#fff') };
  m.userData.coat = coat.value; // change it with .set()
  m.customProgramCacheKey = () => `ludo/${o.key ?? ''}/${o.sheen ?? 0}/${o.bounce ?? 0}`;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uBumps: o.bumps ? { value: o.bumps } : o.shared.bumps, uGround: o.shared.ground, uArea: o.shared.area, uTime: o.shared.time, uCoat: coat, uBump: { value: o.bump ?? 0.5 }, uBounce: { value: o.bounce ?? 0 }, ...o.pose?.uniforms });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vTint = aTint; vLight = aLight.rgb * aLight.rgb; vMat = aMat; vOwn = position; vOwnN = normal.xyz;
      #ifdef USE_INSTANCING
        vCoat = aCoat.rgb; vPlace = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
      #else
        vCoat = uCoat; vPlace = (modelMatrix * vec4(position, 1.0)).xyz;
      #endif`);
    if (o.heads) s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEADS}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = headTurn(objectNormal, headPart(position), 0.0);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = headTurn(transformed, headPart(position), 0.66);');
    if (o.pose) s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying float vTag;\n${o.pose.code}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvTag = floor(aLight.a * 255.0 + 0.5); objectNormal = pose(objectNormal, position, vTag, 0.0);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = pose(transformed, position, vTag, 1.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${o.pose ? `varying float vTag;\n${Object.entries(o.pose.uniforms).map(([k, v]) => `uniform ${kindOf(v.value)} ${k};`).join('\n')}\n` : ''}${FRAG_HEAD}`)
      .replace('#include <color_fragment>', `
      diffuseColor.rgb = toLinear(vTint.rgb) * mix(vec3(1.0), vCoat, vMat.b);
      vec3 ownN = normalize(vOwnN); gOwn = bumpy(ownN, vOwn * ${(o.bumpScale ?? 2.6).toFixed(2)}, uBump * vMat.a);
      ${o.grit ? `diffuseColor.rgb *= 1.0 + gGrit * vMat.a * ${o.grit.toFixed(2)};` : ''}
      ${o.paint ?? ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMat.r;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.g;')
      .replace('#include <normal_fragment_maps>', `
      { vec3 own = gOwn, was = ownN, up = normalize(normal);
        /* turn the change over to the way the model stands on the screen */
        vec3 t = normalize(cross(abs(was.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), was)), b = cross(was, t);
        vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), qx = dFdx(vOwn), qy = dFdy(vOwn);
        float tx = dot(qx, t), ty = dot(qy, t), bx = dot(qx, b), by = dot(qy, b), det = tx * by - ty * bx;
        if (abs(det) > 1e-12) { vec3 T = normalize((px * by - py * bx) * sign(det)), B = normalize((py * tx - px * ty) * sign(det)); normal = normalize(up * dot(own, was) + T * dot(own, t) + B * dot(own, b)); } }`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += toLinear(vTint.rgb) * mix(vec3(1.0), vCoat, vMat.b) * vTint.a * 2.2;\n${o.glow ?? ''}`)
      .replace('#include <aomap_fragment>', `
      reflectedLight.indirectDiffuse *= vLight * 1.12;
      { float shade = dot(vLight, vec3(0.333)); shade *= mix(1.0, 0.0, step(0.99, vMat.r)); /* roughest = ink: no shine at all */ reflectedLight.indirectSpecular *= clamp(pow(clamp(shade + 0.35 * step(vMat.r, 0.99), 0.0, 1.0), 2.0), 0.0, 1.0);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= clamp(shade * 1.25, 0.0, 1.0);
        #endif
        reflectedLight.directDiffuse *= mix(1.0, clamp(dot(vLight, vec3(0.333)) * 1.4, 0.0, 1.0), 0.45); }
      ${o.bounce ? `
      { /* light from the board below, in the board's own colours */
        vec3 up = normalize(vec4(vec4(normal, 0.0) * viewMatrix).xyz); float below = clamp(0.5 - up.y * 0.62, 0.0, 1.0) * exp(-max(0.0, vPlace.y) * 1.25);
        reflectedLight.indirectDiffuse += BRDF_Lambert(diffuseColor.rgb) * texture2D(uGround, (vPlace.xz - uArea.xy) / uArea.zw).rgb * below * uBounce * (0.35 + 0.65 * vLight); }` : ''}
      ${o.sheen ? `
      { /* velvet: short hairs catch the light along the edge */
        float edge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6) * smoothstep(0.7, 0.86, vMat.r) * vMat.a * (1.0 - vMat.g);
        reflectedLight.indirectDiffuse += (diffuseColor.rgb * 0.6 + 0.4) * edge * ${o.sheen.toFixed(2)} * vLight; }` : ''}`);
  };
  return m;
}
