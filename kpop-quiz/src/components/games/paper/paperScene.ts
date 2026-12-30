// Draws a round of Paper Clash: a sheet of paper on a desk, painted land with a pattern for every player.
// It only reads the world; new land washes in from where the loop was closed.
import { Bits, REDUCED, Shake, Sprites, TAU, Words, alpha, ball, box, circle, clamp, dark, light, poly, stamp } from '../art/kit';
import type { Ctx } from '../art/kit';
import { SAFE_START_TICKS, arenaRadius, isSafe, percentOf } from '../paperClashLogic';
import type { GameEvent, Player, World } from '../paperClashLogic';
import { smoothLoop, traceOutlines } from '../paperClashOutline';
import { GOODY_LOOK, desk, goody, landTile, wood } from './paperArt';

/** Cells across the short side of the screen at the start. */
const VIEW_CELLS = 58;
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
interface Wash { id: number; old: Path2D | null; x: number; y: number; r: number; to: number }
interface Faded { path: Path2D; color: string; t: number }

export class PaperScene {
  private shapes = new Map<number, Path2D>(); private dirty = new Set<number>();
  private tiles = new Map<string, CanvasPattern>(); private floor: CanvasPattern | null = null;
  private art = new Sprites(8);
  private washes: Wash[] = []; private faded: Faded[] = [];
  private bits = new Bits(); private words = new Words(); private shake = new Shake();
  private trail: { x: number; y: number; t: number }[] = [];
  private zoom = 1; private last = 0; private clock = 0;

  reset(w: World) { this.shapes.clear(); this.washes = []; this.faded = []; this.bits.list = []; this.words.list = []; this.trail = []; this.zoom = 1; this.dirty = new Set(w.players.map(p => p.id)); this.trace(w); }

  private trace(w: World) {
    if (!this.dirty.size) return;
    const ids = [...this.dirty]; this.dirty.clear();
    const loops = traceOutlines(w.owner, w.size, ids);
    for (const id of ids) {
      const path = new Path2D();
      for (const loop of loops.get(id) ?? []) {
        // Curves through the middle of every edge, so even a small blob has no corners.
        const s = smoothLoop(loop), n = s.length;
        path.moveTo((s[n - 2] + s[0]) / 2, (s[n - 1] + s[1]) / 2);
        for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; path.quadraticCurveTo(s[i], s[i + 1], (s[i] + s[j]) / 2, (s[i + 1] + s[j + 1]) / 2); }
        path.closePath();
      }
      this.shapes.set(id, path);
    }
  }

  hear(w: World, events: GameEvent[]) {
    const me = w.players[0], still = REDUCED();
    for (const e of events) {
      const p = w.players[e.playerId - 1];
      if (e.type === 'claim') {
        const reach = 20 + Math.sqrt(e.cells ?? 0) * 2.4;
        if (!still) this.washes.push({ id: p.id, old: this.shapes.get(p.id) ?? null, x: p.x, y: p.y, r: 2, to: reach });
        if (p === me) {
          const gain = ((e.cells ?? 0) / w.arenaCells) * 100;
          if (gain >= 0.1) this.words.add(me.x, me.y - 6, `+${gain.toFixed(1)}%`, gain >= 3 ? '#ffd43b' : '#fff', gain >= 3 ? 5.4 : 4, 1.4);
          this.bits.burst(me.x, me.y, [me.color, light(me.color, 0.5), '#fff'], 22, { speed: 34, size: 1.1, life: 0.8, kind: gain >= 3 ? 'star' : 'dot' });
          if (gain >= 3) this.shake.hit(4);
        }
      } else if (e.type === 'death') {
        const path = this.shapes.get(p.id); if (path) this.faded.push({ path, color: p.color, t: 0 });
        this.bits.burst(p.x, p.y, [p.color, light(p.color, 0.45), '#fff'], 34, { speed: 46, size: 1.6, life: 1, kind: 'star' }); this.bits.ring(p.x, p.y, p.color, 16, 0.6); this.bits.ring(p.x, p.y, '#fff', 11, 0.5);
        if (e.byId === 1 && p !== me) { this.words.add(me.x, me.y - 7, `${p.name} is out!`, '#ffd43b', 4.6, 1.6); this.shake.hit(9); }
        if (p === me) this.shake.hit(13);
      } else if (e.goody) { this.bits.burst(me.x, me.y, [GOODY_LOOK[e.goody].color, '#fff'], 20, { speed: 34, size: 1.1, kind: 'star' }); this.words.add(me.x, me.y - 7, GOODY_LOOK[e.goody].label, '#fff', 4.2, 1.4); }
      // Old outlines are kept by the wash before the new ones are traced.
      for (const id of e.touched ?? []) this.dirty.add(id);
    }
    if (events.length) this.trace(w);
  }
  drop(x: number, y: number) { this.trail.push({ x, y, t: 0 }); }

  draw(c: Ctx, v: { w: number; h: number; dpr: number }, w: World | null, o: { alpha: number; moving: boolean; trail: string; skin: HTMLCanvasElement | null; map: HTMLCanvasElement }) {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.clock += dt;
    const t = this.clock;
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    if (!w) { c.fillStyle = '#d9a066'; c.fillRect(0, 0, v.w, v.h); return; }
    this.bits.step(dt); this.words.step(dt); this.shake.step(dt);
    const me = w.players[0], at = (p: Player) => ({ x: p.prevX + (p.x - p.prevX) * o.alpha, y: p.prevY + (p.y - p.prevY) * o.alpha });
    this.zoom += (1 + Math.min(0.7, percentOf(w, 1) / 35) - this.zoom) * Math.min(1, dt * 2);
    const cs = Math.min(v.w, v.h * 1.1) / (VIEW_CELLS * this.zoom), f = at(me), [jx, jy] = this.shake.at;
    const ox = v.w / 2 - f.x * cs + jx, oy = v.h / 2 - f.y * cs + jy;
    this.art.size(cs * v.dpr);
    c.setTransform(v.dpr * cs, 0, 0, v.dpr * cs, v.dpr * ox, v.dpr * oy);
    const x0 = -ox / cs, y0 = -oy / cs, vw = v.w / cs, vh = v.h / cs, m = w.size / 2, R = arenaRadius(w.size);

    // The desk, only where the sheet doesn't cover it.
    if (Math.hypot(f.x - m, f.y - m) + Math.hypot(vw, vh) / 2 > R - 2) {
      if (!this.floor) { this.floor = c.createPattern(wood(6), 'repeat'); this.floor?.setTransform(new DOMMatrix().scale(1 / 6)); }
      c.fillStyle = this.floor ?? '#d9a066'; c.fillRect(x0 - 2, y0 - 2, vw + 4, vh + 4);
      desk(c, w.size, R);
      c.fillStyle = 'rgba(60,30,12,.3)'; circle(c, m + 1, m + 2.2, R + 1.4); c.fill();
    }
    c.fillStyle = '#fffdf6'; circle(c, m, m, R + 1); c.fill();
    c.save(); circle(c, m, m, R + 1); c.clip();
    c.strokeStyle = 'rgba(120,170,220,.32)'; c.lineWidth = 0.16; c.beginPath();
    for (let x = Math.max(0, Math.floor(x0 / 6) * 6); x < Math.min(w.size, x0 + vw); x += 6) { c.moveTo(x, y0); c.lineTo(x, y0 + vh); }
    for (let y = Math.max(0, Math.floor(y0 / 6) * 6); y < Math.min(w.size, y0 + vh); y += 6) { c.moveTo(x0, y); c.lineTo(x0 + vw, y); }
    c.stroke(); c.restore();
    c.strokeStyle = '#ff6b8b'; c.lineWidth = 1; c.setLineDash([3.2, 2.4]); circle(c, m, m, R + 0.2); c.stroke(); c.setLineDash([]);

    // Land that was lost fades away.
    for (const q of this.faded) { q.t += dt; c.globalAlpha = Math.max(0, 1 - q.t / 0.7) * 0.8; c.fillStyle = q.color; c.fill(q.path); }
    c.globalAlpha = 1; this.faded = this.faded.filter(q => q.t < 0.7);
    const depth = 7 / cs;
    for (const p of w.players) {
      const path = this.shapes.get(p.id); if (!path || !w.counts[p.id]) continue;
      const wash = this.washes.find(q => q.id === p.id);
      if (!wash) { this.land(c, path, p, depth); continue; }
      wash.r += dt * Math.max(60, wash.to * 2.6);
      if (wash.old) this.land(c, wash.old, p, depth);
      c.save(); circle(c, wash.x, wash.y, wash.r); c.clip(); this.land(c, path, p, depth); c.restore();
      c.save(); c.clip(path); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.4; circle(c, wash.x, wash.y, wash.r); c.stroke(); c.restore();
    }
    this.washes = this.washes.filter(q => q.r < q.to * 1.6 + 30);

    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const p of w.players) {
      if (!p.alive || p.trailPath.length < 2) continue;
      const tp = p.trailPath, h = at(p), line = (dy: number) => { c.beginPath(); c.moveTo(tp[0], tp[1] + dy); for (let i = 2; i < tp.length - 2; i += 2) c.lineTo(tp[i], tp[i + 1] + dy); c.lineTo(h.x, h.y + dy); };
      c.strokeStyle = dark(p.color, 0.35); c.lineWidth = 2; line(depth * 0.55); c.stroke();
      c.strokeStyle = p.color; line(0); c.stroke();
      c.strokeStyle = light(p.color, 0.55); c.lineWidth = 0.55; c.setLineDash([1.6, 1.8]); line(-0.2); c.stroke(); c.setLineDash([]);
    }
    if (o.trail) {
      c.font = `2.6px ${EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const q of this.trail) { q.t += dt; c.globalAlpha = Math.max(0, 1 - q.t / 1.2) * 0.9; c.fillText(o.trail, q.x, q.y); }
      c.globalAlpha = 1; this.trail = this.trail.filter(q => q.t < 1.2);
    }
    for (const g of w.goodies) { const s = 1 + (REDUCED() ? 0 : 0.06 * Math.sin(t * 4 + g.x)); c.fillStyle = alpha(GOODY_LOOK[g.kind].color, 0.25); circle(c, g.x, g.y, 4 * s); c.fill(); stamp(c, this.art.get(`g${g.kind}`, 7, 7, k => { k.scale(2.6, 2.6); goody(k, g.kind); }), g.x, g.y, s); }

    const top = w.players.filter(p => p.alive).sort((a, b) => w.counts[b.id] - w.counts[a.id])[0], cold = w.tick < w.snowUntil;
    for (const p of [...w.players.slice(1), me]) if (p.alive) this.token(c, w, p, at(p), { cs, t, crown: p === top, cold: cold && p !== me, skin: p === me ? o.skin : null });
    this.bits.draw(c); this.words.draw(c, 4);

    // The little map
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    const d = Math.min(124, v.w * 0.24), mx = v.w - d - 14, my = v.h - d - 14;
    c.fillStyle = 'rgba(38,20,70,.8)'; circle(c, mx + d / 2, my + d / 2, d / 2 + 5); c.fill();
    c.save(); circle(c, mx + d / 2, my + d / 2, d / 2); c.clip(); c.fillStyle = '#fffdf6'; c.fillRect(mx, my, d, d); c.imageSmoothingEnabled = true; c.drawImage(o.map, mx, my, d, d); c.restore();
    for (const g of w.goodies) { c.fillStyle = GOODY_LOOK[g.kind].color; circle(c, mx + (g.x / w.size) * d, my + (g.y / w.size) * d, 3); c.fill(); }
    for (const p of [...w.players.slice(1), me]) if (p.alive) { c.fillStyle = p.color; c.strokeStyle = p === me ? '#2b1650' : '#fff'; c.lineWidth = p === me ? 2.5 : 1.5; circle(c, mx + (p.x / w.size) * d, my + (p.y / w.size) * d, p === me ? 5 : 3.2); c.fill(); c.stroke(); }
  }

  private land(c: Ctx, path: Path2D, p: Player, depth: number) {
    const key = `${p.id}${p.color}`; let fill = this.tiles.get(key);
    if (!fill) { const k = c.createPattern(landTile(p.color, p.id - 1, 10), 'repeat'); k?.setTransform(new DOMMatrix().scale(0.1)); if (k) this.tiles.set(key, fill = k); }
    c.save(); c.translate(0, depth); c.fillStyle = dark(p.color, 0.38); c.fill(path); c.restore();
    c.fillStyle = fill ?? p.color; c.fill(path);
    c.strokeStyle = light(p.color, 0.5); c.lineWidth = 0.4; c.lineJoin = 'round'; c.stroke(path);
  }

  private token(c: Ctx, w: World, p: Player, at: { x: number; y: number }, o: { cs: number; t: number; crown: boolean; cold: boolean; skin: HTMLCanvasElement | null }) {
    const r = 2.9, { x, y } = at, fast = p.isHuman && w.tick < w.boltUntil;
    if (fast) for (let i = 1; i < 5; i++) { c.globalAlpha = 0.4 - i * 0.08; c.fillStyle = '#ffd43b'; circle(c, x - Math.cos(p.heading) * i * 1.5, y - Math.sin(p.heading) * i * 1.5, r * (1 - i * 0.12)); c.fill(); }
    c.globalAlpha = 1;
    c.save(); c.translate(x, y); c.rotate(p.heading); c.fillStyle = '#fff'; c.strokeStyle = dark(p.color, 0.45); c.lineWidth = 0.35; c.lineJoin = 'round'; poly(c, [[r + 2, 0], [r - 0.2, -1.5], [r - 0.2, 1.5]]); c.fill(); c.stroke(); c.restore();
    c.fillStyle = 'rgba(40,20,60,.3)'; circle(c, x + 0.3, y + 0.9, r); c.fill();
    c.fillStyle = ball(c, x, y, r, p.color, 0.3); circle(c, x, y, r); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = p.isHuman ? 0.55 : 0.4; c.stroke();
    if (o.skin) { c.save(); circle(c, x, y, r - 0.25); c.clip(); c.imageSmoothingEnabled = false; c.drawImage(o.skin, x - r, y - r, r * 2, r * 2); c.imageSmoothingEnabled = true; c.restore(); }
    else { c.font = `3.7px ${EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(p.emoji, x, y + 0.25); }
    if (o.cold) { c.fillStyle = 'rgba(170,226,255,.55)'; circle(c, x, y, r + 0.5); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.4; c.stroke(); }
    if (o.crown) { c.fillStyle = '#ffd43b'; c.strokeStyle = '#a85b00'; c.lineWidth = 0.22; c.lineJoin = 'round'; const k = y - r - 0.1; poly(c, [[x - 1.5, k + 0.5], [x - 1.8, k - 1.5], [x - 0.8, k - 0.6], [x, k - 1.9], [x + 0.8, k - 0.6], [x + 1.8, k - 1.5], [x + 1.5, k + 0.5]]); c.fill(); c.stroke(); }
    if (p.isHuman && isSafe(w, p)) {
      const left = clamp((p.safeUntil - w.tick) / SAFE_START_TICKS), b = r + 1.6;
      c.fillStyle = 'rgba(150,222,255,.32)'; circle(c, x, y, b); c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.35; c.stroke();
      c.strokeStyle = '#4dabf7'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y, b, -Math.PI / 2, -Math.PI / 2 + TAU * left); c.stroke();
    }
    const k = 1 / o.cs, tag = p.isHuman ? p.name || 'You' : p.name; c.font = `800 ${14 * k}px Nunito, sans-serif`;
    const tw = c.measureText(tag).width + 14 * k, ty = y - r - (o.crown ? 2.4 : 0.6) - 13 * k; c.fillStyle = p.isHuman ? '#fff' : 'rgba(38,20,70,.72)'; box(c, x - tw / 2, ty - 10 * k, tw, 20 * k, 10 * k); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = p.isHuman ? '#2b1650' : '#fff'; c.fillText(tag, x, ty + 1 * k);
  }
}
