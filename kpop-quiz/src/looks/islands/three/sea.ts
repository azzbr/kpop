// The sea and the sky. The water knows where every island is: shallow and bright round the beaches,
// with foam that runs up the sand, deep further out, and it melts into the haze where the sky begins.
import * as THREE from 'three';
import { ISLES, SHORE } from './shore';
import type { Mood } from './mood';
import type { Plan } from './view';

const lin = (c: string) => new THREE.Color(c);
export interface Water { mesh: THREE.Mesh; place(p: Plan): void; still: { value: number }; /** From how far away the haze begins. */ far: { value: number } }

export function water(bumps: THREE.Texture, soil: THREE.Texture, time: { value: number }, mood: Mood): Water {
  const spots = Array.from({ length: 8 }, () => new THREE.Vector4(999, 999, 1, 0)), shapeA = Array.from({ length: 8 }, () => new THREE.Vector4()), shapeB = Array.from({ length: 8 }, () => new THREE.Vector2()), still = { value: 0 }, far = { value: 30 };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: time, uBumps: { value: bumps }, uSoil: { value: soil }, uSpot: { value: spots }, uA: { value: shapeA }, uB: { value: shapeB }, uDeep: { value: lin(mood.sea[0]) }, uMid: { value: lin(mood.sea[1]) }, uShallow: { value: lin(mood.sea[2]) }, uHaze: { value: lin(mood.haze) }, uSunTo: { value: new THREE.Vector3(...mood.from).normalize() }, uSun: { value: lin(mood.sun).multiplyScalar(mood.power) }, uStill: still, uFar: far });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPlace; uniform float uTime, uStill, uFar; uniform sampler2D uBumps, uSoil; uniform vec4 uSpot[8], uA[8]; uniform vec2 uB[8]; uniform vec3 uDeep, uMid, uShallow, uHaze, uSunTo, uSun; vec3 gWave; float gFoam, gAway;`)
      .replace('#include <color_fragment>', `
      { vec2 p = vPlace.xz; float d = 99.0, second = 99.0, wob = texture2D(uSoil, p * 0.11).a;
        for (int i = 0; i < 8; i++) { vec2 q = (p - uSpot[i].xy) / uSpot[i].z; float r = length(q); if (r > 9.0) continue; float a = atan(q.y, q.x); vec4 A = uA[i]; float R = A.x * (1.0 + A.y * sin(a * 2.0 + A.z) + A.w * sin(a * 3.0 + uB[i].x) + uSpot[i].w * sin(a * 5.0 + uB[i].y)), k = (r - R * 0.872) * uSpot[i].z; if (k < d) { second = d; d = k; } else second = min(second, k); }
        gAway = d; float t = uTime;
        vec2 w1 = texture2D(uSoil, p * 0.085 + t * vec2(0.012, 0.017)).xy + texture2D(uSoil, p * 0.17 - t * vec2(0.016, 0.009)).xy - 1.0, w2 = texture2D(uSoil, p * 0.42 + t * vec2(-0.03, 0.024)).xy - 0.5;
        float far = clamp((length(cameraPosition - vPlace) - uFar) / 60.0, 0.0, 1.0), calm = mix(1.0, 0.25, far) * smoothstep(0.02, 0.4, normalize(cameraPosition - vPlace).y);
        gWave = normalize(vec3((w1.x * 0.55 + w2.x * 0.5) * calm, 1.0, (w1.y * 0.55 + w2.y * 0.5) * calm));
        float shallow = exp(-max(d + (wob - 0.5) * 0.9, 0.0) * 1.05), mid = exp(-max(d - 0.6 + (wob - 0.5) * 1.6, 0.0) * 0.32);
        vec3 c = mix(uDeep, uMid, mid); c = mix(c, uShallow, shallow * 0.92); c *= 0.9 + 0.22 * wob;
        /* light that dances on the sand: where two slow pictures of ripples cross */
        float n1 = texture2D(uSoil, p * 0.23 + t * vec2(0.014, -0.011)).a, n2 = texture2D(uSoil, p * 0.27 - t * vec2(0.012, 0.015) + 0.37).a, web = pow(clamp(1.0 - abs(n1 - n2) * 5.5, 0.0, 1.0), 5.0); c += web * shallow * 0.32 * vec3(0.9, 1.0, 0.9);
        /* foam: a line that breathes on the beach, and waves that run in and fade */
        float edge = 0.045 + 0.05 * sin(t * 0.85 + p.x * 0.9 + p.y * 0.7) + (n1 - 0.5) * 0.24, line = smoothstep(edge + 0.075, edge + 0.01, d), run = sin(d * 6.2 + t * 1.05 + (wob - 0.5) * 7.0), wave = smoothstep(0.86, 0.985, run) * smoothstep(1.7, 0.25, d) * smoothstep(0.32, 0.56, n2 + 0.08);
        gFoam = clamp(line + wave * 0.75, 0.0, 1.0); diffuseColor.rgb = mix(c, vec3(0.96, 1.0, 1.0), gFoam); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.13, 0.75, gFoam);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gWave, 0.0)).xyz);')
      .replace('#include <opaque_fragment>', `
      { vec3 eye = normalize(cameraPosition - vPlace); float away = length(cameraPosition - vPlace);
        /* sparks of sun on the ripples */
        vec2 g = vPlace.xz * 2.6; vec2 w = texture2D(uSoil, g * 0.21 + uTime * vec2(0.05, 0.03)).xy + texture2D(uSoil, g * 0.33 - uTime * vec2(0.04, 0.052)).xy - 1.0; vec3 n = normalize(vec3(w.x * 1.5, 1.0, w.y * 1.5)); float spark = pow(max(0.0, dot(reflect(-uSunTo, n), eye)), 190.0);
        outgoingLight += uSun * spark * 1.6 * (1.0 - gFoam) * (1.0 - uStill);
        float haze = smoothstep(uFar, uFar + 75.0, away) ; haze = max(haze, smoothstep(0.24, 0.0, eye.y) * smoothstep(6.0, 40.0, away)); outgoingLight = mix(outgoingLight, uHaze, haze); }
      #include <opaque_fragment>`);
  };
  const g = new THREE.PlaneGeometry(420, 420); g.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, still, far, place(p) {
    ISLES.forEach((isle, i) => { const [r, a2, p2, a3, p3, a5, p5] = SHORE[isle]; spots[i].set(p.at[isle][0], p.at[isle][1], 1, a5); shapeA[i].set(r, a2, p2, a3); shapeB[i].set(p3, p5); });
    spots[6].set(p.raft[0], p.raft[1], 1, 0.01); shapeA[6].set(1.2, 0.02, 1, 0.01); shapeB[6].set(0, 0);
  } };
}

const SKY = `varying vec3 vP; uniform vec3 uTop, uMid, uLow, uSunTo, uSun; uniform float uTime, uStars; uniform sampler2D uSoil; uniform float uClouds;
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() { vec3 d = normalize(vP); float h = max(d.y, 0.0); vec3 c = mix(uLow, uMid, smoothstep(-0.02, 0.13, h)); c = mix(c, uTop, smoothstep(0.1, 0.5, h));
  float s = max(0.0, dot(d, uSunTo)); c += uSun * (pow(s, 900.0) * 6.0 + pow(s, 40.0) * 0.16 + pow(s, 6.0) * 0.07);
  if (uStars > 0.0) { vec2 g = vec2(atan(d.x, d.z) * 26.0, d.y * 44.0), id = floor(g); float r = h2(id), t = 0.6 + 0.4 * sin(uTime * (1.0 + r * 2.0) + r * 40.0); vec2 o = fract(g) - 0.5 - (vec2(h2(id + 3.1), h2(id + 7.7)) - 0.5) * 0.7; c += step(0.72, r) * smoothstep(0.13 * r, 0.0, length(o)) * t * uStars * smoothstep(0.02, 0.25, h) * vec3(1.1, 1.15, 1.3); }
  if (uClouds > 0.0 && d.y > 0.0) { vec2 q = d.xz / (d.y + 0.16); float n = texture2D(uSoil, q * 0.045 + uTime * vec2(0.0011, 0.0004)).a * 0.62 + texture2D(uSoil, q * 0.12 + uTime * vec2(0.0021, 0.0)).a * 0.38, k = smoothstep(0.46, 0.68, n) * smoothstep(0.0, 0.12, h) * uClouds; float lit = clamp((n - texture2D(uSoil, (q + uSunTo.xz * 0.9) * 0.045 + uTime * vec2(0.0011, 0.0004)).a * 0.62 - 0.2) * 1.6 + 0.6, 0.0, 1.0); c = mix(c, mix(uMid * 0.95 + 0.06, uLow * 0.35 + uSun * 0.22 + 0.25, lit), k * 0.85); }
  gl_FragColor = vec4(c, 1.0); }`;
export function sky(soil: THREE.Texture, time: { value: number }, mood: Mood): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(190, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fragmentShader: SKY, vertexShader: 'varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 0.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    uniforms: { uTop: { value: lin(mood.sky[0]) }, uMid: { value: lin(mood.sky[1]) }, uLow: { value: lin(mood.haze) }, uSunTo: { value: new THREE.Vector3(...mood.from).normalize() }, uSun: { value: lin(mood.sun).multiplyScalar(mood.power * 0.5) }, uTime: time, uStars: { value: mood.stars }, uClouds: { value: 1 }, uSoil: { value: soil } } }));
  m.renderOrder = -5; m.frustumCulled = false; return m;
}
/** The light of the whole sky on everything, and what shiny things reflect. */
export function skyLight(gl: THREE.WebGLRenderer, dome: THREE.Mesh, mood: Mood): THREE.Texture {
  const scene = new THREE.Scene(), low = new THREE.Mesh(new THREE.CircleGeometry(150, 24), new THREE.MeshBasicMaterial({ color: lin(mood.sea[1]).multiplyScalar(0.7) })), back = dome.parent; low.rotation.x = -Math.PI / 2; low.position.y = -6;
  const window = new THREE.Mesh(new THREE.PlaneGeometry(60, 34), new THREE.MeshBasicMaterial({ color: lin('#ffffff').multiplyScalar(mood.id === 'night' ? 1.4 : 3.2), side: THREE.DoubleSide })); window.position.set(-70, 70, 50); window.lookAt(0, 0, 0);
  scene.add(dome, low, window); const pm = new THREE.PMREMGenerator(gl), t = pm.fromScene(scene, 0.01, 1, 400).texture; pm.dispose(); back?.add(dome); low.geometry.dispose(); window.geometry.dispose();
  return t;
}
