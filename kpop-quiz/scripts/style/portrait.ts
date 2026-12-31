import * as THREE from 'three';
import { air, envOf, hero, open, shoot, sky } from './lib';
export { open };
const LOOKS = { neon: ['#241a4a', '#ff5fa8', '#7fb8ff'], sky: ['#4a6a9a', '#ffc58a', '#a9cfff'], space: ['#1a2238', '#fff1dc', '#9db8ff'] } as const;
export function portrait(name: keyof typeof LOOKS, turn = 0.35, close = false, n = 16) {
  const [back, sun, up] = LOOKS[name], s = new THREE.Scene(); s.fog = air({ color: back, glow: back, sun: [0, 0, -1], density: 0.02, base: 0, fall: 0.1 }); const dome = sky('c = mix(vec3(0.5, 0.42, 0.55), vec3(0.32, 0.4, 0.75), smoothstep(-0.1, 0.6, d.y)); c += vec3(3.0) * smoothstep(0.93, 0.95, dot(d, normalize(vec3(-0.6, 0.6, 0.7)))) + vec3(2.0, 0.8, 1.4) * smoothstep(0.9, 0.93, dot(d, normalize(vec3(0.9, 0.35, 0.1))));'); s.background = new THREE.Color(back); s.environment = envOf(dome); s.environmentIntensity = 0.75;
  const f = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshStandardMaterial({ color: back, roughness: 0.6 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f); const h = hero(name); h.rotation.y = turn; s.add(h);
  const cam = new THREE.PerspectiveCamera(24, 0.62, 0.1, 100); if (close) { cam.position.set(0, 1.62, 2.2); cam.lookAt(0, 1.45, 0); } else { cam.position.set(0, 1.25, 5.1); cam.lookAt(0, 0.94, 0); }
  return shoot({ far: { scene: s, at: [0, 0.9, 0], size: 1.8, light: { dir: [-0.7, 0.9, 0.75], color: sun, power: 2.4, soft: 0.25, sky: up, skyPower: 1.8 } }, cam, W: 620, H: 1000, n, grade: '', bloom: 0.5, cut: 1.1 });
}
