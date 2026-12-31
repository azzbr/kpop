// The 3D behind the pages: one of the two worlds, and the hero in front of it. The page says where to
// look (go), which world it is and who she is (wear); this draws it, and steps down by itself when an
// iPad is too slow for it.
import * as THREE from 'three';
import { Lens } from '../../../components/games/ludo/three/lens';
import { newShared } from '../../../components/games/ludo/three/models';
import { Pace, safely } from '../../../components/games/ludo/three/pace';
import { paint } from '../../../components/games/ludo/three/surfaces';
import { REDUCED, clamp } from '../../../components/games/art/kit';
import type { Me } from '../me';
import { coatOf } from '../me';
import { Stand, fetchHero } from './hero';
import type { Mood } from './hero';
import type { Realm } from './kit';
import { between, eyeFor, planFor } from './view';
import type { Eye, Isle, Plan, Room, Where, WorldId } from './view';

export { fetchHero };
/** What every step down leaves out. */
const LEVELS = [{ dpr: 1.6, samples: 4, fancy: true, sky: 2048, shadow: 4096, clouds: 12 }, { dpr: 1.3, samples: 4, fancy: true, sky: 2048, shadow: 4096, clouds: 9 }, { dpr: 1, samples: 4, fancy: true, sky: 2048, shadow: 2048, clouds: 7 }, { dpr: 1, samples: 0, fancy: false, sky: 1024, shadow: 2048, clouds: 5 }];
const ASKED = new URLSearchParams(location.search).get('level'), PINNED = ASKED !== null;
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** The film for each world: glow, from how bright on, light, colour. */
const FILM: Record<WorldId, [number, number, number, number]> = { city: [1.5, 1.0, 1.1, 1.1], sky: [1.0, 1.45, 0.86, 1.24] };
const TURN: Record<'door' | 'sea' | 'isle', number> = { door: 0.24, sea: 0.4, isle: 0.62 };

export class World {
  readonly canvas: HTMLCanvasElement; onLost: () => void = () => {}; onReady: () => void = () => {};
  /** This device will never be quick enough: no second try. */
  tooSlow = false; private pace = new Pace();
  private gl: THREE.WebGLRenderer; private lens: Lens; private shared = newShared(); private camera = new THREE.PerspectiveCamera(32, 1, 2, 9000); private realm: Realm | null = null; private world: WorldId = 'city'; private stand: Stand;
  private plan: Plan = planFor(1194, 834, 'side', 'city'); private room: Room = { x: 0, y: 0, w: 1194, h: 834 }; private where: Where = 'sea'; private eye: Eye = this.plan.home; private from: Eye = this.eye; private goal: Eye = this.eye; private flight = 1; private flightTime = 1;
  private time = 4; private last = 0; private raf = 0; private seen = 0; private slow = 0; private level = PINNED ? clamp(Number(ASKED) || 0, 0, 3) : 0; private dpr = 0; private w = 0; private h = 0; private odd = 0; private busyTill = 0; private pending = 0; private held = false; private gone = false; private drag = { x: 0, y: 0, tx: 0, ty: 0 };
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas; const gl = (this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }));
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!this.gone) this.onLost(); }, { once: true });
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.info.autoReset = false; this.lens = new Lens(gl); this.lens.grain = 0.012; this.lens.fancy = LEVELS[this.level].fancy; this.shared.bumps.value = paint(gl, 'bumps', 512).normal; this.stand = new Stand(this.shared, this.room);
  }

  // ── what the page asks for ──
  /** Builds the world she is in (about a third of a second). The makers are fetched separately, so only one is loaded. */
  async enter(world: WorldId, me: Me, show = false) {
    const L = LEVELS[this.level], o = { sky: L.sky, shadow: L.shadow, clouds: L.clouds }, make = world === 'city' ? (await import('./city')).makeCity : (await import('./skies')).makeSkies; await fetchHero(world, me.who); if (this.gone) return;
    if (!this.realm || world !== this.world) { this.realm?.dispose(); this.gl.renderLists.dispose(); this.realm = make(this.gl, o); this.world = world; [this.lens.bloom, this.lens.from, this.lens.light, this.lens.vivid] = FILM[world]; this.stand.scene.environment = this.realm.env; }
    await this.stand.wear(world, me.who, coatOf(me.coat).color, show); this.seen = Math.min(this.seen, 1); this.wake(2);
  }
  get at(): WorldId { return this.world; }
  wear(me: Me) { return this.stand.wear(this.world, me.who, coatOf(me.coat).color, true).then(() => this.wake(2)); }
  size(plan: Plan, room: Room, stand: Room) { this.plan = plan; this.room = room; this.goal = this.eye = this.from = eyeFor(this.where, plan, room); this.flight = 1; this.realm?.lay(plan.at); this.stand.go(stand, this.turn(), 0); this.wake(0.6); }
  go(where: Where, room: Room, stand: Room, quick = false) {
    const was = this.where; this.where = where; this.room = room; this.from = this.eye; this.goal = eyeFor(where, this.plan, room); this.flight = 0; this.flightTime = was === 'door' || where === 'door' ? 1.5 : 1.25; const now = quick || REDUCED(); if (now) { this.eye = this.from = this.goal; this.flight = 1; }
    this.stand.go(stand, this.turn(), now ? 0 : this.flightTime * 0.92); if (!now && was === 'door') this.stand.feel('happy', 1.6); this.wake(3);
  }
  private turn() { return TURN[this.where === 'door' || this.where === 'sea' ? this.where : 'isle']; }
  poke(isle: Isle) { this.realm?.poke(isle); this.stand.feel('wink', 1.4); this.wake(1.6); }
  cheer(m?: Mood) { this.stand.cheer(m); this.wake(2.4); }
  feel(m: Mood, s?: number) { this.stand.feel(m, s); this.wake(s ?? 2); }
  /** The world leans a little after her finger. */
  lean(x: number, y: number) { this.drag.tx = clamp(x, -1, 1); this.drag.ty = clamp(y, -1, 1); this.wake(1); }

  start() { if (this.raf || this.gone) return; this.last = 0; const run = (now: number) => { this.raf = requestAnimationFrame(run); this.draw(now); }; this.raf = requestAnimationFrame(run); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** Tests and pictures: time stands still until step() moves it. */
  hold(on = true) { this.held = on; }
  step(seconds: number) { for (let t = 0; t < seconds; t += 1 / 60) this.move(1 / 60); this.odd = 0; this.shoot(); }
  info() { return { level: this.level, dpr: this.dpr, calls: this.gl.info.render.calls, triangles: this.gl.info.render.triangles, flight: this.flight, where: this.where, world: this.world, hero: this.stand.info() }; }
  dispose() { this.gone = true; this.stop(); this.lens.dispose(); this.stand.dispose(); this.realm?.dispose(); this.gl.dispose(); this.gl.forceContextLoss(); }

  // ── every picture ──
  private wake(s: number) { this.busyTill = Math.max(this.busyTill, this.time + s); }
  private draw(now: number) {
    if (this.held || this.gone || !this.realm || !this.stand.ready) return; const raw = this.last ? (now - this.last) / 1000 : 0; this.last = now;
    // Nothing going on: every second picture is enough for water and clouds, and every third when nobody has touched anything for a while. Saves the battery.
    const live = this.flight < 1 || this.stand.busy || this.time < this.busyTill; this.odd++; this.pending += Math.min(0.1, raw); if (!live && this.odd % (this.time - this.busyTill > 25 ? 3 : 2) && this.seen > 4) return;
    safely(this.gl, () => { this.tune(raw); if (this.gone) return; this.move(Math.min(0.066, this.pending)); this.pending = 0; this.shoot(); }, () => this.onLost());
  }
  private move(dt: number) {
    const still = REDUCED(), T = (this.time += dt); this.shared.time.value = still ? 0 : T;
    if (this.flight < 1) { this.flight = Math.min(1, this.flight + dt / this.flightTime); this.eye = this.flight >= 1 ? this.goal : between(this.from, this.goal, smooth(this.flight)); }
    this.drag.x += (this.drag.tx - this.drag.x) * Math.min(1, dt * 3); this.drag.y += (this.drag.ty - this.drag.y) * Math.min(1, dt * 3); this.realm?.tick(still ? 4 : T, dt, still); this.stand.move(T, dt, still, this.drag);
  }
  private shoot() {
    const { w, h } = this.plan, L = LEVELS[this.level], d = Math.min(window.devicePixelRatio || 1, L.dpr), still = REDUCED(), r = this.realm; if (!w || !h || !r) return;
    if (w !== this.w || h !== this.h || d !== this.dpr) { this.w = w; this.h = h; this.dpr = d; this.gl.setPixelRatio(d); this.gl.setSize(w, h, false); this.lens.size(Math.round(w * d), Math.round(h * d), L.samples); }
    const e = this.eye, c = this.camera, sway = still ? 0 : Math.sin(this.time * 0.21) * 0.006, near = e.far < 700 ? 1 : 0.35, yaw = e.yaw + sway - this.drag.x * 0.03 * near, pitch = e.pitch + this.drag.y * 0.016 * near, cp = Math.cos(pitch); c.fov = e.fov; c.aspect = w / h; c.near = Math.max(2, Math.min(40, e.far * 0.05)); c.position.set(e.to[0] + Math.sin(yaw) * cp * e.far, e.to[1] + Math.sin(pitch) * e.far, e.to[2] + Math.cos(yaw) * cp * e.far); c.lookAt(...e.to); c.setViewOffset(w, h, e.shift[0], e.shift[1], w, h); c.updateMatrixWorld(); r.sky.position.copy(c.position);
    // At the front door the world behind the hero is a little soft.
    const door = this.where === 'door' ? smooth(this.flight) : 1 - Math.min(1, this.flight * 2), at = this.stand.info().room; this.lens.focus.set((at.x + at.w / 2) / w, 1 - (at.y + at.h * 0.5) / h, this.where === 'door' || (this.flight < 0.5 && door > 0 && this.goal === this.plan.home && this.from !== this.plan.home && this.flightTime === 1.5) ? 0.8 * door : 0); this.lens.band.set(-0.3, 1.3);
    this.gl.info.reset(); r.before?.(this.gl, c, this.level); this.stand.sparks.show(); this.lens.shoot(r.scene, c, still ? 0 : this.time, { scene: this.stand.scene, camera: this.stand.aim(w, h, this.drag) });
    if (this.seen++ === 1) { if (this.gl.info.programs?.some(q => (q as unknown as { diagnostics?: { runnable: boolean } }).diagnostics?.runnable === false) || this.blank()) { this.onLost(); return; } this.onReady(); }
  }
  /** Everybody gets this page: a chip that says all is well and still draws nothing must not leave her in the dark. One line of the picture, looked at once. */
  private blank() { const c = this.gl.getContext(), W = c.drawingBufferWidth, line = new Uint8Array(W * 4); c.readPixels(0, Math.round(c.drawingBufferHeight * 0.7), W, 1, c.RGBA, c.UNSIGNED_BYTE, line); return !line.some((v, i) => i % 4 < 3 && v > 12); }
  private tune(raw: number) {
    if (!PINNED && this.seen > 2 && this.pace.hopeless(raw)) { this.tooSlow = true; this.onLost(); return; }
    if (PINNED || raw > 1.5 || this.seen < 14) return;
    const last = this.level >= LEVELS.length - 1, busy = this.flight < 1 || this.time < this.busyTill; this.slow = clamp(this.slow + (raw > (last ? 1 / 15 : 1 / 42) ? Math.min(raw, 0.5) * (busy ? 1 : 0.6) : -raw * 1.2), 0, 9); if (this.slow < (last ? 3 : 1.5)) return; this.slow = 0;
    if (last) { this.tooSlow = true; this.onLost(); return; } this.seen = 4; this.level++; this.dpr = 0; this.lens.fancy = LEVELS[this.level].fancy;
  }
}
