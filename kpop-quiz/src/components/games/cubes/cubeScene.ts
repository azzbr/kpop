// Draws Cube Crunch: the board, the three pieces, Crunch, and everything that pops. It only reads the game.
import { Bits, REDUCED, Shake, Sprites, Words, backOut, box, canvas, circle, clamp, down, easeOut, lerp, oval, stamp } from '../art/kit';
import type { Ctx } from '../art/kit';
import { BOARD, COLORS, CRUNCH_LINES, fitsAnywhere, shapeSize, wouldClear } from '../blockBlastLogic';
import type { BlastState, Piece, Shape } from '../blockBlastLogic';
import { bunting, crunchy, cube, playroom } from './cubeArt';

export interface Spot { x: number; y: number; w: number; h: number }
export interface Plan { cell: number; board: Spot; slots: Spot[]; crunch: Spot; wide: boolean; head: number; table: number }
export type Held = { kind: 'piece'; slot: number; x: number; y: number } | { kind: 'crunch'; x: number; y: number } | null;
/** How far above the finger the held piece floats, so the hand never hides it. */
export const LIFT = 84;

/** Where everything goes. The board is as big as the screen allows; the pieces lie below it or beside it. */
export function plan(w: number, h: number): Plan {
  const wide = w > h * 1.15, head = Math.min(104, Math.max(74, h * 0.105)), m = 12;
  if (wide) {
    const side = Math.max(150, Math.min(260, w * 0.24)), size = Math.min(h - m * 2, w - side * 2 - m * 4), cell = Math.floor((size - 16) / BOARD), b = cell * BOARD + 16;
    const x = (w - b) / 2, y = (h - b) / 2, sx = x + b + m * 1.5, sw = Math.min(side, w - sx - m), sh = b / 3;
    return { wide, cell, head, table: h * 0.55, board: { x, y, w: b, h: b }, slots: [0, 1, 2].map(i => ({ x: sx, y: y + i * sh, w: sw, h: sh })), crunch: { x: Math.max(m, x - m * 1.5 - side), y: y + b - Math.min(side, b * 0.42), w: Math.min(side, x - m * 2.5), h: Math.min(side, b * 0.42) } };
  }
  const tray = Math.max(118, Math.min(h * 0.24, (w - m * 2) / 3 + 10)), size = Math.min(w - m * 2, h - head - tray - m * 3), cell = Math.floor((size - 16) / BOARD), b = cell * BOARD + 16;
  const spare = h - head - b - tray - m * 2, x = (w - b) / 2, y = head + Math.max(0, spare * 0.4), ty = y + b + m + Math.max(0, spare * 0.25), tw = Math.min(w - m * 2, b * 1.12), tx = (w - tw) / 2;
  return { wide, cell, head, table: y + b * 0.55, board: { x, y, w: b, h: b }, slots: [0, 1, 2].map(i => ({ x: tx + (i * tw) / 3, y: ty, w: tw / 3, h: tray })), crunch: { x: x + b - head * 1.12, y: y - head, w: head * 1.12, h: head } };
}

interface Gone { index: number; color: number; at: number; t: number }

export class CubeScene {
  plan: Plan = plan(800, 1000);
  private art = new Sprites(90); private back: HTMLCanvasElement | null = null; private key = '';
  private bits = new Bits(); private words = new Words(); private shake = new Shake();
  private gone: Gone[] = []; private landed = new Map<number, number>(); private dealt = 0; private back2 = new Map<number, { x: number; y: number; t: number }>();
  private bite: { x: number; y: number; t: number } | null = null; private fill = 0; private last = 0; private clock = 0;
  private glow = 0;

  reset() { this.bits.list = []; this.words.list = []; this.gone = []; this.landed.clear(); this.back2.clear(); this.bite = null; this.fill = 0; this.dealt = 0; this.glow = 0; }
  deal() { this.dealt = 0; }
  /** The grey wave when nothing fits any more. */
  stuck() { this.fill = 0.001; }

  centre(index: number): [number, number] { const { board: b, cell } = this.plan; return [b.x + 8 + ((index % BOARD) + 0.5) * cell, b.y + 8 + (Math.floor(index / BOARD) + 0.5) * cell]; }

  place(cells: number[]) { for (const i of cells) this.landed.set(i, 0); }
  clear(cells: { index: number; color: number }[], from: number, say: string[], big: number) {
    const [fx, fy] = this.centre(from), cell = this.plan.cell;
    for (const c of cells) { const [x, y] = this.centre(c.index); this.gone.push({ ...c, at: Math.hypot(x - fx, y - fy) / cell * 0.035, t: 0 }); }
    const b = this.plan.board, x = clamp(fx, b.x + b.w * 0.25, b.x + b.w * 0.75), y = clamp(fy - cell, b.y + cell, b.y + b.h - cell);
    say.forEach((text, i) => this.words.add(x, y + i * cell * 0.75, text, i ? '#ffe066' : '#fff', Math.min(58, cell * (i ? 0.5 : 0.62) * (1 + big * 0.08)), 1.35));
    if (big > 1) this.shake.hit(3 + big * 2);
    this.glow = 1;
  }
  clean() { const b = this.plan.board, cx = b.x + b.w / 2, cy = b.y + b.h / 2; for (let i = 0; i < 3; i++) this.bits.burst(cx, cy, COLORS.slice(1), 46, { speed: 500 + i * 160, size: 12, life: 1.4, kind: i % 2 ? 'dot' : 'star' }); this.words.add(cx, cy, 'All clean! +100', '#ffe066', Math.min(64, b.w * 0.09), 2); }
  hungry() { const s = this.plan.crunch; this.bits.burst(s.x + s.w / 2, s.y + s.h / 2, ['#ffd43b', '#fff', '#b197fc'], 22, { speed: 260, size: 8, kind: 'star' }); }
  eat(index: number, eaten: { index: number; color: number }[]) { const [x, y] = this.centre(index); this.bite = { x, y, t: 0 }; for (const e of eaten) { const [ex, ey] = this.centre(e.index); this.gone.push({ ...e, at: 0.16 + Math.hypot(ex - x, ey - y) / this.plan.cell * 0.05, t: 0 }); } this.words.add(x, y - this.plan.cell * 1.9, 'Nom nom!', '#ffe066', Math.min(54, this.plan.cell * 0.6), 1.2); }
  /** A piece that didn't fit floats back to its place. */
  comeBack(slot: number, x: number, y: number) { this.back2.set(slot, { x, y, t: 0 }); }

  draw(c: Ctx, v: { w: number; h: number; dpr: number }, g: BlastState | null, held: Held, aim: { row: number; col: number; fits: boolean } | null) {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.clock += dt; this.dealt += dt;
    const t = this.clock, still = REDUCED();
    const key = [v.w, v.h, v.dpr].join();
    if (key !== this.key || !this.back) {
      this.key = key; this.plan = plan(v.w, v.h); this.art.size(this.plan.cell * v.dpr);
      const k = this.back = canvas(v.w * v.dpr, v.h * v.dpr), b = k.getContext('2d')!; b.scale(v.dpr, v.dpr); this.room(b, v.w, v.h);
    }
    const { cell, board: b, slots, crunch: cr } = this.plan;
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); c.drawImage(this.back, 0, 0, v.w, v.h);
    const [jx, jy] = this.shake.at; c.translate(jx, jy);
    this.bits.step(dt); this.words.step(dt); this.shake.step(dt); this.glow = Math.max(0, this.glow - dt * 1.6);
    if (!g) return;
    if (this.glow) { c.save(); c.globalAlpha = this.glow * 0.8; c.strokeStyle = '#fff3a3'; c.lineWidth = 10; box(c, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 24); c.stroke(); c.restore(); }

    // The board, with what a drop here would do.
    const piece = held?.kind === 'piece' ? g.tray[held.slot] : null, lit = piece && aim?.fits ? wouldClear(g.board, piece.shape, aim.row, aim.col) : null;
    for (let i = 0; i < BOARD * BOARD; i++) {
      const col = g.board[i], [x, y] = this.centre(i);
      if (!col) { if (lit?.has(i)) { c.fillStyle = 'rgba(255,232,120,.55)'; box(c, x - cell * 0.46, y - cell * 0.46, cell * 0.92, cell * 0.92, cell * 0.16); c.fill(); } continue; }
      let s = 1; const l = this.landed.get(i);
      if (l !== undefined) { const u = l + dt; if (u > 0.3) this.landed.delete(i); else this.landed.set(i, u); s = still ? 1 : lerp(0.72, 1, backOut(u / 0.3)); }
      const grey = this.fill > 0 && Math.floor(i / BOARD) > BOARD - this.fill * (BOARD + 1), happy = lit?.has(i);
      this.cube(c, x, y - (happy && !still ? Math.abs(Math.sin(t * 9 + i)) * cell * 0.05 : 0), col, s, happy ? 'open' : grey ? 'worried' : undefined, grey);
    }
    if (this.fill) this.fill = Math.min(1, this.fill + dt / 0.8);
    if (piece && aim) for (const [dr, dc] of piece.shape) {
      const r = aim.row + dr, k = aim.col + dc; if (r < 0 || k < 0 || r >= BOARD || k >= BOARD) continue;
      const [x, y] = this.centre(r * BOARD + k);
      if (aim.fits) { c.globalAlpha = 0.5; this.cube(c, x, y, piece.color, 1); c.globalAlpha = 1; } else { c.strokeStyle = 'rgba(224,49,49,.75)'; c.lineWidth = 3; box(c, x - cell * 0.42, y - cell * 0.42, cell * 0.84, cell * 0.84, cell * 0.16); c.stroke(); }
    }
    if (held?.kind === 'crunch' && aim) { const [x, y] = this.centre(aim.row * BOARD + aim.col), R = cell * 1.5; c.fillStyle = aim.fits ? 'rgba(139,92,246,.35)' : 'rgba(224,49,49,.25)'; c.strokeStyle = aim.fits ? '#fff' : '#e03131'; c.lineWidth = 5; c.setLineDash([14, 9]); c.lineDashOffset = still ? 0 : -t * 30; box(c, x - R, y - R, R * 2, R * 2, cell * 0.24); c.fill(); c.stroke(); c.setLineDash([]); }

    for (const q of this.gone) {
      q.t += dt; const u = (q.t - q.at) / 0.24, [x, y] = this.centre(q.index);
      if (u < 0) this.cube(c, x, y, q.color, 1, 'open'); else if (u < 1) { c.globalAlpha = 1 - u * u; this.cube(c, x, y - u * cell * 0.25, q.color, 1 + u * 0.35, 'open'); c.globalAlpha = 1; }
      if (u >= 0 && q.t - dt < q.at) this.bits.burst(x, y, [COLORS[q.color], '#fff', '#ffe066'], 6, { speed: cell * 4, size: cell * 0.11, life: 0.6, g: cell * 7, up: cell * 1.5, kind: q.index % 2 ? 'star' : 'dot' });
    }
    this.gone = this.gone.filter(q => q.t - q.at < 0.24);

    // The three pieces
    slots.forEach((s, i) => {
      const p = g.tray[i]; if (!p || (held?.kind === 'piece' && held.slot === i)) return;
      const fits = fitsAnywhere(g.board, p.shape), z = this.trayCell(s), u = still ? 1 : backOut(clamp((this.dealt - i * 0.08) / 0.35)), cb = this.back2.get(i);
      let x = s.x + s.w / 2, y = s.y + s.h / 2, k = z;
      if (cb) { cb.t += dt / 0.22; const e = easeOut(cb.t); x = lerp(cb.x, x, e); y = lerp(cb.y, y, e); k = lerp(cell, z, e); if (cb.t >= 1) this.back2.delete(i); }
      c.globalAlpha = fits ? 1 : 0.42; this.piece(c, p, x, y, k * Math.max(0.01, u), fits ? (Math.sin(t * 0.9 + p.id * 2) > 0.985 ? 'sleepy' : 'happy') : 'worried', !fits); c.globalAlpha = 1;
    });

    // Crunch
    const ready = g.crunches > 0, eating = !!this.bite, cx = cr.x + cr.w / 2, cy = cr.y + cr.h / 2, R = Math.min(cr.w, cr.h) * 0.4, hop = ready && !still ? Math.abs(Math.sin(t * 4)) * R * 0.14 : 0;
    if (!(held?.kind === 'crunch') && !eating) {
      if (ready) { c.fillStyle = `rgba(255,224,102,${0.4 + 0.2 * Math.sin(t * 5)})`; circle(c, cx, cy, R * 1.28); c.fill(); }
      this.nibbler(c, cx, cy - hop, R, ready ? 0.5 + 0.5 * Math.sin(t * 5) : 0, g.hunger / CRUNCH_LINES, ready);
      if (g.crunches > 1) { c.fillStyle = '#e8364f'; circle(c, cx + R * 0.95, cy - R * 0.85, R * 0.36); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#fff'; c.font = `${R * 0.5}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(g.crunches), cx + R * 0.95, cy - R * 0.83); }
    }
    if (this.bite) { const q = this.bite; q.t += dt; const u = q.t / 0.85; this.nibbler(c, q.x, q.y - cell * 0.1, cell * 1.5 * (u < 0.15 ? backOut(u / 0.15) : u > 0.85 ? 1 - (u - 0.85) / 0.15 : 1), Math.abs(Math.sin(q.t * 11)), 1, true); if (u >= 1) this.bite = null; }

    this.bits.draw(c); this.words.draw(c);
    if (held?.kind === 'piece' && piece) { const { rows } = shapeSize(piece.shape); const y = held.y - LIFT - (rows / 2 - 0.5) * cell; c.save(); c.shadowColor = 'rgba(40,20,70,.45)'; c.shadowBlur = 22; c.shadowOffsetY = 16 * v.dpr; this.piece(c, piece, held.x, y, cell, lit?.size ? 'open' : 'happy', false); c.restore(); }
    if (held?.kind === 'crunch') this.nibbler(c, held.x, held.y - LIFT, cell * 1.15, aim?.fits ? 1 : 0.3, 1, true);
  }

  private trayCell(s: Spot) { return Math.min(this.plan.cell * 0.72, (s.w - 12) / 5, (s.h - 12) / 5); }
  private cube(c: Ctx, x: number, y: number, color: number, scale: number, mood?: 'happy' | 'open' | 'sleepy' | 'worried', grey = false) { stamp(c, this.art.get(`c${color}${mood ?? ''}${grey ? 'g' : ''}`, 1.04, 1.04, q => cube(q, color, mood, grey)), x, y, this.plan.cell * scale); }
  private piece(c: Ctx, p: Piece, x: number, y: number, z: number, mood: 'happy' | 'open' | 'sleepy' | 'worried', grey: boolean) {
    const { rows, cols } = shapeSize(p.shape), at = middle(p.shape);
    p.shape.forEach(([r, k], i) => this.cube(c, x + (k - (cols - 1) / 2) * z, y + (r - (rows - 1) / 2) * z, p.color, z / this.plan.cell, i === at ? mood : undefined, grey));
  }
  private nibbler(c: Ctx, x: number, y: number, r: number, open: number, full: number, ready: boolean) { c.save(); c.translate(x, y); c.scale(r, r); crunchy(c, open, full, ready); c.restore(); }

  private room(c: Ctx, w: number, h: number) {
    const { cell, board: b, slots, table } = this.plan;
    playroom(c, w, h, table); if (h > 520) bunting(c, w);
    c.fillStyle = 'rgba(90,45,20,.3)'; box(c, b.x + 4, b.y + 14, b.w, b.h, 24); c.fill();
    c.fillStyle = down(c, b.y, b.y + b.h, '#fff8ec', '#f3d9b8'); box(c, b.x - 5, b.y - 5, b.w + 10, b.h + 10, 26); c.fill(); c.strokeStyle = '#c98f5a'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#5c4a86'; box(c, b.x + 4, b.y + 4, b.w - 8, b.h - 8, 18); c.fill();
    for (let i = 0; i < BOARD * BOARD; i++) { const [x, y] = this.centre(i), g = cell * 0.46; c.fillStyle = '#4a3a70'; box(c, x - g, y - g, g * 2, g * 2, cell * 0.16); c.fill(); c.fillStyle = (i + Math.floor(i / BOARD)) % 2 ? '#6b5899' : '#64518f'; box(c, x - g, y - g + 3, g * 2, g * 2 - 3, cell * 0.16); c.fill(); }
    for (const s of slots) { c.fillStyle = 'rgba(90,45,20,.22)'; box(c, s.x + 5, s.y + 9, s.w - 10, s.h - 8, 22); c.fill(); c.fillStyle = 'rgba(255,250,240,.88)'; box(c, s.x + 5, s.y + 4, s.w - 10, s.h - 8, 22); c.fill(); }
    if (this.plan.wide) { const s = this.plan.crunch; c.fillStyle = 'rgba(90,45,20,.2)'; oval(c, s.x + s.w / 2, s.y + s.h * 0.9, s.w * 0.4, s.h * 0.08); c.fill(); }
  }
}

/** The square of a shape that gets the face: the one nearest its middle. */
function middle(shape: Shape): number {
  const r = shape.reduce((n, p) => n + p[0], 0) / shape.length, k = shape.reduce((n, p) => n + p[1], 0) / shape.length;
  let best = 0; shape.forEach((p, i) => { if (Math.hypot(p[0] - r, p[1] - k) < Math.hypot(shape[best][0] - r, shape[best][1] - k) - 0.01) best = i; });
  return best;
}
