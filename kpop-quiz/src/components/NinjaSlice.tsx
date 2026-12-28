// 🥷 Ninja Slice (gameId ninja_slice): full-screen fruit slicing, 45 seconds, 3 hearts.
// Rules: games/ninjaSliceLogic.ts · pictures: games/slice/ · this file: input, sounds and HUD.
import { useCallback, useEffect, useRef, useState } from 'react';
import GameShell from '../games/engine/GameShell';
import type { ShellStatus } from '../games/engine/GameShell';
import { useCanvasSize, useGameLoop } from '../games/engine/useGameLoop';
import { useGameStore } from '../store';
import { playNote, playPerfect, playSplash, playSquish, playSwish, playTick, playUnlock } from '../utils/sounds';
import {
  COMBO_TICKS, GAME_SECONDS, GUIDE, HEARTS, STORM_TICKS, TICK_HZ, comboMult, createSlice, secondsLeft, setView, stepSlice, swipe, takeEvents, viewFor,
} from './games/ninjaSliceLogic';
import type { SliceWorld, View } from './games/ninjaSliceLogic';
import { SliceScene } from './games/slice/sliceScene';

const params = new URLSearchParams(window.location.search);
const DEBUG = params.has('debug');
const SEED = params.get('seed');
const FPS = params.has('fps');
/** Fruit in a row climb a happy scale. */
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];

interface Hud { score: number; left: number; hearts: number; combo: number; comboLeft: number; storm: number; hint: string }
const START: Hud = { score: 0, left: GAME_SECONDS, hearts: HEARTS, combo: 0, comboLeft: 0, storm: 0, hint: '' };

export default function NinjaSlice() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);
  const scene = useRef<SliceScene | null>(null);
  const world = useRef<SliceWorld>(createSlice(1, { w: 760, h: 950 }));
  const view = useRef<View>({ w: 760, h: 950, scale: 1 });
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState<Hud>(START);
  const [over, setOver] = useState({ score: 0, title: '', sliced: 0, combo: 0, many: 0, hearts: 0 });
  const statusRef = useRef(status);
  statusRef.current = status;
  const hold = useRef(false);
  const freeze = useRef(0);
  const last = useRef(0);

  useEffect(() => {
    const s = new SliceScene(canvasRef.current!);
    s.calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    scene.current = s;
    return () => { scene.current = null; };
  }, []);

  const showHud = useCallback(() => {
    const w = world.current;
    setHud({
      score: w.score, left: Math.max(0, secondsLeft(w)), hearts: w.hearts, combo: w.combo, comboLeft: w.comboLeft / COMBO_TICKS, storm: w.storm / STORM_TICKS,
      hint: w.guided ? GUIDE.find(g => g.wave === w.waves)?.text ?? '' : '',
    });
  }, []);

  /** The screen may have been turned since the last frame. */
  const fit = useCallback(() => {
    const { w, h, dpr } = size.current;
    if (!w || !h) return;
    const v = viewFor(w, h);
    if (v.w !== view.current.w || v.h !== view.current.h) { view.current = v; setView(world.current, v); }
    scene.current?.resize(v, dpr);
  }, [size]);

  const start = useCallback(() => {
    fit();
    const firstEver = (useGameStore.getState().highScores.ninja_slice ?? 0) === 0;
    world.current = createSlice(SEED ? Number(SEED) : Math.floor(Math.random() * 1e9), view.current, firstEver);
    scene.current?.reset();
    freeze.current = 0;
    showHud();
    setRound(r => r + 1);
    setStatus('playing');
  }, [fit, showHud]);

  /** Sounds, pictures and the HUD for what has just happened. */
  const tell = useCallback(() => {
    const w = world.current, s = scene.current;
    let fresh = false;
    for (const e of takeEvents(w)) {
      s?.on(e);
      if (e.type !== 'launch' && e.type !== 'second') fresh = true;
      if (e.type === 'slice') { playSquish(); playNote(SCALE[Math.min(e.combo - 1, SCALE.length - 1)], 0.1, 'triangle', 0.09); }
      else if (e.type === 'many') { playPerfect(); if (!s?.calm) freeze.current = 3; }
      else if (e.type === 'bomb') { playSplash(); if (!s?.calm) freeze.current = 7; }
      else if (e.type === 'clock') playPerfect();
      else if (e.type === 'storm') playUnlock();
      else if (e.type === 'second') playTick();
      else if (e.type === 'over') {
        setOver({ score: w.score, title: e.why === 'time' ? "Time's up!" : 'Inked! Have another go!', sliced: w.sliced, combo: w.bestCombo, many: w.bestMany, hearts: w.hearts });
        setStatus('over');
      }
    }
    if (fresh || w.tick % 6 === 0) showHud();
  }, [showHud]);

  const step = useCallback(() => { stepSlice(world.current); scene.current?.tick(world.current); tell(); }, [tell]);

  useGameLoop({
    tickHz: TICK_HZ,
    running: status === 'playing',
    update: () => {
      if (hold.current) return;
      if (freeze.current > 0) { freeze.current--; return; }
      step();
    },
    draw: alpha => {
      const now = performance.now();
      if (statusRef.current === 'playing') scene.current?.tune(now - last.current);
      last.current = now;
      fit();
      // After the last slice the halves still fall behind the card.
      if (statusRef.current === 'over') scene.current?.tick(world.current);
      scene.current?.draw(world.current, hold.current || freeze.current ? 1 : alpha, statusRef.current !== 'playing');
    },
    onHidden: () => { if (statusRef.current === 'playing') setStatus('paused'); },
  });

  /* ---------- the blade (Pointer Events: one path for finger, pen and mouse) ---------- */
  const blade = useRef({ id: -1, x: 0, y: 0, swish: 0 });
  const toWorld = (x: number, y: number) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: (x - r.left) / view.current.scale, y: (y - r.top) / view.current.scale };
  };
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (statusRef.current !== 'playing' || blade.current.id !== -1) return; // one blade at a time
    const p = toWorld(e.clientX, e.clientY);
    blade.current = { id: e.pointerId, ...p, swish: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    scene.current?.touch(p.x, p.y, true);
    swipe(world.current, p.x, p.y, p.x, p.y);
    tell();
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = blade.current;
    if (e.pointerId !== b.id || statusRef.current !== 'playing') return;
    // Safari hands over several finger positions at once; using them all keeps curves round.
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const m of all.length ? all : [e.nativeEvent]) {
      const p = toWorld(m.clientX, m.clientY), far = Math.hypot(p.x - b.x, p.y - b.y);
      if (far < 2) continue;
      if (far > 26 && world.current.tick - b.swish > 16) { b.swish = world.current.tick; playSwish(); }
      swipe(world.current, b.x, b.y, p.x, p.y);
      scene.current?.touch(p.x, p.y, false);
      b.x = p.x; b.y = p.y;
    }
    tell();
  };
  const onUp = (e: React.PointerEvent) => { if (e.pointerId === blade.current.id) blade.current.id = -1; };

  // ?debug: tests drive the round themselves.
  useEffect(() => {
    if (!DEBUG) return;
    (window as unknown as Record<string, unknown>).__ninja = {
      hold: (on = true) => { hold.current = on; },
      step: (n = 1) => { for (let i = 0; i < n && !world.current.over; i++) step(); showHud(); },
      world: () => world.current,
      view: () => view.current,
      info: () => scene.current?.info(),
      /** Slices every fruit in the air (and the bombs, if asked) for n ticks. */
      autoplay: (n = 60, bombs = false) => {
        for (let i = 0; i < n && !world.current.over; i++) {
          step();
          const w = world.current;
          for (const it of [...w.items]) if ((it.kind !== 'bomb' || bombs) && it.y < w.view.h * 0.6
            && (bombs || !w.items.some(b => b.kind === 'bomb' && Math.hypot(b.x - it.x, b.y - it.y) < b.r + 30))) { swipe(w, it.x - 20, it.y - 8, it.x + 20, it.y + 8); tell(); }
        }
        showHud();
      },
    };
    return () => { delete (window as unknown as Record<string, unknown>).__ninja; };
  }, [step, showHud, tell]);

  // ?fps: a small meter for checking the speed on a real iPad.
  const [meter, setMeter] = useState('');
  useEffect(() => {
    if (!FPS) return;
    let raf = 0, n = 0, from = performance.now(), worst = 0, before = from;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      n++; worst = Math.max(worst, now - before); before = now;
      if (now - from < 1000) return;
      setMeter(`${Math.round((n * 1000) / (now - from))} fps · slowest ${Math.round(worst)} ms`);
      n = 0; worst = 0; from = now;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const mult = comboMult(hud.combo);
  return (
    <GameShell
      swipeGame
      gameId="ninja_slice" title="Ninja Slice" icon="🥷" xpScale={10}
      status={status} score={over.score} round={round}
      overTitle={over.title}
      overStats={[
        { label: 'Fruit sliced', value: `${over.sliced}` },
        { label: 'Best combo', value: `${over.combo}` },
        { label: 'Most in one swipe', value: `${over.many}` },
        { label: 'Hearts left', value: `${over.hearts} of ${HEARTS}` },
      ]}
      startLabel="▶ Start slicing!"
      onStart={start} onPause={() => { blade.current.id = -1; setStatus('paused'); }} onResume={() => setStatus('playing')}
      readyContent={
        <ul className="text-left font-nunito text-lg text-violet-100 space-y-1.5">
          <li><b className="text-white">Swipe</b> across the fruit to slice it.</li>
          <li><b className="text-white">Keep going</b> without a break: the combo makes every fruit worth more, up to ×10.</li>
          <li><b className="text-white">Three or more in one swipe</b> pay a bonus.</li>
          <li><b className="text-white">Clock</b> +3 seconds. <b className="text-white">Star</b> starts a fruit storm!</li>
          <li><b className="text-white">Ink bombs</b> cost a heart. You have {HEARTS}.</li>
        </ul>
      }
    >
      <div className="absolute inset-0 game-surface overflow-hidden" style={{ touchAction: 'none' }} data-testid="ninja-area"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
        {FPS && <div className="absolute bottom-2 left-2 z-10 rounded bg-black/70 px-2 py-1 font-mono text-sm pointer-events-none">{meter}</div>}
        {status !== 'ready' && (
          <div className="absolute inset-x-0 top-0 p-3 pointer-events-none grid grid-cols-3 items-start font-fredoka">
            <div className="justify-self-start flex flex-col gap-2 items-start">
              <div className="rounded-2xl bg-indigo-950/60 px-4 py-1.5 text-3xl md:text-4xl tabular-nums" data-testid="ninja-score">{hud.score.toLocaleString()}</div>
              {mult > 1 && (
                <div className="rounded-2xl bg-orange-500 px-3 pt-0.5 pb-1.5 text-2xl leading-tight" data-testid="ninja-combo">
                  ×{mult} <span className="text-lg">combo</span>
                  <span className="block h-1.5 rounded-full bg-white/35 overflow-hidden"><span className="block h-full rounded-full bg-white" style={{ width: `${hud.comboLeft * 100}%` }} /></span>
                </div>
              )}
            </div>
            <div className={`justify-self-center rounded-2xl px-4 py-1.5 text-3xl md:text-4xl tabular-nums ${hud.left <= 5 ? 'bg-rose-600' : hud.storm > 0 ? 'bg-amber-500' : 'bg-indigo-950/60'}`}
              role="timer" aria-label={`${hud.left} seconds left`}>{hud.left}</div>
            <div className="justify-self-end rounded-2xl bg-indigo-950/60 px-3 py-2 flex gap-1" role="img" aria-label={`${hud.hearts} hearts left`}>
              {Array.from({ length: HEARTS }, (_, i) => <Heart key={i} full={i < hud.hearts} />)}
            </div>
          </div>
        )}
        {status === 'playing' && hud.hint && (
          <div className="absolute inset-x-0 top-[20%] text-center pointer-events-none px-4">
            <span className="inline-block rounded-2xl bg-indigo-950/75 px-5 py-3 font-fredoka text-2xl md:text-3xl">{hud.hint}</span>
          </div>
        )}
      </div>
    </GameShell>
  );
}

function Heart({ full }: { full: boolean }) {
  return (
    <svg viewBox="0 0 24 22" className="w-7 h-7 md:w-8 md:h-8" aria-hidden="true">
      <path d="M12 21C5 15.6 1.5 11.8 1.5 7.4 1.5 4 4.1 1.5 7.2 1.5c2 0 3.8 1.1 4.8 2.8 1-1.700 2.800-2.800 4.800-2.800 3.100 0 5.700 2.500 5.700 5.900 0 4.400-3.500 8.200-10.500 13.600z"
        fill={full ? '#ff5470' : 'rgba(255,255,255,0.16)'} stroke={full ? '#fff' : 'rgba(255,255,255,0.4)'} strokeWidth="1.4" />
      {full && <ellipse cx="7" cy="6.300" rx="2.400" ry="1.500" fill="#fff" opacity="0.65" transform="rotate(-35 7 6.300)" />}
    </svg>
  );
}
