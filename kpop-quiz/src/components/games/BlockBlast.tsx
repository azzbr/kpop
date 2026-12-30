// 🧱 Cube Crunch (gameId block_blast): fill rows and columns of an 8 × 8 board, with Crunch the cube eater to help.
// Rules: blockBlastLogic.ts · pictures: cubes/ · this file: dragging, sounds and the counters.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { useCanvasSize, useGameLoop } from '../../games/engine/useGameLoop';
import { createRng } from '../../games/engine/rng';
import type { Rng } from '../../games/engine/rng';
import { playClick, playNote, playPerfect, playSquish, playUnlock, playWin } from '../../utils/sounds';
import { picture } from './art/kit';
import { crunchy, cube } from './cubes/cubeArt';
import { CubeScene, LIFT, plan } from './cubes/cubeScene';
import type { Held, Plan, Spot } from './cubes/cubeScene';
import { BOARD, CRUNCH_LINES, canPlace, crunch, isGameOver, newGame, place, shapeSize } from './blockBlastLogic';
import type { BlastState } from './blockBlastLogic';

const params = new URLSearchParams(window.location.search);
const DEBUG = params.has('debug');
const SEED = params.get('seed');
/** Each line of a combo rings a step higher. */
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const inside = (s: Spot, x: number, y: number) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;

export default function BlockBlast() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);
  const scene = useRef(new CubeScene());
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState({ score: 0, combo: 0, crunches: 0, hunger: 0 });
  const [over, setOver] = useState({ score: 0, lines: 0, bestCombo: 0 });
  const [layout, setLayout] = useState<Plan | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;
  const rng = useRef<Rng>(createRng(1));
  const game = useRef<BlastState | null>(null);
  const held = useRef<Held>(null);
  const finger = useRef<number | null>(null);
  const ending = useRef(0);

  const sync = useCallback(() => { const g = game.current; if (g) setHud({ score: g.score, combo: g.combo, crunches: g.crunches, hunger: g.hunger }); }, []);

  const start = useCallback(() => {
    rng.current = createRng(SEED ? Number(SEED) : Math.floor(Math.random() * 1e9));
    game.current = newGame(rng.current);
    held.current = null;
    ending.current = 0;
    scene.current.reset();
    sync();
    setRound(r => r + 1);
    setStatus('playing');
  }, [sync]);

  /** Where the held thing would land: the nearest spot that works within about one square. */
  const aim = useCallback((h: Held) => {
    const g = game.current;
    if (!g || !h) return null;
    const { board: b, cell } = scene.current.plan;
    if (h.kind === 'crunch') {
      const col = Math.floor((h.x - b.x - 8) / cell), row = Math.floor((h.y - LIFT - b.y - 8) / cell);
      if (col < 0 || row < 0 || col >= BOARD || row >= BOARD) return null;
      return { row, col, fits: crunch(g, row, col).ok };
    }
    const p = g.tray[h.slot];
    if (!p) return null;
    const { rows, cols } = shapeSize(p.shape);
    const fc = (h.x - b.x - 8) / cell - cols / 2, fr = (h.y - LIFT - b.y - 8) / cell - rows + 0.5;
    if (fc <= -cols + 0.5 || fr <= -rows + 0.5 || fc >= BOARD - 0.5 || fr >= BOARD - 0.5) return null;
    const r0 = Math.round(fr), c0 = Math.round(fc);
    let best: { row: number; col: number; d: number } | null = null;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const d = Math.hypot(r0 + dr - fr, c0 + dc - fc);
      if (d <= 0.9 && (!best || d < best.d) && canPlace(g.board, p.shape, r0 + dr, c0 + dc)) best = { row: r0 + dr, col: c0 + dc, d };
    }
    return best ? { row: best.row, col: best.col, fits: true } : { row: r0, col: c0, fits: false };
  }, []);

  const after = useCallback((g: BlastState) => {
    game.current = g;
    sync();
    if (isGameOver(g)) { scene.current.stuck(); ending.current = performance.now() + 1500; playNote(262, 0.35, 'triangle', 0.14); }
  }, [sync]);

  const put = useCallback((slot: number, row: number, col: number) => {
    const g = game.current, p = g?.tray[slot];
    if (!g || !p) return false;
    const res = place(g, slot, row, col, rng.current);
    if (!res.ok) return false;
    const cells = p.shape.map(([r, c]) => (row + r) * BOARD + col + c), lines = res.clearedRows.length + res.clearedCols.length, combo = res.state.combo;
    scene.current.place(cells);
    if (res.dealt) scene.current.deal();
    if (lines) {
      const say = [`+${res.gained}`];
      if (lines > 1) say.push(`${lines} lines!`);
      if (combo > 1) say.push(`Combo ×${combo}`);
      scene.current.clear(res.cleared, cells[Math.floor(cells.length / 2)], say, lines + combo - 1);
      for (let i = 0; i < Math.min(5, lines + 2); i++) setTimeout(() => playNote(SCALE[Math.min(SCALE.length - 1, combo - 1 + i)], 0.13, 'triangle', 0.13), i * 60);
      if (lines > 2) setTimeout(playPerfect, 280);
      if (res.clean) { scene.current.clean(); setTimeout(playWin, 300); }
      if (res.hungry) { scene.current.hungry(); setTimeout(playUnlock, 420); }
    } else playNote(196 + p.shape.length * 12, 0.07, 'sine', 0.2);
    after(res.state);
    return true;
  }, [after]);

  const bite = useCallback((row: number, col: number) => {
    const g = game.current;
    if (!g) return false;
    const res = crunch(g, row, col);
    if (!res.ok) return false;
    scene.current.eat(row * BOARD + col, res.eaten);
    [0, 170, 340].forEach(ms => setTimeout(playSquish, ms));
    after(res.state);
    return true;
  }, [after]);

  const draw = useCallback(() => {
    const el = canvasRef.current;
    if (!el || !size.current.w) return;
    const h = held.current;
    scene.current.draw(el.getContext('2d')!, size.current, game.current, h, aim(h));
    const p = scene.current.plan;
    setLayout(l => (l?.board.x === p.board.x && l.board.y === p.board.y && l.cell === p.cell ? l : p));
    if (ending.current && performance.now() > ending.current && statusRef.current === 'playing') {
      const g = game.current!;
      ending.current = 0;
      setOver({ score: g.score, lines: g.lines, bestCombo: g.bestCombo });
      setStatus('over');
    }
  }, [size, aim]);

  const pause = useCallback(() => { held.current = null; finger.current = null; if (statusRef.current === 'playing' && !ending.current) setStatus('paused'); }, []);
  useGameLoop({ tickHz: 60, update: () => {}, draw, running: status === 'playing', onHidden: pause });

  // Dragging: the finger may leave the piece, the board and even the game's edge.
  const spot = (e: React.PointerEvent) => { const r = canvasRef.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = game.current;
    if (!g || status !== 'playing' || held.current || ending.current) return;
    const at = spot(e), { slots, crunch: c } = scene.current.plan, slot = slots.findIndex(s => inside(s, at.x, at.y));
    if (slot >= 0 && g.tray[slot]) held.current = { kind: 'piece', slot, ...at };
    else if (g.crunches && inside(c, at.x, at.y)) held.current = { kind: 'crunch', ...at };
    else return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    finger.current = e.pointerId;
    playClick();
  };
  const move = (e: React.PointerEvent) => { if (e.pointerId === finger.current && held.current) held.current = { ...held.current, ...spot(e) }; };
  const up = (e: React.PointerEvent) => {
    if (e.pointerId !== finger.current) return;
    const h = held.current;
    finger.current = null;
    held.current = null;
    if (!h) return;
    const last = e.type === 'pointerup' ? { ...h, ...spot(e) } : h, t = e.type === 'pointerup' ? aim(last) : null;
    if (h.kind === 'crunch') { if (t?.fits) bite(t.row, t.col); return; }
    if (!t?.fits || !put(h.slot, t.row, t.col)) {
      const p = game.current?.tray[h.slot];
      if (p) scene.current.comeBack(h.slot, last.x, last.y - LIFT - (shapeSize(p.shape).rows / 2 - 0.5) * scene.current.plan.cell);
      if (t) playNote(175, 0.1, 'triangle', 0.1);
    }
  };

  // Debug hook: ?debug&seed=42 → window.__game.place(slot, row, col)
  useEffect(() => {
    if (!DEBUG) return;
    const api = {
      get state() { return game.current; },
      get status() { return statusRef.current; },
      get plan() { return scene.current.plan; },
      start,
      place: put,
      bite,
      set: (patch: Partial<BlastState>) => { if (game.current) after({ ...game.current, ...patch }); },
    };
    (window as unknown as { __game: typeof api }).__game = api;
    return () => { delete (window as unknown as { __game?: unknown }).__game; };
  }, [start, put, bite, after]);

  const pics = useMemo(() => ({ crunch: picture(c => crunchy(c, 0.8, 1, true), 60), cubes: [1, 4, 6].map(n => picture(c => cube(c, n, 'happy'), 150)) }), []);
  const p = layout ?? plan(800, 1000);
  const box = p.wide ? { left: Math.max(8, p.crunch.x), top: p.board.y + 8, width: p.crunch.w } : { left: p.board.x, top: Math.max(6, p.board.y - p.head + 4), width: p.board.w - p.crunch.w - 4 };

  return (
    <GameShell
      swipeGame
      gameId="block_blast"
      title="Cube Crunch"
      icon="🧱"
      xpScale={12}
      status={status}
      score={over.score}
      round={round}
      overTitle="No more room!"
      overStats={[
        { label: 'Lines cleared', value: String(over.lines) },
        { label: 'Best combo', value: over.bestCombo > 1 ? `×${over.bestCombo}` : '—' },
      ]}
      onStart={start}
      onPause={pause}
      onResume={() => setStatus('playing')}
      readyContent={
        <div className="space-y-3 text-left font-nunito text-lg leading-snug text-violet-100">
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-3">
            <div className="flex shrink-0">{pics.cubes.map((src, i) => <img key={i} src={src} alt="" className="-mx-0.5 h-12 w-12" />)}</div>
            <p><b>Drag</b> the blocks onto the board. A full row or column pops!</p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-3">
            <img src={pics.crunch} alt="" className="h-20 w-20 shrink-0" />
            <p>Every {CRUNCH_LINES} lines <b>Crunch</b> gets hungry. Drag him onto the board and he eats a 3 × 3 square.</p>
          </div>
        </div>
      }
    >
      <div className="absolute inset-0 game-surface">
        <canvas ref={canvasRef} className="block h-full w-full touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        {status !== 'ready' && (
          <div className={`pointer-events-none absolute flex gap-2 font-fredoka text-violet-950 ${p.wide ? 'flex-col' : 'items-end'}`} style={{ left: box.left, top: box.top, width: box.width, height: p.wide ? undefined : p.head - 14 }}>
            <div className="rounded-2xl bg-white/90 px-4 py-1 shadow-md">
              <div className="text-base leading-tight opacity-75">Score</div>
              <div className="text-3xl leading-tight tabular-nums" data-testid="cube-score">{hud.score.toLocaleString()}</div>
            </div>
            <div className={`rounded-2xl px-4 py-1 shadow-md transition-transform ${hud.combo > 1 ? 'scale-105 text-white' : 'bg-white/70'}`} style={hud.combo > 1 ? { background: 'linear-gradient(135deg,#ff922b,#f03e8c)' } : undefined}>
              <div className="text-base leading-tight opacity-85">Combo</div>
              <div className="text-3xl leading-tight tabular-nums">{hud.combo > 0 ? `×${hud.combo}` : '—'}</div>
            </div>
            <span className="sr-only" role="status">{hud.crunches ? `Crunch is hungry: ${hud.crunches} ready` : `Crunch: ${hud.hunger} of ${CRUNCH_LINES} lines`}</span>
          </div>
        )}
      </div>
    </GameShell>
  );
}
