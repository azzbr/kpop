// Everything small that flies: dust, stars, rings, confetti, snow. One draw call for all of them.
import * as THREE from 'three';

export type SparkKind = 'puff' | 'star' | 'ring' | 'paper' | 'flake';
const KIND: Record<SparkKind, number> = { puff: 0, star: 1, ring: 2, paper: 3, flake: 4 };
interface Spark { p: THREE.Vector3; v: THREE.Vector3; g: number; t: number; life: number; size: number; grow: number; turn: number; spin: number; color: THREE.Color; kind: number }
const MOST = 280;

export class Sparks {
  mesh: THREE.Mesh; private list: Spark[] = [];
  private place = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); private look = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); private kind = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1);
  private g = new THREE.InstancedBufferGeometry(); private n = 0;
  constructor() {
    const q = new THREE.PlaneGeometry(2, 2); this.g.index = q.index; this.g.setAttribute('position', q.attributes.position);
    for (const [n, a] of [['aPlace', this.place], ['aLook', this.look], ['aKind', this.kind]] as const) { a.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, a); }
    this.g.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 aPlace, aLook; attribute float aKind; varying vec2 vP; varying vec4 vLook; varying float vKind, vTurn;
        void main() { vP = position.xy; vLook = vec4(aLook.rgb, fract(aLook.a)); vKind = aKind; vTurn = floor(aLook.a) * 0.05; float c = cos(vTurn), s = sin(vTurn); vec2 q = position.xy; if (aKind > 2.5 && aKind < 3.5) q.y *= abs(cos(vTurn * 1.7)) * 0.62 + 0.05; q = mat2(c, s, -s, c) * q * aPlace.w; vec4 m = modelViewMatrix * vec4(aPlace.xyz, 1.0); m.xy += q; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec2 vP; varying vec4 vLook; varying float vKind, vTurn;
        void main() { float r = length(vP), a = 0.0, add = 0.0; vec3 c = vLook.rgb;
          if (vKind < 0.5) { a = exp(-r * r * 3.2) * smoothstep(1.0, 0.7, r) * 0.55; c *= 0.78 + 0.3 * smoothstep(-0.6, 0.8, vP.y - vP.x * 0.6); }
          else if (vKind < 1.5) { float n = atan(vP.y, vP.x), w = 0.46 + 0.42 * pow(abs(cos(n * 2.5)), 3.0); a = smoothstep(w, w - 0.12, r); c *= 1.5 + 1.2 * smoothstep(0.6, 0.0, r); add = 0.35; }
          else if (vKind < 2.5) { a = smoothstep(0.16, 0.05, abs(r - 0.78)); c *= 1.3; add = 0.3; }
          else if (vKind < 3.5) { a = 1.0; c *= 0.55 + 0.6 * abs(sin(vTurn * 1.7)); }
          else { a = smoothstep(1.0, 0.2, r); }
          a *= vLook.a; if (a < 0.004) discard; gl_FragColor = vec4(c * a, a * (1.0 - add)); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  add(kind: SparkKind, x: number, y: number, z: number, o: { v?: [number, number, number]; g?: number; life?: number; size?: number; grow?: number; spin?: number; color?: THREE.ColorRepresentation }) {
    if (this.list.length >= MOST) this.list.shift();
    this.list.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(...(o.v ?? [0, 0, 0])), g: o.g ?? 0, t: 0, life: o.life ?? 0.6, size: o.size ?? 0.2, grow: o.grow ?? 0, turn: Math.random() * 6, spin: o.spin ?? 0, color: new THREE.Color(o.color ?? '#fff'), kind: KIND[kind] });
  }
  get count() { return this.list.length; }
  step(dt: number) {
    for (const s of this.list) { s.t += dt; s.v.y -= s.g * dt; const drag = Math.exp(-dt * (s.kind === 0 ? 3.2 : s.kind === 3 ? 1.6 : 0.7)); s.v.multiplyScalar(drag); s.p.addScaledVector(s.v, dt); if (s.p.y < 0.05 && s.v.y < 0 && s.kind !== 4) { s.p.y = 0.05; s.v.y *= -0.3; } s.turn += s.spin * dt; s.size += s.grow * dt; }
    this.list = this.list.filter(s => s.t < s.life);
  }
  /** Fills the picture: whatever flies, and then `more` can put things in that are only there for this one frame. */
  show(more?: (put: (kind: SparkKind, x: number, y: number, z: number, size: number, color: THREE.Color, a: number, turn?: number) => void) => void) {
    this.n = 0;
    for (const s of this.list) { const k = s.t / s.life, a = s.kind === 0 ? Math.min(1, s.t * 14) * (1 - k) : Math.min(1, (1 - k) * 2.6); this.put(s.kind, s.p.x, s.p.y, s.p.z, s.size * (s.kind === 1 ? 1 - k * 0.5 : 1), s.color, a, s.turn); }
    more?.((kind, x, y, z, size, color, a, turn = 0) => this.put(KIND[kind], x, y, z, size, color, a, turn));
    this.g.instanceCount = this.n; for (const a of [this.place, this.look, this.kind]) a.needsUpdate = true;
  }
  private put(kind: number, x: number, y: number, z: number, size: number, c: THREE.Color, a: number, turn: number) {
    if (this.n >= MOST) return; const i = this.n++;
    this.place.setXYZW(i, x, y, z, size); this.look.setXYZW(i, c.r, c.g, c.b, Math.floor((((turn % 125.66) + 125.66) % 125.66) / 0.05) + Math.min(0.995, Math.max(0, a))); this.kind.setX(i, kind);
  }
  dispose() { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
