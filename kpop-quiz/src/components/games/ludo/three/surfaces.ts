// Wood grain, glaze, fine bumps and the sky, painted by the graphics chip when the game opens.
// Nothing to download, and as sharp as the screen needs.
import * as THREE from 'three';

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/* Noise that repeats every r, so the pictures can be laid side by side. */
float noise(vec2 p, vec2 r) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 a = mod(i, r), b = mod(i + 1.0, r); return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y); }
float noise(vec2 p, float r) { return noise(p, vec2(r)); }
float fbm(vec2 p, vec2 r) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p, r); p *= 2.0; r *= 2.0; a *= 0.5; } return s; }
float fbm(vec2 p, float r) { return fbm(p, vec2(r)); }
`;
const PAINT: Record<string, { height: string; color: string; strength: number }> = {
  /* Velvet and wool: a weave of tiny tufts. */
  bumps: { height: 'return fbm(p * 24.0, 24.0) * 0.7 + 0.5 * sin(p.x * 6.2831 * 22.0 + 3.0 * noise(p * 11.0, 11.0)) * sin(p.y * 6.2831 * 22.0 + 3.0 * noise(p * 11.0 + 5.0, 11.0));', color: 'return vec4(1.0);', strength: 0.55 },
  /* Earth, sand, bark and leaves: grains of every size. */
  soil: { height: 'return clamp(fbm(p * 9.0, 9.0) * 0.75 + fbm(p * 40.0 + 3.0, 40.0) * 0.45 - 0.08, 0.0, 1.0);', color: 'return vec4(1.0);', strength: 0.9 },
  /* Long planks of walnut with rings and pores. */
  wood: { height: `float plank = floor(p.x * 4.0), edge = min(fract(p.x * 4.0), 1.0 - fract(p.x * 4.0)); vec2 q = vec2(p.x * 4.0, p.y + hash(vec2(plank, 7.0)));
      float grain = fbm(vec2(q.x * 12.0, q.y * 3.0), vec2(48.0, 3.0)), pores = smoothstep(0.62, 0.8, noise(vec2(p.x * 420.0, p.y * 22.0), vec2(420.0, 22.0)));
      return grain * 0.35 - pores * 0.22 - smoothstep(0.02, 0.0, edge) * 1.6;`,
    color: `float plank = floor(p.x * 4.0), edge = min(fract(p.x * 4.0), 1.0 - fract(p.x * 4.0)); vec2 q = vec2(p.x * 4.0, p.y + hash(vec2(plank, 7.0)));
      float bend = fbm(vec2(q.x * 2.0, q.y * 2.0), vec2(8.0, 2.0)), rings = 0.5 + 0.5 * sin((q.x * 3.0 + bend * 5.0 + hash(vec2(plank, 3.0)) * 9.0) * 6.2831), streak = fbm(vec2(p.x * 64.0, p.y * 4.0), vec2(64.0, 4.0)), pores = smoothstep(0.62, 0.8, noise(vec2(p.x * 420.0, p.y * 22.0), vec2(420.0, 22.0)));
      vec3 c = mix(vec3(0.20, 0.095, 0.055), vec3(0.44, 0.235, 0.13), rings * 0.55 + streak * 0.55); c *= 0.78 + 0.44 * hash(vec2(plank, 1.0)); c *= 1.0 - pores * 0.22; c *= mix(0.25, 1.0, smoothstep(0.0, 0.016, edge));
      return vec4(c, 0.34 + pores * 0.3 + (1.0 - rings) * 0.08);`, strength: 1.1 },
  /* Light cherry for the frame, no planks. */
  cherry: { height: 'return fbm(vec2(p.x * 32.0, p.y * 4.0), vec2(32.0, 4.0)) * 0.4 - smoothstep(0.64, 0.8, noise(vec2(p.x * 360.0, p.y * 20.0), vec2(360.0, 20.0))) * 0.3;',
    color: `float bend = fbm(vec2(p.x * 4.0, p.y * 2.0), vec2(4.0, 2.0)), rings = 0.5 + 0.5 * sin((p.x * 7.0 + bend * 4.0) * 6.2831), streak = fbm(vec2(p.x * 48.0, p.y * 4.0), vec2(48.0, 4.0));
      return vec4(mix(vec3(0.55, 0.27, 0.12), vec3(0.86, 0.52, 0.27), rings * 0.5 + streak * 0.6), 0.26 + streak * 0.14);`, strength: 0.7 },
  /* Glaze: almost flat, softly uneven, with a few tiny pits. */
  glaze: { height: 'return fbm(p * 5.0, 5.0) * 0.9 - smoothstep(0.86, 0.93, noise(p * 46.0, 46.0)) * 0.35;', color: 'float s = fbm(p * 7.0, 7.0); return vec4(vec3(0.93 + 0.1 * s) - smoothstep(0.88, 0.94, noise(p * 46.0, 46.0)) * 0.12, 0.12 + 0.12 * s);', strength: 0.35 },
};
export type Surface = 'bumps' | 'soil' | 'wood' | 'cherry' | 'glaze';
/** Paints a surface: `map` holds colour + roughness, `normal` its bumps and how high they are. */
export function paint(gl: THREE.WebGLRenderer, kind: Surface, size: number): { map: THREE.Texture; normal: THREE.Texture } {
  const P = PAINT[kind], scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const make = (body: string) => {
    const t = new THREE.WebGLRenderTarget(size, size, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    t.texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 vUv; ${NOISE} float height(vec2 p) { ${P.height} } vec4 color(vec2 p) { ${P.color} } void main() { ${body} }`, depthTest: false });
    quad.material = m; const was = gl.getRenderTarget(); gl.setRenderTarget(t); gl.render(scene, camera); gl.setRenderTarget(was); m.dispose(); return t.texture;
  };
  const e = `${(1 / size).toFixed(7)}`, k = (P.strength * size * 0.004).toFixed(4);
  const normal = make(`vec2 e = vec2(${e}, 0.0); float a = height(vUv + e.xy) - height(vUv - e.xy), b = height(vUv + e.yx) - height(vUv - e.yx); gl_FragColor = vec4(normalize(vec3(-a * ${k} * 4.0, -b * ${k} * 4.0, 1.0)) * 0.5 + 0.5, clamp(height(vUv), 0.0, 1.0));`);
  const map = make('gl_FragColor = color(vUv);');
  quad.geometry.dispose();
  return { map, normal };
}
/** An evening room for reflections: a warm window, a cool one, a lamp over the table. Returned ready for the materials. */
export function room(gl: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene(), box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, power: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) })); m.position.set(x, y, z); scene.add(m); };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vP; void main() { float h = vP.y * 0.5 + 0.5; vec3 c = mix(vec3(0.20, 0.10, 0.09), vec3(0.62, 0.56, 0.86), smoothstep(0.25, 0.6, h)); c = mix(c, vec3(0.95, 0.96, 1.15), smoothstep(0.6, 1.0, h)); gl_FragColor = vec4(c, 1.0); }' }));
  scene.add(sky);
  box(7, 6, 0.2, -11, 11, 9, '#fff0d2', 9); box(0.2, 7, 6, 14, 8, -2, '#cfe2ff', 5); box(6, 0.2, 6, 2, 17, 0, '#ffffff', 3.4); box(9, 3, 0.2, 2, 7, -15, '#ffd6ea', 2.4);
  const pm = new THREE.PMREMGenerator(gl), t = pm.fromScene(scene, 0.015).texture; pm.dispose();
  scene.traverse(o => { const q = o as THREE.Mesh; if (q.isMesh) { q.geometry.dispose(); (q.material as THREE.Material).dispose(); } });
  return t;
}
