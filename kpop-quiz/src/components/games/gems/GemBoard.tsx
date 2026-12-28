// The Gem Match board on the screen: canvas, swipes, taps, the hint and the sounds. Both ways to play
// (GemRush, GemQuest) put their own frame, HUD and rules round it.
import { useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import type { PointerEvent, ReactNode, Ref, RefObject } from 'react';
import { useCanvasSize, useGameLoop } from '../../../games/engine/useGameLoop';
import { playClick, playNote, playPerfect, playSplash, playSquish, playSwish, playUnlock, playWrong } from '../../../utils/sounds';
import { allMoves, isAdjacent, swipeTarget } from '../gemMatchLogic';
import type { Board, Pos, Step } from '../gemMatchLogic';
import { GemScene } from './gemScene';

const DEBUG = new URLSearchParams(window.location.search).has('debug');
/** Chains climb a happy scale. */
const SCALE = [523, 659, 784, 988, 1175, 1319, 1568];
const HINT_TICKS = 6 * 60;

export interface GemBoardApi { deal: () => void; busy: () => boolean; say: (text: string, color?: string) => void }

interface Props {
  api: Ref<GemBoardApi>;
  board: RefObject<Board>;
  playing: boolean;
  /** Which cave is behind the board (gemArt CAVES). */
  world: number;
  /** Plays the swap in the rules; null when it isn't a move (or nothing may move now). */
  onSwap: (a: Pos, b: Pos) => Step[] | null;
  /** A step is on the screen now. */
  onStep: (s: Step) => void;
  /** Everything has come to rest. */
  onSettled: () => void;
  /** Every tick of the round; `still` when no gem is moving. */
  onTick?: (still: boolean) => void;
  onHidden: () => void;
  /** The move to show after a while without one. */
  hint?: (moves: [Pos, Pos][]) => [Pos, Pos];
  children: ReactNode;
}

export default function GemBoard({ api, board, playing, world, onSwap, onStep, onSettled, onTick, onHidden, hint, children }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const size = useCanvasSize(canvasRef);
  const scene = useRef<GemScene | null>(null);
  const idle = useRef(0);
  const live = useRef({ onSwap, onStep, onSettled, playing });
  live.current = { onSwap, onStep, onSettled, playing };

  useEffect(() => {
    const s = new GemScene(canvasRef.current!);
    s.calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    s.onStep = step => {
      if (step.type === 'clear') {
        playSquish();
        playNote(SCALE[Math.min(step.chain - 1, SCALE.length - 1)], 0.16, 'triangle', 0.13);
        if (step.blasts.some(b => b.kind === 'rainbow')) playUnlock();
        else if (step.blasts.some(b => b.kind === 'burst')) playSplash();
        else if (step.blasts.length) playSwish();
        if (step.made.length) playPerfect();
      } else if (step.type === 'keys') playUnlock();
      live.current.onStep(step);
    };
    s.onSettled = () => { idle.current = 0; live.current.onSettled(); };
    scene.current = s;
    s.show(board.current);
    s.finish();
    return () => { scene.current = null; };
  }, [board]);

  const fit = useCallback(() => {
    const { w, h, dpr } = size.current, tray = trayRef.current, canvas = canvasRef.current;
    if (!tray || !canvas) return;
    const a = canvas.getBoundingClientRect(), b = tray.getBoundingClientRect();
    scene.current?.fit(w, h, dpr, { x: b.left - a.left, y: b.top - a.top, s: b.width }, world);
  }, [size, world]);

  useImperativeHandle(api, () => ({
    deal: () => { idle.current = 0; scene.current?.show(board.current); },
    busy: () => scene.current?.busy ?? false,
    say: (text, color = '#ffffff') => scene.current?.say(text, color, 1, undefined, undefined, 80),
  }), [board]);

  const step = () => {
    const s = scene.current;
    if (!s) return;
    s.tick();
    if (!s.busy && ++idle.current === HINT_TICKS) { const moves = allMoves(board.current.grid); if (moves.length) s.hint = hint ? hint(moves) : moves[Math.floor(Math.random() * moves.length)]; }
    onTick?.(!s.busy);
  };
  const stepRef = useRef(step);
  stepRef.current = step;

  useGameLoop({
    tickHz: 60,
    running: playing,
    update: step,
    draw: () => { fit(); scene.current?.draw(); },
    onHidden: () => { if (live.current.playing) onHidden(); },
  });

  const attempt = useCallback((a: Pos, b: Pos) => {
    const s = scene.current;
    if (!s || s.busy || !live.current.playing) return false;
    const before = board.current.grid, steps = live.current.onSwap(a, b);
    if (!steps) playWrong(); else playNote(440, 0.08, 'sine', 0.08);
    s.move(before, a, b, steps);
    idle.current = 0;
    return !!steps;
  }, [board]);

  // ---- Swipe a gem, or tap one and then its neighbour.
  const finger = useRef<{ id: number; from: Pos; x: number; y: number; used: boolean } | null>(null);
  const cellAt = (e: PointerEvent): Pos | null => {
    const r = trayRef.current!.getBoundingClientRect(), n = board.current.size;
    const c = Math.floor(((e.clientX - r.left) / r.width) * n), y = Math.floor(((e.clientY - r.top) / r.height) * n);
    return y < 0 || c < 0 || y >= n || c >= n ? null : [y, c];
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    const at = cellAt(e);
    if (!playing || !at || finger.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    finger.current = { id: e.pointerId, from: at, x: e.clientX, y: e.clientY, used: false };
  };
  const onMove = (e: PointerEvent) => {
    const f = finger.current;
    if (!f || f.used || f.id !== e.pointerId || scene.current?.busy) return;
    const to = swipeTarget(f.from, e.clientX - f.x, e.clientY - f.y, (trayRef.current!.clientWidth / board.current.size) * 0.35, board.current.size);
    if (to) { f.used = true; attempt(f.from, to); }
  };
  const onUp = (e: PointerEvent) => {
    const f = finger.current, s = scene.current;
    if (!f || f.id !== e.pointerId) return;
    finger.current = null;
    if (f.used || !s || s.busy || !playing || e.type === 'pointercancel') return;
    const was = s.selected;
    if (was && isAdjacent(was, f.from)) attempt(was, f.from);
    else { playClick(); s.selected = was && was[0] === f.from[0] && was[1] === f.from[1] ? null : f.from; }
  };

  // ?debug: tests drive the board themselves.
  useEffect(() => {
    if (!DEBUG) return;
    (window as unknown as Record<string, unknown>).__gems = {
      board: () => board.current,
      moves: () => allMoves(board.current.grid),
      play: (a: Pos, b: Pos) => { const ok = attempt(a, b); scene.current?.finish(); return ok; },
      show: (a: Pos, b: Pos) => attempt(a, b),
      tick: (n = 1) => { for (let i = 0; i < n; i++) scene.current?.tick(); },
      finish: () => scene.current?.finish(),
      /** n ticks of the round, the clock included. */
      wait: (n: number) => { for (let i = 0; i < n; i++) stepRef.current(); },
      busy: () => scene.current?.busy,
      deal: () => { scene.current?.show(board.current); scene.current?.finish(); },
      cell: ([r, c]: Pos) => { const b = trayRef.current!.getBoundingClientRect(), s = b.width / board.current.size; return { x: b.left + (c + 0.5) * s, y: b.top + (r + 0.5) * s }; },
    };
    return () => { delete (window as unknown as Record<string, unknown>).__gems; };
  }, [attempt, board]);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
      <div className="gem-layout absolute inset-0 flex items-center justify-center gap-4 p-3">
        <div className="gem-hud">{children}</div>
        <div ref={trayRef} className="gem-tray game-surface shrink-0" data-testid="gem-board" style={{ touchAction: 'none' }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
      </div>
    </div>
  );
}
