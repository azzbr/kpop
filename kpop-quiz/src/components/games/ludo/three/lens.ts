// The camera's lens: the picture is taken in full light first (brighter than a screen can show), then
// bright things get a soft glow, what is far from the dice goes a little out of focus while it flies,
// and film grain, darker corners and the final colours come on top.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BLUR = `varying vec2 vUv; uniform sampler2D uPic; uniform vec2 uStep;
void main() { vec4 c = texture2D(uPic, vUv) * 0.2270270; c += (texture2D(uPic, vUv + uStep * 1.3846) + texture2D(uPic, vUv - uStep * 1.3846)) * 0.3162162; c += (texture2D(uPic, vUv + uStep * 3.2308) + texture2D(uPic, vUv - uStep * 3.2308)) * 0.0702703; gl_FragColor = c; }`;
const SMALL = `varying vec2 vUv; uniform sampler2D uPic; uniform vec2 uStep; uniform float uFrom;
void main() { vec3 c = (texture2D(uPic, vUv + uStep * vec2(0.5, 0.5)).rgb + texture2D(uPic, vUv + uStep * vec2(-0.5, 0.5)).rgb + texture2D(uPic, vUv + uStep * vec2(0.5, -0.5)).rgb + texture2D(uPic, vUv - uStep * vec2(0.5, 0.5)).rgb) * 0.25;
  c = min(c, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); if (uFrom > 0.0) c *= smoothstep(uFrom, uFrom * 2.2, l); gl_FragColor = vec4(c, 1.0); }`;
const LAST = `varying vec2 vUv; uniform sampler2D uPic, uSoft, uGlow, uWide; uniform vec2 uSize; uniform vec3 uFocus; uniform vec2 uBand; uniform float uTime, uGrain, uFancy, uVivid, uBloom, uLight;
vec3 film(vec3 c) { /* the ACES film curve, as fitted by Stephen Hill */
  c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6);
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0); }
void main() {
  vec3 c = texture2D(uPic, vUv).rgb;
  if (uFancy > 0.5) {
    float edge = max(smoothstep(uBand.y, uBand.y + 0.16, vUv.y), smoothstep(uBand.x, uBand.x - 0.16, vUv.y)) * 0.85, r = length((vUv - uFocus.xy) * uSize / min(uSize.x, uSize.y)), away = uFocus.z * smoothstep(0.24, 0.72, r);
    c = mix(c, texture2D(uSoft, vUv).rgb, clamp(max(edge, away), 0.0, 1.0));
    c += (texture2D(uGlow, vUv).rgb * 0.30 + texture2D(uWide, vUv).rgb * 0.22) * uBloom;
  }
  vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.55;
  c = film(c * uLight); c = max(vec3(0.0), mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uVivid)); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(c + n * uGrain, 1.0);
}`;
export class Lens {
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private scene = new THREE.Scene(); private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private full: THREE.WebGLRenderTarget; private pics: THREE.WebGLRenderTarget[] = [];
  private small: THREE.ShaderMaterial; private blur: THREE.ShaderMaterial; private last: THREE.ShaderMaterial;
  /** Where the eye looks (0–1 from the bottom left) and how much the rest goes soft. */
  focus = new THREE.Vector3(0.5, 0.5, 0);
  /** Between these heights everything is always sharp. */
  band = new THREE.Vector2(0, 1);
  grain = 0.03;
  fancy = true;
  /** Stronger (above 1) or paler colours. */
  vivid = 1;
  /** How strong the glow is, from which brightness on, and how much light the film gets. */
  bloom = 1; from = 1.55; light = 0.94;
  plain = false;
  private gl: THREE.WebGLRenderer;
  constructor(gl: THREE.WebGLRenderer) {
    this.gl = gl;
    this.quad.frustumCulled = false; this.scene.add(this.quad);
    const m = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.small = m(SMALL, { uPic: { value: null }, uStep: { value: new THREE.Vector2() }, uFrom: { value: 0 } });
    this.blur = m(BLUR, { uPic: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.last = m(LAST, { uPic: { value: null }, uSoft: { value: null }, uGlow: { value: null }, uWide: { value: null }, uSize: { value: new THREE.Vector2() }, uFocus: { value: this.focus }, uBand: { value: this.band }, uTime: { value: 0 }, uGrain: { value: 0 }, uFancy: { value: 1 }, uVivid: { value: 1 }, uBloom: { value: 1 }, uLight: { value: 0.94 } });
    this.full = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  }
  size(w: number, h: number, samples: number) {
    this.full.dispose(); this.pics.forEach(p => p.dispose());
    const t = (d: number) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / d)), Math.max(2, Math.round(h / d)), { type: THREE.HalfFloatType, depthBuffer: false });
    this.full = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples });
    this.pics = [t(2), t(2), t(4), t(4), t(10), t(10)];
    // A graphics chip that can't take pictures in full light gets them straight on the screen.
    const c = this.gl.getContext(); this.gl.setRenderTarget(this.full); this.plain = c.checkFramebufferStatus(c.FRAMEBUFFER) !== c.FRAMEBUFFER_COMPLETE; this.gl.setRenderTarget(null);
    this.gl.toneMapping = this.plain ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.gl.setRenderTarget(to); this.gl.render(this.scene, this.camera); }
  private shrink(from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, bright = 0) { const u = this.small.uniforms; u.uPic.value = from.texture; u.uStep.value.set(1 / from.width, 1 / from.height); u.uFrom.value = bright; this.pass(this.small, to); }
  private soften(a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, r: number) { const u = this.blur.uniforms; u.uPic.value = a.texture; u.uStep.value.set(r / a.width, 0); this.pass(this.blur, b); u.uPic.value = b.texture; u.uStep.value.set(0, r / a.height); this.pass(this.blur, a); }
  /** `front` = a second scene with a camera of its own, drawn over the first. */
  shoot(scene: THREE.Scene, camera: THREE.Camera, time: number, front?: { scene: THREE.Scene; camera: THREE.Camera }) {
    const both = () => { this.gl.render(scene, camera); if (!front) return; const auto = this.gl.autoClear; this.gl.autoClear = false; this.gl.clearDepth(); this.gl.render(front.scene, front.camera); this.gl.autoClear = auto; };
    if (this.plain) { this.gl.setRenderTarget(null); both(); return; }
    this.gl.setRenderTarget(this.full); both();
    const u = this.last.uniforms, [a, b, c, d, e, f] = this.pics;
    if (this.fancy) { this.shrink(this.full, a); this.shrink(a, c, this.from); this.shrink(c, e); this.soften(a, b, 1.5); this.soften(c, d, 1.4); this.soften(e, f, 1.6); u.uSoft.value = a.texture; u.uGlow.value = c.texture; u.uWide.value = e.texture; }
    u.uPic.value = this.full.texture; u.uSize.value.set(this.full.width, this.full.height); u.uTime.value = time; u.uGrain.value = this.grain; u.uFancy.value = this.fancy ? 1 : 0; u.uVivid.value = this.vivid; u.uBloom.value = this.bloom; u.uLight.value = this.light;
    this.pass(this.last, null);
  }
  dispose() { this.full.dispose(); this.pics.forEach(p => p.dispose()); [this.small, this.blur, this.last].forEach(m => m.dispose()); this.quad.geometry.dispose(); }
}
