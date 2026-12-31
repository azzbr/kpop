// Neon City: six round islands in a harbour at night, with a whole city behind them.
import * as THREE from 'three';
import { Air, BOX, NOISE, Pile, at, beams, clear, many, paintSky, rnd, shine, stuff } from './kit';
import type { Realm, V3 } from './kit';
import { ISLES, SEA } from './view';
import type { Isle } from './view';

/** Towers: every window is worked out in the shader, so a tower is only a box. */
const tower = (cells: string, lit: string, edges: string) => `
  vec3 a = abs(N); float who = hash1(vI * 0.137 + 3.1); vec2 uv = a.x > 0.5 ? O.zy : O.xy, size = a.x > 0.5 ? vS.zy : vS.xy;
  col = mix(vec3(0.018, 0.02, 0.05), vec3(0.05, 0.035, 0.09), who); rough = 0.55;
  vec3 neon = fract(who * 7.7) < 0.4 ? vec3(1.0, 0.12, 0.5) : fract(who * 7.7) < 0.75 ? vec3(0.1, 0.8, 1.0) : vec3(0.6, 0.25, 1.0);
  if (a.y < 0.5) {
    vec2 cell = ${cells}, g = uv / cell + 100.0, c = floor(g), f = fract(g), w = fwidth(g); float h = hash1(vec3(c, who * 57.0 + a.x * 9.0)), row = hash1(vec3(c.y, who * 31.0, 4.0));
    float win = smoothstep(0.08, 0.16, f.x) * smoothstep(0.92, 0.84, f.x) * smoothstep(0.18, 0.26, f.y) * smoothstep(0.86, 0.78, f.y), far = smoothstep(0.22, 0.6, max(w.x, w.y)), on = ${lit}; win = mix(win, 0.5, far); on = mix(on, 0.3, far); h = mix(h, 0.5, far);
    vec3 tint = mix(vec3(1.0, 0.62, 0.3), mix(vec3(0.35, 0.75, 1.0), vec3(0.95, 0.4, 1.0), step(0.5, fract(who * 5.3))), step(0.45, fract(who * 13.7)));
    glow += win * on * mix(tint, vec3(1.0, 0.85, 0.7), 0.35) * (0.25 + 1.5 * pow(fract(h * 17.3), 2.0)); rough = mix(0.5, 0.12, win); col = mix(col, vec3(0.03, 0.04, 0.08), win);
    glow += neon * smoothstep(0.42, 0.18, size.x * 0.5 - abs(uv.x)) * step(0.72, fract(who * 3.9)) * ${edges}; glow += neon * smoothstep(0.9, 0.5, size.y * 0.5 - uv.y) * step(0.5, fract(who * 21.1)) * 2.0;
  } else glow += vec3(0.5, 0.2, 0.9) * smoothstep(0.7, 0.3, min(vS.x * 0.5 - abs(O.x), vS.z * 0.5 - abs(O.z))) * 0.5 * step(0.4, fract(who * 5.5));`;
const COLOR: Record<Isle, string> = { arcade: '#ff6a3d', puzzle: '#3d8bff', quiz: '#a26bff', party: '#ff3d94', create: '#2fe08a', me: '#ffb13d' };
const rgb = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`; };
const deck = (c: string) => `col = vec3(0.03, 0.032, 0.06); rough = 0.35; vec2 g = abs(fract(O.xz / 3.4) - 0.5); float seam = smoothstep(0.47, 0.49, max(g.x, g.y)); if (N.y > 0.5) { glow += ${c} * seam * 0.35; rough = 0.2 + 0.4 * fbm(O * 0.4); } else { float y = O.y; glow += ${c} * (smoothstep(0.5, 0.25, abs(y - 1.1)) * 3.2 + smoothstep(0.2, 0.05, abs(y + 1.2))); float w = step(0.55, hash1(floor(vec3(atan(O.z, O.x) * 40.0, y * 1.1, 2.0)))) * step(abs(y + 0.1), 0.45); glow += vec3(1.0, 0.7, 0.4) * w * 0.5; }`;
const SKY = `float y = d.y; c = mix(vec3(0.3, 0.07, 0.36), vec3(0.035, 0.03, 0.2), smoothstep(-0.02, 0.13, y)); c = mix(c, vec3(0.004, 0.008, 0.045), smoothstep(0.08, 0.42, y));
    vec3 q = vec3(d.xz / (abs(y) + 0.16), 1.0); float k = fbm(q * 1.15 + vec3(3.0, 0.0, 1.0)), k2 = fbm(q * 2.6 + k * 2.0); c += vec3(0.42, 0.13, 0.5) * smoothstep(0.42, 0.8, k) * smoothstep(0.5, 0.05, y) * 0.55 * (0.4 + k2); c *= 1.0 - 0.45 * smoothstep(0.45, 0.75, k2) * smoothstep(0.35, 0.0, y);
    vec3 m = normalize(vec3(0.235, 0.098, -1.0)); float md = dot(d, m), mr = acos(clamp(md, -1.0, 1.0)); c += vec3(0.5, 0.25, 0.6) * exp(-mr * 9.0) * 0.45; { vec3 l = (d - m * md) / 0.052; float crater = fbm(vec3(l.xy * 3.4 + l.z, 2.0)); c = mix(c, vec3(1.15, 0.86, 0.98) * (0.55 + 0.6 * smoothstep(0.35, 0.6, crater)), smoothstep(0.0525, 0.0505, mr)); }
    vec3 g = d * 210.0, id = floor(g); c += vec3(0.8, 0.85, 1.0) * step(0.9965, hash1(id)) * smoothstep(0.42, 0.0, length(fract(g) - 0.5)) * smoothstep(0.12, 0.35, y) * 2.4;`;

type Rnd = () => number;
/** Towers standing round a place: [x, y, z, w, h, d]. */
function towers(seed: number, n: number, place: (r: Rnd) => [number, number], high: (r: Rnd) => number, wide: [number, number] = [5, 10]) {
  const r = rnd(seed), l: number[][] = [];
  while (l.length < n * 2 && n-- > -40) { const [x, z] = place(r), h = high(r), w = wide[0] + r() * (wide[1] - wide[0]), d = wide[0] + r() * (wide[1] - wide[0]); l.push([x, h / 2, z, w, h, d]); if (h > 22 && r() > 0.35) { const k = 0.55 + r() * 0.2, t = h * (0.14 + r() * 0.25); l.push([x, h + t / 2, z, w * k, t, d * k]); } }
  return l;
}
const back = (a0: number, a1: number) => (r: Rnd): [number, number] => { const a = Math.PI * (1 + r()), q = a0 + r() * (a1 - a0); return [Math.cos(a) * q, Math.sin(a) * q * 0.9]; };

export function makeCity(gl: THREE.WebGLRenderer, o: { sky: number }): Realm {
  const s = new THREE.Scene(), air = new Air({ color: '#141446', glow: '#8b2f97', sun: [0.3, 0.02, -0.95], density: 0.00052, base: SEA, fall: 0.0032, low: 0.16 }), sky = paintSky(gl, SKY, o.sky); s.add(sky.dome); s.environment = sky.env; s.environmentIntensity = 0.7;
  const moon = new THREE.DirectionalLight('#b79bff', 1.1); moon.position.set(0.5, 0.5, -0.8); s.add(moon, new THREE.HemisphereLight('#6a62d8', '#1a1440', 0.55));
  const light = shine(air), metal = stuff(air, 'rough = 0.35; metal = 0.6;', { colors: true }), T1 = stuff(air, tower('mix(vec2(1.5, 2.1), vec2(3.4, 1.6), step(0.55, fract(who * 9.7)))', 'step(0.5 + 0.28 * step(row, 0.5), h)', '3.0'));
  const G = {} as Record<Isle, THREE.Group>, L = {} as Record<Isle, Pile>, D = {} as Record<Isle, Pile>, near: Record<Isle, number[][]> = { arcade: [], puzzle: [], quiz: [], party: [], create: [], me: [] };
  for (const i of ISLES) {
    const g = (G[i] = new THREE.Group()); L[i] = new Pile(); D[i] = new Pile(); s.add(g); const base = new THREE.Mesh(new THREE.CylinderGeometry(25, 23.5, 5, 80), stuff(air, deck(rgb(COLOR[i])))); base.position.y = -2.5; g.add(base);
  }
  const spin: { o: THREE.Object3D; f: (T: number) => void }[] = [], turn = (g: THREE.Group, i: Isle, f: (o: THREE.Group, T: number) => void) => { G[i].add(g); spin.push({ o: g, f: T => f(g, T) }); return g; }, group = (...c: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...c); return g; };

  { // Arcade Harbour: a big wheel of light, a coaster, lit halls.
    const l = L.arcade, w = new Pile(), hub = at(0, 0, 0); w.hoop(hub, 13.5, 0.34, '#ff5a2e', 3.4, 90).hoop(hub, 12, 0.16, '#ffd23f', 3, 90).hoop(hub, 5, 0.16, '#ff3d94', 3, 48);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; w.add(BOX, at(Math.cos(a) * 6.5, Math.sin(a) * 6.5, 0, 0, 0, a, [12, 0.11, 0.11]), i % 2 ? '#ff8a3d' : '#ff3d6a', 1.6); }
    const wheel = group(w.mesh(light)), cabins = many(new THREE.CapsuleGeometry(0.85, 0.7, 4, 10), shine(air), Array.from({ length: 20 }, () => [0, 0, 0, 1, 1, 1]), ['#ffd23f', '#39f0ff', '#ff4fa0'].map(c => new THREE.Color(c).multiplyScalar(1.7))); const cap = cabins.geometry; cap.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(cap.attributes.position.count * 3).fill(1), 3));
    const stand = group(wheel, cabins); stand.position.set(3, 17, 0); stand.rotation.y = -0.35; turn(stand, 'arcade', (_o, T) => { wheel.rotation.z = T * 0.12; for (let i = 0; i < 20; i++) { const a = T * 0.12 + (i / 20) * Math.PI * 2; cabins.setMatrixAt(i, at(Math.cos(a) * 13.5, Math.sin(a) * 13.5 - 1.2, 0.4)); } cabins.instanceMatrix.needsUpdate = true; });
    D.arcade.add(new THREE.CylinderGeometry(1.3, 1.3, 3, 20), at(3, 17, 0, -0.35, Math.PI / 2), '#20202e'); for (const x of [-1, 1]) D.arcade.box(3 + x * 3.6, 8.5, 1.4, 0.8, 18.6, 0.8, '#20202e', 1, 0, x * 0.4);
    const loop: V3[] = []; for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2; loop.push([Math.cos(a) * 21, 4.5 + 3.8 * Math.sin(a * 3 + 1) + 2 * Math.sin(a * 5), Math.sin(a) * 15 + 3]); } l.tube(loop, 0.24, '#39f0ff', 2.4, true, 220).tube(loop.map(p => [p[0] * 0.97, p[1] - 0.5, p[2] * 0.97] as V3), 0.13, '#ff4fa0', 2, true, 180);
    const rail = new THREE.CatmullRomCurve3(loop.map(p => new THREE.Vector3(...p)), true), train = many(BOX.clone(), shine(air), Array.from({ length: 6 }, () => [0, 0, 0, 1.6, 0.9, 1]), [new THREE.Color('#fff2d8').multiplyScalar(2.6)]); train.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(72).fill(1), 3)); G.arcade.add(train);
    spin.push({ o: train, f: T => { for (let i = 0; i < 6; i++) { const t = (((T * 0.05 - i * 0.0145) % 1) + 1) % 1, p = rail.getPointAt(t), q = rail.getTangentAt(t); train.setMatrixAt(i, at(p.x, p.y + 0.7, p.z, Math.atan2(-q.z, q.x), 0, Math.asin(q.y), [1.6, 0.9, 1])); } train.instanceMatrix.needsUpdate = true; } });
    near.arcade.push(...towers(11, 9, back(13, 21), r => 8 + r() * 15, [4, 7]), ...towers(12, 8, r => { const a = r() * Math.PI, q = 14 + r() * 7; return [Math.cos(a) * q, Math.sin(a) * q]; }, r => 2 + r() * 3.4, [3, 6]));
  }
  { // Puzzle Peak: a mountain of cubes, and a cube of light that turns above it.
    const r = rnd(5); for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const d = Math.max(Math.abs(x), Math.abs(z)) * 0.6 + Math.hypot(x, z) * 0.4, h = Math.max(0, 44 - d * 9.4 + r() * 8 - 2); if (h < 1.5) continue; near.puzzle.push([x * 3.9, h / 2, z * 3.9, 3.72, h, 3.72]); if (r() > 0.45) L.puzzle.box(x * 3.9, h + 0.06, z * 3.9, 3.8, 0.24, 3.8, '#2f7dff', 1.9); }
    const parts: number[][] = []; for (let i = 0; i < 27; i++) parts.push([((i % 3) - 1) * 3.5, ((Math.floor(i / 3) % 3) - 1) * 3.5, (Math.floor(i / 9) - 1) * 3.5, 3.2, 3.2, 3.2]);
    const cube = group(many(BOX, stuff(air, 'col = vec3(0.04, 0.07, 0.2); rough = 0.15; metal = 0.5; vec3 k = abs(O) / 3.2; float a = max(max(min(k.x, k.y), min(k.y, k.z)), min(k.x, k.z)), h = hash1(vI + floor(N * 1.5) * 3.0); glow += vec3(0.2, 0.6, 1.0) * smoothstep(0.43, 0.47, a) * 2.4 + (h < 0.33 ? vec3(0.05, 0.25, 0.8) : h < 0.66 ? vec3(0.6, 0.1, 0.55) : vec3(0.02, 0.45, 0.55)) * 0.8;'), parts)); cube.position.y = 58; turn(cube, 'puzzle', (o, T) => { o.rotation.set(0.62 + Math.sin(T * 0.3) * 0.12, 0.6 + T * 0.35, 0.2); o.position.y = 58 + Math.sin(T * 0.8) * 0.8; });
    G.puzzle.add(beams([{ m: at(0, 44, 0, 0, 0, 0, [1, 40, 1]), r0: 2.2, r1: 9, color: '#3d8bff', k: 0.6 }], air));
  }
  { // Quiz Observatory: a dome that is open, and a planet of light with its rings.
    const l = L.quiz; G.quiz.add(many(new THREE.CylinderGeometry(0.96, 1.03, 1, 60), stuff(air, 'float a = atan(O.z, O.x) * 12.0; vec2 g = vec2(a, O.y / 2.1) + 60.0, f = fract(g); float h = hash1(vec3(floor(g), 2.0)), w = step(0.14, f.x) * step(f.x, 0.86) * step(0.2, f.y) * step(f.y, 0.8); col = vec3(0.05, 0.04, 0.1); glow += mix(vec3(0.8, 0.55, 1.0), vec3(1.0, 0.8, 0.6), h) * w * step(0.4, h) * 0.9 * step(abs(N.y), 0.5);'), [[0, 4.5, 0, 14.2, 9, 14.2]]));
    const shell = new THREE.Mesh(new THREE.SphereGeometry(13, 60, 26, 0.5, Math.PI * 2 - 0.85, 0, Math.PI / 2), stuff(air, 'col = vec3(0.16, 0.13, 0.26); rough = 0.25; metal = 0.75; float a = atan(O.z, O.x) * 10.0, rib = smoothstep(0.42, 0.48, abs(fract(a / 3.14159 * 1.6) - 0.5)); glow += vec3(0.5, 0.25, 1.0) * rib * 1.6; col = mix(col, vec3(0.05), rib);', { side: THREE.DoubleSide })); shell.position.y = 9; shell.rotation.y = 2.2; turn(group(shell), 'quiz', (o, T) => { o.rotation.y = Math.sin(T * 0.06) * 0.8; }); l.hoop(at(0, 9.2, 0, 0, Math.PI / 2), 13.7, 0.3, '#a26bff', 3.2);
    const holo = new THREE.Mesh(new THREE.SphereGeometry(6.6, 40, 26), stuff(air, 'float m = fbm(O * 0.42 + 3.0); vec3 v = normalize(cameraPosition - W); float f = pow(1.0 - abs(dot(v, N)), 2.0); col = vec3(0.02); glow = mix(vec3(0.16, 0.05, 0.5), vec3(0.75, 0.4, 1.5), smoothstep(0.46, 0.53, m)) + vec3(0.7, 0.4, 1.6) * f; glow *= 0.72 + 0.28 * step(0.5, fract(O.y * 1.6 - T * 0.4));')), rings = new Pile(); for (const [R, a, b] of [[10.5, 1.25, 0.3], [13, 1.75, -0.35], [15.5, 1.4, 0.1]] as const) rings.hoop(at(0, 0, 0, 0, a, b), R, 0.15, '#c79bff', 2.6); const rim = rings.mesh(light), planet = group(holo, rim); planet.position.y = 37; planet.rotation.set(0.3, 0.3, 0);
    turn(planet, 'quiz', (_o, T) => { holo.rotation.y = T * 0.22; rim.rotation.set(Math.sin(T * 0.25) * 0.16, T * 0.16, Math.cos(T * 0.2) * 0.12); }); G.quiz.add(beams([{ m: at(0, 12, 0, 0, 0, 0, [1, 26, 1]), r0: 2, r1: 8, color: '#a26bff', k: 0.9 }], air)); near.quiz.push(...towers(31, 12, back(18, 24), r => 14 + r() * 30, [4, 7]));
  }
  { // Party Square: a stage under beams, a wall of light that plays along, and a crowd.
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 13, 48, 1, true, Math.PI - 0.72, 1.44), stuff(air, 'float u = atan(O.x, -O.z), v = O.y / 6.5; col = vec3(0.01); float n = floor(u * 14.0), h = 0.25 + 0.7 * abs(sin(n * 1.7 + T * (2.0 + 1.3 * hash1(vec3(n, 1.0, 2.0))))) * (0.5 + 0.5 * hash1(vec3(n, floor(T * 2.0), 3.0))); vec3 c = mix(vec3(1.0, 0.1, 0.5), vec3(0.25, 0.3, 1.0), smoothstep(-0.7, 0.7, u)); float R = 0.6 + 0.12 * sin(T * 2.4), q = length(vec2(u * 3.0, v * 0.92)), ringy = smoothstep(0.03, 0.0, abs(q - R)) + smoothstep(0.02, 0.0, abs(q - R + 0.2)); glow = c * (0.35 + step(abs(v), h) * 1.1 * step(0.14, fract(u * 14.0)) * step(0.2, fract(v * 9.0))) + vec3(1.0, 0.9, 0.95) * ringy * 1.6;', { side: THREE.DoubleSide })); wall.position.set(0, 10, 8); G.party.add(wall);
    const stage = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.6, 2.4, 56), stuff(air, 'col = vec3(0.06, 0.03, 0.09); rough = 0.12; metal = 0.4; if (N.y > 0.5) { float r = length(O.xz); glow += vec3(1.0, 0.15, 0.55) * smoothstep(0.35, 0.1, abs(fract(r / 2.4 - T * 0.35) - 0.5) * 2.4 - 0.02); } else glow += vec3(1.0, 0.2, 0.6) * 2.2 * step(0.4, O.y);')); stage.position.set(0, 1.2, -1); G.party.add(stage); L.party.hoop(at(0, 2.4, -1, 0, Math.PI / 2), 9.3, 0.2, '#ff3d94', 3.4);
    const up = new THREE.Vector3(0, 1, 0); G.party.add(beams(([[-0.62, '#39f0ff'], [-0.34, '#ff4fa0'], [-0.1, '#ffd23f'], [0.14, '#ff4fa0'], [0.38, '#8f6bff'], [0.66, '#39f0ff']] as const).map(([a, color]) => { const f = new THREE.Vector3(a * 17, 3, -7), t = new THREE.Vector3(a * 58, 66, -20).sub(f), k = t.length(); return { m: new THREE.Matrix4().compose(f, new THREE.Quaternion().setFromUnitVectors(up, t.normalize()), new THREE.Vector3(1, k, 1)), r0: 0.5, r1: 4.2, color, k: 0.9, swing: 5 }; }), air));
    const r = rnd(8), folk: number[][] = []; for (let i = 0; i < 520; i++) { const a = r() * Math.PI, q = 11 + r() * 12; folk.push([Math.cos(a) * q, 0.62, Math.sin(a) * q - 0.5, 0.34, 1.25, 0.34]); } G.party.add(many(new THREE.OctahedronGeometry(0.75, 0), stuff(air, 'float w = hash1(vI); col = vec3(0.1, 0.06, 0.16); glow = O.y > 0.2 ? (w < 0.33 ? vec3(1.0, 0.2, 0.6) : w < 0.66 ? vec3(0.2, 0.8, 1.0) : vec3(1.0, 0.8, 0.3)) * 1.4 : vec3(0.0);', { vert: 'transformed.y += abs(sin(uTime * 4.2 + inP.x * 3.0 + inP.z)) * 0.45;' }), folk));
    near.party.push(...towers(41, 8, back(21, 24), q => 6 + q() * 10, [3, 6])); for (const x of [-1, 1]) { D.party.box(x * 13.8, 9, -6, 1.1, 18, 1.1, '#20202e'); L.party.box(x * 13.8, 9, -5.3, 0.2, 17, 0.2, '#ff3d94', 2.6); }
  }
  { // Studio Grove: gardens under glass.
    const g = G.create, r = rnd(4), t: number[][] = [], b: number[][] = [], wires: number[] = [], ball = (x: number, z: number, R: number) => { const e = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(R, 2)).attributes.position; for (let i = 0; i < e.count; i++) wires.push(e.getX(i) + x, Math.max(0, e.getY(i)), e.getZ(i) + z); const glass = new THREE.Mesh(new THREE.IcosahedronGeometry(R * 0.985, 2), new THREE.MeshStandardMaterial({ color: '#8fffd0', transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.2, depthWrite: false })); glass.position.set(x, 0, z); glass.renderOrder = 4; g.add(glass); L.create.hoop(at(x, 0.3, z, 0, Math.PI / 2), R, 0.22, '#2fe08a', 2.8); };
    for (const [x, z, R] of [[-7, 4, 11], [10, 0, 8.5], [2, -13, 9.5], [13, 13, 5]] as const) { ball(x, z, R); for (let i = 0; i < R * 2.4; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * R * 0.75, h = 1.5 + r() * (R * 0.55 - q * 0.3), k = 0.9 + r() * R * 0.13; t.push([x + Math.cos(a) * q, h, z + Math.sin(a) * q, k, k * 1.05, k]); b.push([x + Math.cos(a) * q, h / 2, z + Math.sin(a) * q, 0.18, h, 0.18]); } }
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: new THREE.Color('#57ffb0').multiplyScalar(1.2), transparent: true, opacity: 0.8 })); lines.renderOrder = 5; g.add(lines);
    g.add(many(new THREE.IcosahedronGeometry(1, 2), stuff(air, 'float k = fbm(O * 1.1 + vI); col = mix(vec3(0.02, 0.16, 0.09), vec3(0.12, 0.5, 0.2), k); glow = vec3(0.05, 0.6, 0.3) * smoothstep(0.4, 0.7, k) * 0.9; bump = k * 0.5;'), t)); for (const v of b) D.create.box(v[0], v[1], v[2], v[3], v[4], v[5], '#3a2418'); near.create.push(...towers(51, 9, back(20, 24), q => 10 + q() * 24, [4, 7]));
  }
  { // Her own block: a warm house on top of a tower, a landing pad, a red light on the mast.
    const warm = stuff(air, 'vec3 a = abs(N); vec2 uv = a.x > 0.5 ? O.zy : O.xy; col = vec3(0.11, 0.07, 0.09); if (a.y < 0.5) { vec2 g = uv / vec2(2.3, 2.6) + 50.0, f = fract(g); float h = hash1(vec3(floor(g), 3.0 + a.x)), w = step(0.14, f.x) * step(f.x, 0.86) * step(0.2, f.y) * step(f.y, 0.82); glow += vec3(1.0, 0.55, 0.2) * w * step(0.25, h) * (0.5 + 1.3 * h); rough = mix(0.6, 0.1, w); }'), S: number[][] = [[-3, 6, -3, 19, 12, 16], [-5, 16, -4, 13, 8, 12], [-3, 23.4, -4, 9, 6.6, 8]]; G.me.add(many(BOX, warm, S)); for (const [x, y, z, w, h, d] of S) { D.me.box(x, y + h / 2 + 0.25, z, w + 1, 0.5, d + 1, '#20202e'); L.me.box(x, y + h / 2 + 0.05, z, w + 1.1, 0.16, d + 1.1, '#ffb13d', 2.6); }
    D.me.add(new THREE.CylinderGeometry(6, 6, 0.7, 40), at(13, 5, 8), '#20202e').add(new THREE.CylinderGeometry(1, 2, 5, 20), at(13, 2.5, 8), '#20202e').box(-3, 32, -4, 0.3, 11, 0.3, '#20202e'); L.me.hoop(at(13, 5.4, 8, 0, Math.PI / 2), 5.6, 0.2, '#ffb13d', 3).hoop(at(13, 5.4, 8, 0, Math.PI / 2), 3, 0.14, '#ffb13d', 2.4).add(new THREE.SphereGeometry(0.6, 12, 8), at(-3, 37.6, -4), '#ff3d4d', 5);
    G.me.add(beams([{ m: at(13, 5.6, 8, 0, 0, 0, [1, 24, 1]), r0: 3, r1: 5, color: '#ffb13d', k: 0.6 }], air)); near.me.push(...towers(61, 7, back(18, 23), q => 6 + q() * 12, [4, 6]));
    const ship = new Pile(); ship.box(0, 0, 0, 5, 1.1, 2.4, '#f4f3f8', 0.55).box(0.4, 0.8, 0, 2.6, 0.8, 1.9, '#39f0ff', 1.1).box(-2.6, 0, 0, 0.3, 0.6, 1.8, '#ff4fa0', 4).box(0, -0.6, 0, 3.4, 0.12, 1.6, '#ffb13d', 2.5); turn(group(ship.mesh(light)), 'me', (o, T) => { const k = (T * 0.06) % 1, up = k < 0.35 ? 0 : k < 0.5 ? (k - 0.35) / 0.15 : k < 0.85 ? 1 : (1 - k) / 0.15, e = up * up * (3 - 2 * up), a = Math.max(0, k - 0.42) * 11; o.position.set(13 + Math.sin(a) * 22 * e, 7 + e * 22, 8 + (1 - Math.cos(a)) * 12 * e); o.rotation.y = -a + (e > 0 ? 0 : 0.4); });
  }
  for (const i of ISLES) { G[i].add(L[i].mesh(light), many(BOX, T1, near[i])); if (!D[i].empty) G[i].add(D[i].mesh(metal)); }

  // The far city, the traffic in the sky, and the bridges of light with cars on them.
  { const r = rnd(77), l: number[][] = []; for (let i = 0; i < 620; i++) { const z = -2300 - r() * 1700, x = (r() - 0.5) * 5200, u = x / -z, h = 50 + Math.pow(r(), 2.4) * 520 * (u > 0.12 && u < 0.36 ? 0.35 : 1), w = 40 + r() * 70; l.push([x, SEA + h / 2, z, w, h, 40 + r() * 60]); if (h > 220) l.push([x, SEA + h + h * 0.09, z, w * 0.5, h * 0.18, 26]); }
    s.add(many(BOX, stuff(air, tower('mix(vec2(9.0, 10.0), vec2(16.0, 9.0), step(0.55, fract(who * 9.7)))', 'step(0.7 + 0.2 * step(row, 0.5), h) * 0.8', '1.6')), l)); }
  const lanes = new Pile(), curves: { c: THREE.Curve<THREE.Vector3>; n: number; size: V3; v: number }[] = []; for (const [y, z, c, k] of [[150, -1500, '#ff4fa0', 1.3], [250, -1900, '#39f0ff', 1.1]] as const) { const p: V3[] = []; for (let i = 0; i <= 12; i++) p.push([-1300 + i * 220, y + 40 * Math.sin(i * 0.8 + z), z + 120 * Math.sin(i * 0.55)]); lanes.tube(p, 0.7, c, k, false, 160, 4); curves.push({ c: new THREE.CatmullRomCurve3(p.map(v => new THREE.Vector3(...v))), n: 30, size: [14, 2.4, 4], v: 0.012 }); }
  s.add(lanes.mesh(light)); let ways: THREE.Mesh | null = null, roads: typeof curves = []; const MOST = 180, cars = many(BOX.clone(), shine(air), Array.from({ length: MOST }, () => [0, -999, 0, 1, 1, 1]), [new THREE.Color('#ffe2b8').multiplyScalar(2.4)]); cars.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(72).fill(1), 3)); s.add(cars);
  const WAYS: [Isle, Isle, string, number][] = [['arcade', 'party', '#ff4fa0', 6], ['party', 'me', '#ffb13d', 6], ['arcade', 'puzzle', '#3d8bff', 9], ['puzzle', 'quiz', '#a26bff', 9], ['quiz', 'create', '#2fe08a', 9], ['party', 'quiz', '#ff4fa0', 9], ['me', 'create', '#39f0ff', 9]];

  // The water: what stands on it, upside down and drawn out by the waves.
  const glass = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), eye = new THREE.PerspectiveCamera(), U = { ...air.u, uM: { value: glass.texture }, uV: { value: new THREE.Matrix4() }, uOn: { value: 1 } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(12000, 9000), new THREE.ShaderMaterial({ uniforms: U, vertexShader: `#include <common>\n${Air.VERT} varying vec4 vC; uniform mat4 uV; void main() { vec3 transformed = position; ${Air.PLACE} vC = uV * vec4(vW, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`, fragmentShader: `${NOISE} ${Air.FRAG} varying vec4 vC; uniform sampler2D uM; uniform float uOn;
    void main() { vec3 v = normalize(cameraPosition - vW); vec2 uv = vC.xy / vC.w * 0.5 + 0.5; float d = vDeep, near = 1.0 / (1.0 + d * 0.0009), T = uTime * 0.35;
      vec2 n = vec2(fbm(vec3(vW.xz * vec2(0.035, 0.092), T)) - 0.48, fbm(vec3(vW.xz * vec2(0.044, 0.132) + 7.0, T * 1.3 + 3.0)) - 0.48); vec3 r = vec3(0.0); float t = 0.0;
      if (uOn > 0.5) for (int i = 0; i < 7; i++) { float k = float(i) / 6.0, g = 1.0 - k * 0.7, o = mod(float(i), 2.0) * 2.0 - 1.0; r += min(texture2D(uM, clamp(uv + vec2(n.x * 0.018 * (1.0 + k), (n.y * 0.05 + k * 0.05 * o) * (0.4 + near)), 0.002, 0.998)).rgb, vec3(4.0)) * g; t += g; } else { r = vec3(0.16, 0.05, 0.34) * (0.7 + n.y * 2.0); t = 1.0; }
      float f = 0.12 + 0.88 * pow(1.0 - max(v.y, 0.0), 4.0); gl_FragColor = vec4(airOn(vec3(0.0010, 0.0018, 0.0116) + r / t * f, vW, d), 1.0); }` })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, SEA, -2800); s.add(sea);

  const hop: Partial<Record<Isle, number>> = {}; let base: Record<string, { x: number; y: number; z: number; s: number }> = {}, odd = 0;
  return {
    scene: s, env: sky.env, sky: sky.dome,
    lay(p) {
      base = p; for (const i of ISLES) { G[i].position.set(p[i].x, SEA + 4 * p[i].s, p[i].z); G[i].scale.setScalar(p[i].s); }
      const w = new Pile(); roads = [...curves]; for (const [i, j, c, lift] of WAYS) { const k = (p[i].s + p[j].s) / 2, A = new THREE.Vector3(p[i].x, SEA + 4.4 * p[i].s, p[i].z), Z = new THREE.Vector3(p[j].x, SEA + 4.4 * p[j].s, p[j].z), m = A.clone().lerp(Z, 0.5); m.y += lift * k * 1.6; const q = new THREE.QuadraticBezierCurve3(A, m, Z), l = q.getPoints(24).map(v => v.toArray() as V3); w.tube(l, 0.26 * k, c, 2.2, false, 40, 4).tube(l.map(v => [v[0], v[1] - k, v[2]] as V3), 0.11 * k, '#6a5cff', 1.6, false, 30, 3); roads.push({ c: q, n: 16, size: [1.6 * k, 0.45 * k, 0.6 * k], v: 0.03 }); }
      if (ways) { s.remove(ways); ways.geometry.dispose(); } ways = w.mesh(light); s.add(ways);
    },
    tick(T, _dt, still) {
      air.u.uTime.value = T; for (const q of spin) q.f(T);
      if (!still || !odd) { let n = 0; for (const [k, q] of roads.entries()) for (let i = 0; i < q.n && n < MOST; i++) { const way = i % 2 ? 1 : -1, t = (((i * 0.618 + way * T * q.v * (0.8 + (i % 5) * 0.12)) % 1) + 1) % 1, p = q.c.getPoint(t), e = q.c.getPoint(Math.min(1, t + 0.01)); cars.setMatrixAt(n++, at(p.x, p.y + q.size[1] * 1.9, p.z + way * q.size[2] * (k < 2 ? 2 : 0.5), Math.atan2(-(e.z - p.z), e.x - p.x), 0, 0, q.size)); } cars.instanceMatrix.needsUpdate = true; }
      for (const i of ISLES) { const h = hop[i]; if (h === undefined || !base[i]) continue; const k = (T - h) / 0.8; if (k >= 1) delete hop[i]; G[i].position.y = SEA + (4 + (k < 1 ? Math.sin(k * Math.PI * 3) * (1 - k) * 1.8 : 0)) * base[i].s; }
    },
    before(g, c, level) {
      U.uOn.value = level < 3 ? 1 : 0; if (level >= 3) return;
      const size = g.getDrawingBufferSize(new THREE.Vector2()), k = level ? 3 : 2, w = Math.max(4, Math.round(size.x / k)), h = Math.max(4, Math.round(size.y / k)); if (glass.width !== w || glass.height !== h) glass.setSize(w, h);
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion); eye.position.set(c.position.x, 2 * SEA - c.position.y, c.position.z); eye.up.set(-up.x, up.y, -up.z); eye.lookAt(eye.position.x + f.x, eye.position.y - f.y, eye.position.z + f.z); eye.updateMatrixWorld(); eye.projectionMatrix.copy(c.projectionMatrix); eye.projectionMatrixInverse.copy(c.projectionMatrixInverse); const view = eye.projectionMatrix.clone().multiply(eye.matrixWorldInverse); if (odd++ % 2 && view.elements.every((v, i) => Math.abs(v - U.uV.value.elements[i]) < 1e-4 * (1 + Math.abs(v)))) return; U.uV.value.copy(view); // a still view: every second time is enough
      sea.visible = false; const was = g.getRenderTarget(); g.setRenderTarget(glass); g.render(s, eye); g.setRenderTarget(was); sea.visible = true;
    },
    poke(i) { hop[i as Isle] = air.u.uTime.value; },
    dispose() { clear(s); sky.dispose(); glass.dispose(); },
  };
}
