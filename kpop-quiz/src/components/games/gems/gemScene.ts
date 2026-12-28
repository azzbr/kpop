// Gem Match's pictures: the board, falling gems, blasts and sparks. It gets a move's steps
// (gemMatchLogic.play) and shows them one after another; the rules never wait for it.
// Positions on the board are in cells (column, row), effects too; only draw() knows about pixels.
import type { Board, Cell, Pos, Step } from '../gemMatchLogic';
import { GemArt, HUES, paintCave } from './gemArt';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Piece { cell: Cell; x: number; y: number; to: number; vy: number; squash: number; wait: number; pop: number }
interface Shard { x: number; y: number; vx: number; vy: number; r: number; turn: number; spin: number; color: string; life: number; max: number }
interface Glow { kind: 'row' | 'column' | 'ring' | 'ray'; x: number; y: number; x2: number; y2: number; color: string; life: number; max: number; wait: number }
interface Words { x: number; y: number; text: string; color: string; size: number; life: number; max: number }
type Phase =
  | { is: 'idle' }
  | { is: 'swap'; a: Pos; b: Pos; t: number; back: boolean }
  | { is: 'clear'; step: Extract<Step, { type: 'clear' }>; t: number; long: number }
  | { is: 'keys'; step: Extract<Step, { type: 'keys' }>; t: number }
  | { is: 'shuffle'; step: Extract<Step, { type: 'shuffle' }>; t: number }
  | { is: 'fall' };

const SWAP = 9, CLEAR = 15, KEYS = 30, SHUFFLE = 34;

export class GemScene {
  calm = false;
  readonly canvas: HTMLCanvasElement;
  onStep: (s: Step) => void = () => {};
  onSettled: () => void = () => {};
  selected: Pos | null = null;
  hint: [Pos, Pos] | null = null;
  private c: Ctx;
  private art = new GemArt(8);
  private cave: HTMLCanvasElement | null = null;
  private caveFor = '';
  private size = { w: 0, h: 0, dpr: 1 };
  private at = { x: 0, y: 0, s: 40 };
  private n = 7;
  private pieces = new Map<number, Piece>();
  private grid: Cell[][] = [];
  private frost: number[][] = [];
  private steps: Step[] = [];
  private phase: Phase = { is: 'idle' };
  private going = new Map<number, number>(); // gem id → tick it starts to vanish
  private shards: Shard[] = [];
  private glows: Glow[] = [];
  private words: Words[] = [];
  private shakeBy = 0;
  private clock = 0;

  constructor(canvas: HTMLCanvasElement) { this.canvas = canvas; this.c = canvas.getContext('2d', { alpha: false })!; }

  get busy() { return this.phase.is !== 'idle'; }

  /** The canvas in CSS pixels, and the square the board has on it. */
  fit(w: number, h: number, dpr: number, board: { x: number; y: number; s: number }, world: number) {
    if (!w || !h || !board.s) return;
    this.size = { w, h, dpr };
    this.at = { x: board.x, y: board.y, s: board.s / this.n };
    const px = this.at.s * 0.43 * dpr;
    if (Math.abs(px - this.art.px) > 0.5) this.art = new GemArt(px);
    const key = `${w}x${h}x${dpr}:${world}`;
    if (key !== this.caveFor) { this.caveFor = key; this.cave = paintCave(w, h, Math.min(dpr, 1.5), world); }
  }

  /** A new board drops in from above. */
  show(b: Board) {
    this.n = b.size; this.grid = b.grid; this.frost = b.frost.map(r => [...r]);
    this.steps = []; this.going.clear(); this.pieces.clear(); this.shards = []; this.glows = []; this.words = []; this.selected = null; this.hint = null; this.shakeBy = 0;
    b.grid.forEach((row, r) => row.forEach((cell, c) => this.pieces.set(cell.id, { cell, x: c, y: this.calm ? r : r - b.size - 1 - c * 0.12, to: r, vy: 0, squash: 0, wait: 0, pop: 0 })));
    this.phase = { is: 'fall' };
  }

  /** Shows a move. `steps` null: the two gems swap and go back. `before` is the board as it was. */
  move(before: Cell[][], a: Pos, b: Pos, steps: Step[] | null) {
    this.grid = before; this.steps = steps ?? []; this.selected = null; this.hint = null;
    this.phase = { is: 'swap', a, b, t: 0, back: !steps };
  }

  /** Runs until nothing moves any more (tests). */
  finish() { for (let i = 0; i < 20000 && this.busy; i++) this.tick(); }

  say(text: string, color: string, size: number, x = this.n / 2 - 0.5, y = this.n / 2 - 0.5, life = 60) { this.words.push({ x, y, text, color, size, life, max: life }); if (this.words.length > 6) this.words.shift(); }

  private piece = (p: Pos) => this.pieces.get(this.grid[p[0]][p[1]].id);

  private next() {
    const step = this.steps.shift();
    if (!step) { this.phase = { is: 'idle' }; this.onSettled(); return; }
    this.onStep(step);
    if (step.type === 'clear') this.phase = { is: 'clear', step, t: 0, long: this.startClear(step) };
    else if (step.type === 'keys') this.phase = { is: 'keys', step, t: 0 };
    else { this.phase = { is: 'shuffle', step, t: 0 }; this.say('Mixing!', '#ffffff', 0.8); }
  }

  private startClear(step: Extract<Step, { type: 'clear' }>): number {
    let long = CLEAR;
    const wait = new Map<string, number>();
    const later = (p: Pos, t: number) => { const k = p.join(); wait.set(k, Math.min(wait.get(k) ?? 999, t)); };
    step.blasts.forEach((b, i) => {
      const [r, c] = b.at, from = i * 5, cell = step.cleared.find(x => x.at[0] === r && x.at[1] === c)?.cell;
      const color = cell && cell.gem in HUES ? HUES[cell.gem as keyof typeof HUES][1] : '#ffffff';
      if (b.kind === 'beam') {
        this.glows.push({ kind: 'row', x: c, y: r, x2: 0, y2: 0, color, life: 24, max: 24, wait: from }, { kind: 'column', x: c, y: r, x2: 0, y2: 0, color, life: 24, max: 24, wait: from });
        for (let k = 0; k < this.n; k++) { later([r, k], from + Math.abs(k - c) * 2); later([k, c], from + Math.abs(k - r) * 2); }
      } else if (b.kind === 'burst') {
        this.glows.push({ kind: 'ring', x: c, y: r, x2: 0, y2: 0, color, life: 26, max: 26, wait: from });
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (Math.abs(dr) + Math.abs(dc) <= 2) later([r + dr, c + dc], from + (Math.abs(dr) + Math.abs(dc)) * 2);
      } else {
        (b.hits ?? []).forEach((h, k) => {
          const t = from + Math.min(22, Math.round(k * 1.5)), hit = this.grid[h[0]][h[1]];
          this.glows.push({ kind: 'ray', x: c, y: r, x2: h[1], y2: h[0], color: hit.gem in HUES ? HUES[hit.gem as keyof typeof HUES][1] : '#fff', life: 20, max: 20, wait: t });
          later(h, t + 4);
        });
      }
      long = Math.max(long, from + CLEAR + (b.kind === 'rainbow' ? 26 : 12));
      if (!this.calm) this.shakeBy = Math.max(this.shakeBy, b.kind === 'rainbow' ? 0.16 : 0.11);
    });
    for (const { at, cell } of step.cleared) this.going.set(cell.id, Math.min(long - 8, wait.get(at.join()) ?? 0));
    const mid = step.cleared.reduce((s, x) => [s[0] + x.at[0], s[1] + x.at[1]], [0, 0]).map(v => v / step.cleared.length);
    this.say(`+${step.points}`, '#fff3b0', 0.5 + Math.min(0.5, step.points / 700), mid[1], mid[0], 50);
    if (step.chain >= 2) this.say(step.chain >= 5 ? 'Unbelievable!' : step.chain === 4 ? 'Fantastic!' : step.chain === 3 ? 'Super chain!' : 'Chain!', '#ffb3e6', 0.75 + step.chain * 0.05, this.n / 2 - 0.5, Math.max(0.6, mid[0] - 1.3), 60);
    if (!this.calm && step.chain >= 3) this.shakeBy = Math.max(this.shakeBy, 0.06);
    return long;
  }

  private shatter(x: number, y: number, cell: Cell) {
    const hue = cell.gem in HUES ? HUES[cell.gem as keyof typeof HUES] : (['#fff', '#ffe066', '#ff8787', '#74c0fc'] as const);
    const n = this.calm ? 2 : this.shards.length > 150 ? 3 : 7;
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(0.03, 0.12), life = rnd(20, 36); this.shards.push({ x: x + Math.cos(a) * 0.2, y: y + Math.sin(a) * 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.05, r: rnd(0.05, 0.13), turn: a, spin: rnd(-0.3, 0.3), color: hue[i % 3], life, max: life }); }
  }

  /** The gems of `after` fall to their places; the new ones come from above the board. */
  private drop(after: Cell[][], made: { at: Pos; cell: Cell }[]) {
    const n = this.n;
    for (let c = 0; c < n; c++) {
      let fresh = 0;
      for (let r = n - 1; r >= 0; r--) {
        const cell = after[r][c], old = this.pieces.get(cell.id), born = made.find(m => m.cell.id === cell.id);
        if (old) old.to = r;
        else if (born) this.pieces.set(cell.id, { cell, x: born.at[1], y: born.at[0], to: r, vy: 0, squash: 0, wait: 0, pop: 1 });
        else { fresh++; this.pieces.set(cell.id, { cell, x: c, y: -fresh - 0.2, to: r, vy: 0, squash: 0, wait: fresh * 1.5, pop: 0 }); }
      }
    }
    this.grid = after;
    const here = new Set(after.flat().map(c => c.id));
    for (const id of this.pieces.keys()) if (!here.has(id)) this.pieces.delete(id);
    this.going.clear();
    this.phase = { is: 'fall' };
  }

  /** One tick, 60 a second. */
  tick() {
    this.clock++;
    const p = this.phase;
    if (p.is === 'swap') {
      p.t++;
      const k = p.t / SWAP, e = k * k * (3 - 2 * k), A = this.piece(p.a), B = this.piece(p.b);
      const way = (q: Piece | undefined, from: Pos, to: Pos) => { if (q) { q.x = from[1] + (to[1] - from[1]) * e; q.y = from[0] + (to[0] - from[0]) * e; } };
      way(A, p.a, p.b); way(B, p.b, p.a);
      if (p.t >= SWAP) {
        const g = this.grid.map(r => [...r]); [g[p.a[0]][p.a[1]], g[p.b[0]][p.b[1]]] = [g[p.b[0]][p.b[1]], g[p.a[0]][p.a[1]]]; this.grid = g;
        if (A) A.to = p.b[0]; if (B) B.to = p.a[0];
        if (p.back) this.phase = { is: 'swap', a: p.a, b: p.b, t: 0, back: false }; else this.next();
      }
    } else if (p.is === 'clear') {
      for (const { at, cell } of p.step.cleared) if (this.going.get(cell.id) === p.t) this.shatter(at[1], at[0], cell);
      if (p.t === 3) for (const [r, c] of p.step.cracked) { this.frost[r][c]--; for (let i = 0; i < (this.calm ? 1 : 5); i++) this.shards.push({ x: c + rnd(-0.4, 0.4), y: r + rnd(-0.4, 0.4), vx: rnd(-0.05, 0.05), vy: rnd(-0.08, 0), r: rnd(0.05, 0.12), turn: rnd(0, TAU), spin: rnd(-0.2, 0.2), color: '#e3f8ff', life: 34, max: 34 }); }
      if (++p.t >= p.long) this.drop(p.step.after, p.step.made);
    } else if (p.is === 'keys') {
      for (const { cell } of p.step.out) { const q = this.pieces.get(cell.id); if (q) { q.pop = Math.min(1, q.pop + 0.05); q.y -= 0.02; } }
      if (p.t === 4) for (const { at } of p.step.out) { this.say('Key!', '#ffe066', 0.8, at[1], at[0] - 0.8); for (let i = 0; i < (this.calm ? 3 : 16); i++) { const a = rnd(0, TAU), v = rnd(0.04, 0.12); this.shards.push({ x: at[1], y: at[0], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.04, r: rnd(0.05, 0.1), turn: a, spin: 0.2, color: i % 2 ? '#ffd43b' : '#fff', life: 40, max: 40 }); } }
      if (++p.t >= KEYS) this.drop(p.step.after, []);
    } else if (p.is === 'shuffle') {
      const mid = this.n / 2 - 0.5;
      if (p.t === SHUFFLE / 2) {
        this.grid = p.step.after;
        this.pieces.clear();
        p.step.after.forEach((row, r) => row.forEach(cell => this.pieces.set(cell.id, { cell, x: mid, y: mid, to: r, vy: 0, squash: 0, wait: 0, pop: 0 })));
      }
      this.grid.forEach((row, r) => row.forEach((cell, c) => {
        const q = this.pieces.get(cell.id); if (!q) return;
        const k = Math.abs(p.t - SHUFFLE / 2) / (SHUFFLE / 2); // 1 at both ends, 0 when all are in the middle
        q.x = mid + (c - mid) * k; q.y = mid + (r - mid) * k;
      }));
      if (++p.t > SHUFFLE) this.phase = { is: 'fall' };
    } else if (p.is === 'fall') {
      let moving = false;
      for (const q of this.pieces.values()) {
        if (q.wait > 0) { q.wait--; moving = true; continue; }
        if (q.y < q.to) {
          q.vy = this.calm ? 0.5 : Math.min(0.42, q.vy + 0.021); q.y += q.vy; moving = true;
          if (q.y >= q.to) { q.y = q.to; q.squash = Math.min(1, q.vy * 3); q.vy = 0; }
        } else if (q.y > q.to) q.y = q.to;
      }
      if (!moving) this.next();
    }

    for (const q of this.pieces.values()) { q.squash = q.squash < 0.02 ? 0 : q.squash * 0.8; if (p.is !== 'keys') q.pop = q.pop < 0.02 ? 0 : q.pop * 0.86; }
    for (const s of this.shards) { s.vy += 0.006; s.x += s.vx; s.y += s.vy; s.turn += s.spin; s.life--; }
    this.shards = this.shards.filter(s => s.life > 0);
    for (const g of this.glows) if (g.wait > 0) g.wait--; else g.life--;
    this.glows = this.glows.filter(g => g.life > 0);
    for (const w of this.words) { w.life--; w.y -= 0.011; }
    this.words = this.words.filter(w => w.life > 0);
    this.shakeBy = this.shakeBy < 0.005 ? 0 : this.shakeBy * 0.9;
  }

  draw() {
    const { c, size, at, n, art } = this, { s } = at;
    if (!this.cave) return;
    c.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    c.drawImage(this.cave, 0, 0, size.w, size.h);
    const j = this.shakeBy * s;
    c.save();
    c.translate(at.x + (j ? rnd(-j, j) : 0), at.y + (j ? rnd(-j, j) : 0));

    // The tray, and a square for each gem.
    const side = n * s, edge = s * 0.16;
    c.fillStyle = 'rgba(14,5,36,0.74)'; c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 2.5;
    c.beginPath(); c.roundRect(-edge, -edge, side + edge * 2, side + edge * 2, s * 0.3); c.fill(); c.stroke();
    for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { c.fillStyle = (r + q) % 2 ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.105)'; c.beginPath(); c.roundRect(q * s + 1.5, r * s + 1.5, s - 3, s - 3, s * 0.15); c.fill(); }
    this.frost.forEach((row, r) => row.forEach((layers, q) => { if (layers > 0) { c.save(); c.translate((q + 0.5) * s, (r + 0.5) * s); art.put(c, layers > 1 ? 'frost2' : 'frost', s * 0.49); c.restore(); } }));

    // Gems come in from behind the top edge of the tray.
    c.save(); c.beginPath(); c.rect(-edge, -edge, side + edge * 2, side + edge * 2); c.clip();
    const p = this.phase, pulse = Math.sin(this.clock * 0.16);
    for (const q of this.pieces.values()) {
      const start = this.going.get(q.cell.id);
      let k = 1, white = 0;
      if (start !== undefined && p.is === 'clear') {
        const t = p.t - start;
        if (t >= 8) continue;
        if (t >= 0) { k = t < 3 ? 1 + t * 0.07 : 1.2 * (1 - (t - 3) / 5); white = 1 - Math.abs(t - 3) / 5; }
      }
      const [sel, hint] = [this.isAt(this.selected, q), this.hint && !this.busy ? this.lean(q) : null];
      c.save();
      c.translate((q.x + 0.5) * s, (q.y + 0.5) * s);
      if (hint) c.translate(hint[1] * s * 0.1 * Math.max(0, pulse), hint[0] * s * 0.1 * Math.max(0, pulse));
      if (sel) { c.strokeStyle = '#ffe066'; c.lineWidth = 4; c.beginPath(); c.roundRect(-s / 2 + 3, -s / 2 + 3, s - 6, s - 6, s * 0.16); c.stroke(); k *= 1.06 + pulse * 0.05; }
      if (q.cell.power) { const g = c.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 0.62); g.addColorStop(0, `rgba(255,255,255,${0.65 + pulse * 0.2})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-s * 0.62, -s * 0.62, s * 1.24, s * 1.24); }
      const wide = 1 + q.squash * 0.16;
      c.translate(0, q.squash * s * 0.07); c.scale(k * wide * (1 + q.pop * 0.35), (k / wide) * (1 + q.pop * 0.35));
      if (q.cell.gem === 'rainbow') { c.rotate(this.calm ? 0 : this.clock * 0.02); }
      art.cell(c, q.cell, s * 0.43);
      if (white > 0) { c.globalAlpha = white * 0.75; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, s * 0.38, 0, TAU); c.fill(); }
      c.restore();
    }
    c.restore();

    c.save(); c.globalCompositeOperation = 'lighter';
    for (const g of this.glows) {
      if (g.wait > 0) continue;
      const k = g.life / g.max, x = (g.x + 0.5) * s, y = (g.y + 0.5) * s, grow = Math.min(1, (1 - k) * 3.2);
      c.globalAlpha = k;
      if (g.kind === 'row' || g.kind === 'column') {
        const w = s * (0.2 + 0.55 * k);
        for (const [color, f] of [[g.color, 1], ['#ffffff', 0.4]] as const) {
          c.fillStyle = color; c.beginPath();
          const from = (g.kind === 'row' ? x : y) * (1 - grow), to = (g.kind === 'row' ? x : y) + (side - (g.kind === 'row' ? x : y)) * grow;
          if (g.kind === 'row') c.roundRect(from, y - (w * f) / 2, to - from, w * f, (w * f) / 2); else c.roundRect(x - (w * f) / 2, from, w * f, to - from, (w * f) / 2);
          c.fill();
        }
      } else if (g.kind === 'ring') {
        c.strokeStyle = g.color; c.lineWidth = s * 0.4 * k; c.beginPath(); c.arc(x, y, s * 2.5 * grow, 0, TAU); c.stroke();
        c.fillStyle = '#fff'; c.globalAlpha = k * 0.5; c.beginPath(); c.arc(x, y, s * 1.6 * grow, 0, TAU); c.fill();
      } else {
        c.strokeStyle = g.color; c.lineWidth = s * 0.16 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y);
        const x2 = (g.x2 + 0.5) * s, y2 = (g.y2 + 0.5) * s; c.lineTo(x + (x2 - x) * grow, y + (y2 - y) * grow); c.stroke();
        c.strokeStyle = '#fff'; c.lineWidth = s * 0.05 * k; c.stroke();
      }
    }
    c.restore();

    for (const q of this.shards) {
      c.save(); c.globalAlpha = Math.min(1, q.life / 12); c.translate((q.x + 0.5) * s, (q.y + 0.5) * s); c.rotate(q.turn);
      c.fillStyle = q.color; const r = q.r * s; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.8, r * 0.6); c.lineTo(-r * 0.7, r * 0.4); c.fill(); c.restore();
    }

    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const w of this.words) {
      const age = w.max - w.life, pop = this.calm ? 1 : age < 6 ? 0.5 + age * 0.11 : age < 10 ? 1.16 - (age - 6) * 0.04 : 1, px = w.size * s;
      c.globalAlpha = Math.min(1, w.life / 14); c.font = `${Math.round(px * pop)}px Fredoka, sans-serif`;
      const room = c.measureText(w.text).width / 2 + px * 0.2, x = Math.max(room - at.x, Math.min(size.w - at.x - room, (w.x + 0.5) * s)), y = (w.y + 0.5) * s;
      c.lineWidth = px * 0.2; c.strokeStyle = 'rgba(36,8,62,0.9)'; c.strokeText(w.text, x, y); c.fillStyle = w.color; c.fillText(w.text, x, y);
    }
    c.restore();
  }

  private isAt(p: Pos | null, q: Piece) { return !!p && !this.busy && q.to === p[0] && Math.round(q.x) === p[1]; }
  /** Which way a gem of the hint leans: towards the other one. */
  private lean(q: Piece): Pos | null {
    const [a, b] = this.hint!;
    return this.isAt(a, q) ? [b[0] - a[0], b[1] - a[1]] : this.isAt(b, q) ? [a[0] - b[0], a[1] - b[1]] : null;
  }
}
