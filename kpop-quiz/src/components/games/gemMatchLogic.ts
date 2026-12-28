// Gem Match rules (match-3) — pure: finding matches, power gems and their chain reactions, frost,
// keys, gravity and reshuffles. play() returns every step of a move, so the pictures
// (gems/gemScene.ts) can show each clear and each fall.
import type { Rng } from '../../games/engine/rng';

export const SIZE = 7;
/** Length of a rush round; the clock waits while gems are falling. */
export const GAME_SECONDS = 60;

/** Every gem has its own colour and its own shape, so nobody has to tell them apart by colour. */
export const GEMS = ['ruby', 'amber', 'topaz', 'emerald', 'sapphire', 'amethyst'] as const;
export type Gem = (typeof GEMS)[number];
/** beam: clears its row and column · burst: clears a diamond around it · rainbow: clears one colour. */
export type Power = 'beam' | 'burst' | 'rainbow';
export interface Cell { id: number; gem: Gem | 'rainbow' | 'key'; power?: Power }
export type Pos = [number, number];

export interface Board {
  size: number;
  gems: readonly Gem[];
  grid: Cell[][];
  /** Layers of frost under each gem; a gem cleared there cracks one. */
  frost: number[][];
  rng: Rng;
  nextId: number;
}

export interface Blast { kind: Power; at: Pos; /** rainbow: every gem it takes */ hits?: Pos[] }
export type Step =
  | {
      type: 'clear';
      /** 1 for the move itself, 2 for the first cascade … */
      chain: number;
      cleared: { at: Pos; cell: Cell }[];
      blasts: Blast[];
      /** New power gems, already standing where a gem was cleared. */
      made: { at: Pos; cell: Cell }[];
      cracked: Pos[];
      points: number;
      /** The board after everything above has fallen down. */
      after: Cell[][];
    }
  | { type: 'keys'; out: { at: Pos; cell: Cell }[]; after: Cell[][] }
  | { type: 'shuffle'; after: Cell[][] };

const key = (r: number, c: number) => r * 16 + c;
const posOf = (k: number): Pos => [Math.floor(k / 16), k % 16];
const isGem = (cell: Cell): cell is Cell & { gem: Gem } => cell.gem !== 'rainbow' && cell.gem !== 'key';
const newGem = (b: Board): Cell => ({ id: b.nextId++, gem: b.gems[Math.floor(b.rng() * b.gems.length)] });

export const isAdjacent = (a: Pos, b: Pos) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;

export function swapped(grid: Cell[][], a: Pos, b: Pos): Cell[][] {
  const g = grid.map(row => [...row]);
  [g[a[0]][a[1]], g[b[0]][b[1]]] = [g[b[0]][b[1]], g[a[0]][a[1]]];
  return g;
}

interface Run { cells: Pos[]; dir: 'h' | 'v' }

export function findRuns(grid: Cell[][]): Run[] {
  const n = grid.length, runs: Run[] = [];
  for (const dir of ['h', 'v'] as const) for (let i = 0; i < n; i++) {
    const at = (j: number): Pos => (dir === 'h' ? [i, j] : [j, i]);
    let start = 0;
    for (let j = 1; j <= n; j++) {
      const [sr, sc] = at(start), first = grid[sr][sc];
      if (j < n) { const [r, c] = at(j); if (isGem(first) && grid[r][c].gem === first.gem) continue; }
      if (j - start >= 3) runs.push({ dir, cells: Array.from({ length: j - start }, (_, k) => at(start + k)) });
      start = j;
    }
  }
  return runs;
}

/** Would swapping these neighbours do something? */
export function isMove(grid: Cell[][], a: Pos, b: Pos): boolean {
  const p = grid[a[0]]?.[a[1]], q = grid[b[0]]?.[b[1]];
  if (!p || !q || !isAdjacent(a, b)) return false;
  if (p.gem === 'key' && q.gem === 'key') return false;
  if (p.gem === 'rainbow' || q.gem === 'rainbow') return p.gem !== 'key' && q.gem !== 'key';
  if (p.power && q.power) return true;
  return findRuns(swapped(grid, a, b)).length > 0;
}

export function allMoves(grid: Cell[][]): [Pos, Pos][] {
  const n = grid.length, out: [Pos, Pos][] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (c + 1 < n && isMove(grid, [r, c], [r, c + 1])) out.push([[r, c], [r, c + 1]]);
    if (r + 1 < n && isMove(grid, [r, c], [r + 1, c])) out.push([[r, c], [r + 1, c]]);
  }
  return out;
}

export interface BoardOptions { size?: number; gems?: number; frost?: number[][]; keys?: number; /** The keys start in this row and the next. */ keyRow?: number }

/** A new board with no ready-made matches and at least one move. */
export function createBoard(rng: Rng, { size = SIZE, gems = GEMS.length, frost, keys = 0, keyRow = 0 }: BoardOptions = {}): Board {
  const b: Board = { size, gems: GEMS.slice(0, gems), grid: [], frost: frost ? frost.map(r => [...r]) : Array.from({ length: size }, () => Array<number>(size).fill(0)), rng, nextId: 1 };
  for (;;) {
    b.grid = Array.from({ length: size }, () => Array.from({ length: size }, () => newGem(b)));
    const columns = Array.from({ length: size }, (_, i) => i);
    for (let i = 0; i < keys; i++) {
      const c = columns.splice(Math.floor(rng() * columns.length), 1)[0];
      b.grid[keyRow + (i % 2)][c] = { id: b.nextId++, gem: 'key' };
    }
    if (!findRuns(b.grid).length && allMoves(b.grid).length) return b;
  }
}

/** Lets everything fall and fills the top with new gems. */
function fall(b: Board, holes: (Cell | null)[][]): Cell[][] {
  const n = b.size, out: Cell[][] = Array.from({ length: n }, () => Array<Cell>(n));
  for (let c = 0; c < n; c++) {
    const column: Cell[] = [];
    for (let r = n - 1; r >= 0; r--) { const cell = holes[r][c]; if (cell) column.push(cell); }
    for (let r = n - 1; r >= 0; r--) out[r][c] = column.shift() ?? newGem(b);
  }
  return out;
}

/** Which power gem a line makes, and where: at the moved gem when it is part of the line. */
function powersMade(b: Board, runs: Run[], moved: Pos[]): { at: Pos; cell: Cell }[] {
  const made: { at: Pos; cell: Cell }[] = [];
  const used = new Set<Run>();
  const spot = (cells: Pos[]) => cells.find(p => moved.some(m => m[0] === p[0] && m[1] === p[1])) ?? cells[Math.floor(cells.length / 2)];
  const gemOf = (r: Run) => b.grid[r.cells[0][0]][r.cells[0][1]].gem;
  for (const r of runs) if (r.cells.length >= 5) { used.add(r); made.push({ at: spot(r.cells), cell: { id: b.nextId++, gem: 'rainbow', power: 'rainbow' } }); }
  for (const h of runs) if (h.dir === 'h' && !used.has(h)) for (const v of runs) if (v.dir === 'v' && !used.has(v) && !used.has(h)) {
    const cross = h.cells.find(p => v.cells.some(q => q[0] === p[0] && q[1] === p[1]));
    if (cross) { used.add(h); used.add(v); made.push({ at: cross, cell: { id: b.nextId++, gem: gemOf(h), power: 'burst' } }); }
  }
  for (const r of runs) if (r.cells.length === 4 && !used.has(r)) { used.add(r); made.push({ at: spot(r.cells), cell: { id: b.nextId++, gem: gemOf(r), power: 'beam' } }); }
  return made;
}

/** Clears `first` and everything its power gems reach, however long the chain reaction is. */
function clearAll(b: Board, first: Pos[], rainbowTakes?: Gem | 'all') {
  const n = b.size, gone = new Map<number, Cell>(), blasts: Blast[] = [];
  const queue = [...first];
  const reach = (r: number, c: number) => { if (r >= 0 && c >= 0 && r < n && c < n) queue.push([r, c]); };
  while (queue.length) {
    const at = queue.shift()!, k = key(...at), cell = b.grid[at[0]][at[1]];
    if (gone.has(k) || cell.gem === 'key') continue; // nothing breaks a key
    gone.set(k, cell);
    if (cell.power === 'beam') { blasts.push({ kind: 'beam', at }); for (let i = 0; i < n; i++) { reach(at[0], i); reach(i, at[1]); } }
    else if (cell.power === 'burst') { blasts.push({ kind: 'burst', at }); for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (Math.abs(dr) + Math.abs(dc) <= 2) reach(at[0] + dr, at[1] + dc); }
    else if (cell.power === 'rainbow') {
      // On its own (caught in a blast) it takes the colour there is most of.
      const takes = rainbowTakes ?? mostCommon(b, gone);
      const hits: Pos[] = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const g = b.grid[r][c]; if (g.gem !== 'key' && (takes === 'all' || g.gem === takes)) hits.push([r, c]); }
      blasts.push({ kind: 'rainbow', at, hits });
      queue.push(...hits);
    }
  }
  return { gone, blasts };
}

function mostCommon(b: Board, gone: Map<number, Cell>): Gem {
  const count = new Map<Gem, number>();
  b.grid.forEach((row, r) => row.forEach((cell, c) => { if (isGem(cell) && !gone.has(key(r, c))) count.set(cell.gem, (count.get(cell.gem) ?? 0) + 1); }));
  return [...count].sort((x, y) => y[1] - x[1])[0]?.[0] ?? b.gems[0];
}

function clearStep(b: Board, chain: number, first: Pos[], runs: Run[], moved: Pos[], takes?: Gem | 'all'): Step {
  const made = powersMade(b, runs, moved);
  const { gone, blasts } = clearAll(b, first, takes);
  const cracked: Pos[] = [];
  for (const k of gone.keys()) { const [r, c] = posOf(k); if (b.frost[r][c] > 0) { b.frost[r][c]--; cracked.push([r, c]); } }
  // Every gem is worth 10 × the chain; a line of 4 adds 25, a corner 40 and a line of 5 or more 60.
  const extra = { beam: 25, burst: 40, rainbow: 60 };
  const points = gone.size * 10 * chain + made.reduce((s, m) => s + extra[m.cell.power!], 0);
  const holes: (Cell | null)[][] = b.grid.map((row, r) => row.map((cell, c) => (gone.has(key(r, c)) ? null : cell)));
  for (const m of made) holes[m.at[0]][m.at[1]] = m.cell;
  b.grid = fall(b, holes);
  return { type: 'clear', chain, cleared: [...gone].map(([k, cell]) => ({ at: posOf(k), cell })), blasts, made, cracked, points, after: b.grid };
}

/** Runs the board until nothing moves any more. */
export function settle(b: Board, chain = 1): Step[] {
  const steps: Step[] = [];
  for (;;) {
    const floor = b.size - 1;
    const out = b.grid[floor].flatMap((cell, c) => (cell.gem === 'key' ? [{ at: [floor, c] as Pos, cell }] : []));
    if (out.length) {
      b.grid = fall(b, b.grid.map((row, r) => row.map(cell => (r === floor && cell.gem === 'key' ? null : cell))));
      steps.push({ type: 'keys', out, after: b.grid });
      continue;
    }
    const runs = findRuns(b.grid);
    if (runs.length) { steps.push(clearStep(b, chain++, runs.flatMap(r => r.cells), runs, [])); continue; }
    if (allMoves(b.grid).length) return steps;
    shuffle(b);
    steps.push({ type: 'shuffle', after: b.grid });
  }
}

/** Swaps two neighbours and does the first clear. Null when it isn't a move. */
function firstClear(b: Board, from: Pos, to: Pos): Step | null {
  if (!isMove(b.grid, from, to)) return null;
  const p = b.grid[from[0]][from[1]], q = b.grid[to[0]][to[1]];
  b.grid = swapped(b.grid, from, to);
  if (p.gem === 'rainbow' || q.gem === 'rainbow') {
    const other = p.gem === 'rainbow' ? q : p;
    return clearStep(b, 1, [p.gem === 'rainbow' ? to : from], [], [], other.gem === 'rainbow' ? 'all' : (other.gem as Gem));
  }
  const runs = findRuns(b.grid), line = runs.flatMap(r => r.cells);
  // Two power gems set each other off, with or without a line.
  return clearStep(b, 1, p.power && q.power ? [from, to, ...line] : line, runs, [to, from]);
}

/** Plays a swap. Null when it isn't a move; otherwise everything that happens because of it. */
export function play(b: Board, from: Pos, to: Pos): Step[] | null {
  const first = firstClear(b, from, to);
  return first && [first, ...settle(b, 2)];
}

/** What a swap would clear at once, without playing it. */
export function peek(b: Board, from: Pos, to: Pos): Step | null {
  return firstClear({ ...b, frost: b.frost.map(r => [...r]), rng: () => 0 }, from, to);
}

/** Mixes the plain gems until there is a move; keys and power gems keep their places. */
export function shuffle(b: Board) {
  const spots: Pos[] = [];
  b.grid.forEach((row, r) => row.forEach((cell, c) => { if (isGem(cell) && !cell.power) spots.push([r, c]); }));
  for (let attempt = 0; attempt < 300; attempt++) {
    const cells = spots.map(([r, c]) => b.grid[r][c]);
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(b.rng() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    const g = b.grid.map(row => [...row]);
    spots.forEach(([r, c], i) => { g[r][c] = cells[i]; });
    if (!findRuns(g).length && allMoves(g).length) { b.grid = g; return; }
  }
  // Very unlikely: these gems can't make a playable board, so new ones come.
  for (;;) {
    const g = b.grid.map(row => row.map(cell => (isGem(cell) && !cell.power ? newGem(b) : cell)));
    if (!findRuns(g).length && allMoves(g).length) { b.grid = g; return; }
  }
}

/** Direction of a swipe from its movement, or null when it's too short to count. */
export function swipeTarget(from: Pos, dx: number, dy: number, minDist: number, size = SIZE): Pos | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < minDist) return null;
  const to: Pos = Math.abs(dx) > Math.abs(dy) ? [from[0], from[1] + Math.sign(dx)] : [from[0] + Math.sign(dy), from[1]];
  if (to[0] < 0 || to[1] < 0 || to[0] >= size || to[1] >= size) return null;
  return to;
}
