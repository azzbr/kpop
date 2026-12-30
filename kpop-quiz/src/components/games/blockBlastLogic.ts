// Cube Crunch — pure rules, no React.
//
// Rules:
// - 8×8 board. You get 3 pieces at a time; drag each one onto the board (no rotating).
// - A piece fits if every square lands on an empty cell inside the board.
// - After a placement, every full row AND every full column clears at the same time
//   (a cell where a full row and a full column cross is cleared once, both lines count).
// - Points: +1 per square placed, plus 10 per cleared line × the combo multiplier.
//   The combo goes up by 1 each time placements in a row clear lines (1×, 2×, 3×…), and resets
//   to 0 after a placement that clears nothing.
// - When all 3 pieces are used, 3 new ones are dealt.
// - An empty board after a clear is worth CLEAN_POINTS more.
// - Crunch, the little cube eater, gets hungry with every cleared line. When he's ready she drags him onto
//   the board and he eats a 3×3 square (+1 per cube; the combo stays as it is).
// - Game over when none of the pieces left in the tray fit anywhere and Crunch isn't ready.

import type { Rng } from '../../games/engine/rng';

export const BOARD = 8;
export const LINE_POINTS = 10;
export const CLEAN_POINTS = 100;
/** Lines until Crunch is hungry again; he can wait with two bites ready. */
export const CRUNCH_LINES = 6;
export const MAX_CRUNCH = 2;

/** A piece's squares as [row, col] offsets from its top-left corner. */
export type Shape = [number, number][];

export interface Piece {
  id: number;
  shape: Shape;
  color: number; // index into COLORS (1-based; 0 = empty on the board)
}

export interface BlastState {
  /** BOARD×BOARD cells, row-major; 0 = empty, otherwise a colour index. */
  board: number[];
  /** The tray: 3 slots, null once a piece has been placed. */
  tray: (Piece | null)[];
  score: number;
  combo: number;
  bestCombo: number;
  lines: number;
  nextId: number;
  /** Lines since Crunch last got hungry (0 … CRUNCH_LINES − 1) and bites that are ready. */
  hunger: number;
  crunches: number;
}

export const COLORS = ['', '#f43f5e', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'];

// ─── Shapes ─────────────────────────────────────────────────────────────────

/** Parses a little picture like "XX\n.X" into a shape. */
function art(s: string): Shape {
  const out: Shape = [];
  s.split('\n').forEach((line, r) => [...line].forEach((ch, c) => { if (ch === 'X') out.push([r, c]); }));
  return out;
}

function normalize(shape: Shape): Shape {
  const minR = Math.min(...shape.map(p => p[0]));
  const minC = Math.min(...shape.map(p => p[1]));
  return shape.map(([r, c]) => [r - minR, c - minC] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

const rotate = (shape: Shape): Shape => normalize(shape.map(([r, c]) => [c, -r] as [number, number]));
const key = (shape: Shape) => shape.map(p => p.join(',')).join(';');

/** Every distinct rotation of a shape. */
function rotations(shape: Shape): Shape[] {
  const out: Shape[] = [];
  let s = normalize(shape);
  for (let i = 0; i < 4; i++) {
    if (!out.some(o => key(o) === key(s))) out.push(s);
    s = rotate(s);
  }
  return out;
}

/** Base shapes with how often they're dealt (bigger number = more common). */
const BASE: { art: string; weight: number }[] = [
  { art: 'X', weight: 2 },
  { art: 'XX', weight: 3 },
  { art: 'XXX', weight: 3 },
  { art: 'XXXX', weight: 2 },
  { art: 'XXXXX', weight: 1.5 },
  { art: 'XX\nXX', weight: 3 },
  { art: 'XXX\nXXX\nXXX', weight: 1 },
  { art: 'XX\nX.', weight: 2.5 }, // small corner
  { art: 'X.\nX.\nXX', weight: 2 }, // L
  { art: '.X\n.X\nXX', weight: 2 }, // J
  { art: 'X..\nX..\nXXX', weight: 1 }, // big corner
  { art: 'XXX\n.X.', weight: 2 }, // T
  { art: '.XX\nXX.', weight: 1.5 }, // S
  { art: 'XX.\n.XX', weight: 1.5 }, // Z
  { art: 'XX\nXX\nXX', weight: 1 }, // 2×3 block
];

/** The full deck: every rotation of every base shape, each with the base's weight shared out. */
export const SHAPES: { shape: Shape; weight: number }[] = BASE.flatMap(b => {
  const rots = rotations(art(b.art));
  return rots.map(shape => ({ shape, weight: b.weight / rots.length }));
});

export const shapeSize = (shape: Shape) => ({
  rows: Math.max(...shape.map(p => p[0])) + 1,
  cols: Math.max(...shape.map(p => p[1])) + 1,
});

// ─── Board helpers ──────────────────────────────────────────────────────────

export const emptyBoard = () => Array<number>(BOARD * BOARD).fill(0);

/** Builds a board from rows like "XX......" (X = filled). For tests. */
export function boardFrom(rows: string[]): number[] {
  const b = emptyBoard();
  rows.forEach((line, r) => [...line].forEach((ch, c) => { if (ch !== '.') b[r * BOARD + c] = 1; }));
  return b;
}

/** True if the shape fits with its top-left corner at (row, col). */
export function canPlace(board: number[], shape: Shape, row: number, col: number): boolean {
  for (const [dr, dc] of shape) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || c < 0 || r >= BOARD || c >= BOARD) return false;
    if (board[r * BOARD + c]) return false;
  }
  return true;
}

/** True if the shape fits anywhere on the board. */
export function fitsAnywhere(board: number[], shape: Shape): boolean {
  const { rows, cols } = shapeSize(shape);
  for (let r = 0; r + rows <= BOARD; r++) for (let c = 0; c + cols <= BOARD; c++) if (canPlace(board, shape, r, c)) return true;
  return false;
}

/** Full rows and columns on a board. */
export function fullLines(board: number[]): { rows: number[]; cols: number[] } {
  const rows: number[] = [];
  const cols: number[] = [];
  for (let i = 0; i < BOARD; i++) {
    let rowFull = true;
    let colFull = true;
    for (let j = 0; j < BOARD; j++) {
      if (!board[i * BOARD + j]) rowFull = false;
      if (!board[j * BOARD + i]) colFull = false;
    }
    if (rowFull) rows.push(i);
    if (colFull) cols.push(i);
  }
  return { rows, cols };
}

// ─── Game flow ──────────────────────────────────────────────────────────────

function pickShape(rng: Rng): Shape {
  const total = SHAPES.reduce((s, x) => s + x.weight, 0);
  let t = rng() * total;
  for (const s of SHAPES) {
    t -= s.weight;
    if (t <= 0) return s.shape;
  }
  return SHAPES[SHAPES.length - 1].shape;
}

/**
 * Deals 3 new pieces. To keep it fair, it re-rolls a few times so at least one of them fits
 * (it can still end the game on a very full board — that's the challenge).
 */
export function deal(state: BlastState, rng: Rng): BlastState {
  let tray: Piece[] = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    tray = [0, 1, 2].map(i => ({ id: state.nextId + i, shape: pickShape(rng), color: 1 + Math.floor(rng() * (COLORS.length - 1)) }));
    if (tray.some(p => fitsAnywhere(state.board, p.shape))) break;
  }
  return { ...state, tray, nextId: state.nextId + 3 };
}

export function newGame(rng: Rng): BlastState {
  return deal({ board: emptyBoard(), tray: [null, null, null], score: 0, combo: 0, bestCombo: 0, lines: 0, nextId: 1, hunger: 0, crunches: 0 }, rng);
}

export interface PlaceResult {
  state: BlastState;
  ok: boolean;
  /** Cells that were cleared, with their colour before clearing (for the burst animation). */
  cleared: { index: number; color: number }[];
  clearedRows: number[];
  clearedCols: number[];
  gained: number;
  /** True when the clear left the whole board empty. */
  clean: boolean;
  /** True when this clear made Crunch ready. */
  hungry: boolean;
  /** True when this placement used up the tray and 3 new pieces were dealt. */
  dealt: boolean;
}

/** Places tray piece `slot` with its top-left at (row, col). Returns a new state; the old one is untouched. */
export function place(state: BlastState, slot: number, row: number, col: number, rng: Rng): PlaceResult {
  const piece = state.tray[slot];
  const fail: PlaceResult = { state, ok: false, cleared: [], clearedRows: [], clearedCols: [], gained: 0, clean: false, hungry: false, dealt: false };
  if (!piece || !canPlace(state.board, piece.shape, row, col)) return fail;

  const board = state.board.slice();
  for (const [dr, dc] of piece.shape) board[(row + dr) * BOARD + col + dc] = piece.color;

  const { rows, cols } = fullLines(board);
  const clearSet = new Set<number>();
  for (const r of rows) for (let c = 0; c < BOARD; c++) clearSet.add(r * BOARD + c);
  for (const c of cols) for (let r = 0; r < BOARD; r++) clearSet.add(r * BOARD + c);
  const cleared = [...clearSet].map(index => ({ index, color: board[index] }));
  for (const i of clearSet) board[i] = 0;

  const lineCount = rows.length + cols.length;
  const combo = lineCount ? state.combo + 1 : 0;
  const clean = lineCount > 0 && board.every(v => v === 0);
  const gained = piece.shape.length + lineCount * LINE_POINTS * combo + (clean ? CLEAN_POINTS : 0);
  let hunger = state.hunger + lineCount, crunches = state.crunches;
  if (hunger >= CRUNCH_LINES) { hunger -= CRUNCH_LINES; crunches = Math.min(MAX_CRUNCH, crunches + 1); }
  const hungry = crunches > state.crunches;
  const tray = state.tray.slice();
  tray[slot] = null;

  let next: BlastState = {
    ...state,
    board,
    tray,
    score: state.score + gained,
    combo,
    bestCombo: Math.max(state.bestCombo, combo),
    lines: state.lines + lineCount,
    hunger, crunches,
  };
  const dealt = tray.every(p => p === null);
  if (dealt) next = deal(next, rng);
  return { state: next, ok: true, cleared, clearedRows: rows, clearedCols: cols, gained, clean, hungry, dealt };
}

/** Crunch eats the 3×3 square around (row, col). Needs a bite that is ready and at least one cube to eat. */
export function crunch(state: BlastState, row: number, col: number): { state: BlastState; ok: boolean; eaten: { index: number; color: number }[] } {
  const eaten: { index: number; color: number }[] = [];
  for (let r = Math.max(0, row - 1); r <= Math.min(BOARD - 1, row + 1); r++) for (let c = Math.max(0, col - 1); c <= Math.min(BOARD - 1, col + 1); c++) {
    const index = r * BOARD + c;
    if (state.board[index]) eaten.push({ index, color: state.board[index] });
  }
  if (!state.crunches || !eaten.length) return { state, ok: false, eaten: [] };
  const board = state.board.slice();
  for (const e of eaten) board[e.index] = 0;
  return { state: { ...state, board, crunches: state.crunches - 1, score: state.score + eaten.length }, ok: true, eaten };
}

/** The lines a piece would clear if it were dropped here (for the glow while dragging). */
export function wouldClear(board: number[], shape: Shape, row: number, col: number): Set<number> {
  const out = new Set<number>();
  if (!canPlace(board, shape, row, col)) return out;
  const b = board.slice();
  for (const [dr, dc] of shape) b[(row + dr) * BOARD + col + dc] = 1;
  const { rows, cols } = fullLines(b);
  for (const r of rows) for (let c = 0; c < BOARD; c++) out.add(r * BOARD + c);
  for (const c of cols) for (let r = 0; r < BOARD; r++) out.add(r * BOARD + c);
  return out;
}

/** Game over when none of the pieces left in the tray fit anywhere (and Crunch can't help). */
export function isGameOver(state: BlastState): boolean {
  const left = state.tray.filter((p): p is Piece => p !== null);
  if (state.crunches > 0 && state.board.some(v => v !== 0)) return false;
  return left.length > 0 && !left.some(p => fitsAnywhere(state.board, p.shape));
}
