// 🏃 Rush Runner's 3D city (gameId rush_3d): three lanes, swipe to change lane, jump and roll.
// Rules: rushLogic.ts · pictures: rush/rushScene.ts (Three.js) · this file: input, sounds and HUD.
import { useCallback, useEffect, useRef, useState } from 'react';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { useGameLoop } from '../../games/engine/useGameLoop';
import { useSwipeInput } from '../../games/engine/useSwipeInput';
import { useGameStore } from '../../store';
import { playClick, playHit, playNote, playPerfect, playUnlock } from '../../utils/sounds';
import { GUIDE, HEARTS, POWER_TICKS, TICK_HZ, createRush, pilot, press, scoreOf, stepRush, takeEvents } from './rushLogic';
import type { Move, Power, RushWorld } from './rushLogic';
import { RushScene } from './rush/rushScene';
import type { Pose } from './rush/rushScene';
import { RUNNERS, runnerById } from './rush/runners';
import { POWER_COLOR } from './rush/shapes';

const params = new URLSearchParams(window.location.search);
const DEBUG = params.has('debug');
const SEED = params.get('seed');
const FPS = params.has('fps');
const RUNNER_KEY = 'rush_runner';
const TAP_MS = 260;
/** Frames the world holds still after a bonk, so it is felt. */
const HIT_PAUSE = 5;
const MOVES: Move[] = ['up', 'right', 'down', 'left']; // in useSwipeInput's order
/** Coins in a row climb a happy scale. */
const SCALE = [784, 880, 988, 1175, 1319, 1568, 1760];

const POWERS: Record<Power, { icon: string; name: string; got: string }> = {
  magnet: { icon: '🧲', name: 'Coin magnet', got: 'Coin magnet!' },
  double: { icon: '⭐', name: 'Double coins', got: 'Double coins!' },
  shield: { icon: '🛡️', name: 'Shield', got: 'Shield up!' },
  heart: { icon: '💗', name: 'Extra heart', got: 'Heart back!' },
};

interface Hud { score: number; coins: number; hearts: number; magnet: number; double: number; shield: boolean; hint: string }
const START_HUD: Hud = { score: 0, coins: 0, hearts: HEARTS, magnet: 0, double: 0, shield: false, hint: '' };
const calmDevice = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const savedRunner = () => { try { return runnerById(localStorage.getItem(RUNNER_KEY)).id; } catch { return RUNNERS[0].id; } };

export default function RushRunner3D({ onClassic }: { onClassic: (why?: 'broken') => void }) {
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [runner, setRunner] = useState(savedRunner);
  const [hud, setHud] = useState<Hud>(START_HUD);
  const [toast, setToast] = useState({ id: 0, text: '', color: '#fff' });
  const [over, setOver] = useState({ score: 0, coins: 0, metres: 0, near: 0 });

  const areaRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const scene = useRef<RushScene | null>(null);
  const world = useRef<RushWorld>(createRush(1));
  const before = useRef({ dist: 0, x: 0, y: 0 });
  const statusRef = useRef(status);
  statusRef.current = status;
  const hold = useRef(false);
  const freeze = useRef(0);
  const chain = useRef({ n: 0, tick: 0 });
  const wantStart = useRef(false);
  const skip = useRef(0);

  // ---- The 3D scene lives as long as this screen does.
  useEffect(() => {
    let gone = false;
    let s: RushScene;
    try { s = new RushScene(boxRef.current!); } catch { onClassic('broken'); return; }
    scene.current = s;
    s.calm = calmDevice();
    s.load(savedRunner()).then(() => { if (!gone) setLoaded(true); }, () => { if (!gone) onClassic('broken'); });
    const ro = new ResizeObserver(() => s.resize());
    ro.observe(boxRef.current!);
    // The device can take the graphics away (many tabs, a long time in the background): pause, and
    // Three.js draws again when they come back.
    const lost = () => { if (statusRef.current === 'playing') setStatus('paused'); };
    s.canvas.addEventListener('webglcontextlost', lost);
    return () => { gone = true; ro.disconnect(); s.canvas.removeEventListener('webglcontextlost', lost); s.dispose(); scene.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showHud = useCallback(() => {
    const w = world.current;
    setHud({
      score: scoreOf(w), coins: w.coins, hearts: w.hearts, shield: w.shield,
      magnet: w.magnet / POWER_TICKS.magnet, double: w.double / POWER_TICKS.double,
      hint: w.guided ? GUIDE.find(g => w.dist >= g.from && w.dist < g.to)?.text ?? '' : '',
    });
  }, []);
  const say = (text: string, color: string) => setToast(t => ({ id: t.id + 1, text, color }));

  const begin = useCallback(() => {
    const firstEver = (useGameStore.getState().highScores.rush_3d ?? 0) === 0;
    world.current = createRush(SEED ? Number(SEED) : Math.floor(Math.random() * 1e9), firstEver);
    before.current = { dist: 0, x: 0, y: 0 };
    freeze.current = 0;
    chain.current = { n: 0, tick: 0 };
    scene.current?.snap('play');
    setToast(t => ({ ...t, text: '' }));
    showHud();
    setRound(r => r + 1);
    setStatus('playing');
  }, [showHud]);
  const start = () => { if (loaded) begin(); else wantStart.current = true; };
  useEffect(() => { if (loaded && wantStart.current) { wantStart.current = false; begin(); } }, [loaded, begin]);

  const step = useCallback(() => {
    const w = world.current;
    const s = scene.current;
    before.current = { dist: w.dist, x: w.x, y: w.y };
    stepRush(w);
    for (const e of takeEvents(w)) {
      if (e.type === 'coin') {
        const c = chain.current;
        c.n = w.tick - c.tick < 45 ? c.n + 1 : 0;
        c.tick = w.tick;
        playNote(SCALE[Math.min(c.n, SCALE.length - 1)], 0.09, 'triangle', 0.07);
        s?.burst(e.lane, e.y, e.at, 5, '#ffd84a');
      } else if (e.type === 'power') {
        playUnlock();
        s?.burst(w.x, 1.2, w.dist, 18, POWER_COLOR[e.kind], 1.4);
        say(`${POWERS[e.kind].icon} ${POWERS[e.kind].got}`, '#fff');
      } else if (e.type === 'hit') {
        playHit();
        s?.shake(e.shielded ? 0.6 : 1);
        s?.squash();
        s?.burst(w.x, 1, w.dist + 1, 16, e.shielded ? '#7dd3fc' : '#ffffff', 1.5);
        if (!s?.calm) freeze.current = HIT_PAUSE;
        say(e.shielded ? '🛡️ Shield saved you!' : 'Bonk!', e.shielded ? '#bae6fd' : '#fecdd3');
      } else if (e.type === 'near') {
        playPerfect();
        say('Close one! +20', '#fde047');
      } else if (e.type === 'jump') playNote(420, 0.12, 'sine', 0.08);
      else if (e.type === 'roll') playNote(260, 0.12, 'sine', 0.08);
      else if (e.type === 'lane') playNote(600, 0.05, 'sine', 0.05);
      else if (e.type === 'land') { s?.squash(); s?.burst(w.x, 0.1, w.dist, 4, '#e6e0ff', 0.6); }
      else if (e.type === 'over') {
        setOver({ score: scoreOf(w), coins: w.coins, metres: Math.floor(w.dist), near: w.nearMisses });
        setStatus('over');
      }
    }
    if (w.tick % 6 === 0 || w.over) showHud();
  }, [showHud]);

  useGameLoop({
    tickHz: TICK_HZ,
    running: status === 'playing',
    update: () => {
      if (hold.current) return;
      if (freeze.current > 0) { freeze.current--; before.current = { dist: world.current.dist, x: world.current.x, y: world.current.y }; return; }
      step();
    },
    draw: alpha => {
      const s = scene.current;
      if (!s?.ready) return;
      const at = statusRef.current;
      // Behind a card nobody is steering, so fewer frames save the battery. Paused: a still picture,
      // redrawn now and then in case the screen was turned.
      if (at !== 'playing' && skip.current++ % (at === 'paused' ? 15 : 2)) return;
      const w = world.current, b = before.current, a = hold.current ? 1 : alpha;
      const pose: Pose = at === 'over' ? 'cheer' : at === 'ready' ? 'idle' : 'play';
      s.draw(w, { dist: b.dist + (w.dist - b.dist) * a, x: b.x + (w.x - b.x) * a, y: b.y + (w.y - b.y) * a }, pose, at === 'paused');
    },
    onHidden: () => { if (statusRef.current === 'playing') setStatus('paused'); },
  });

  // ---- Input: swipe or arrow keys; or tap the left side, the right side or the middle (jump).
  const swiped = useRef(false);
  const move = useCallback((m: Move) => { if (statusRef.current === 'playing') press(world.current, m); }, []);
  useSwipeInput(areaRef, d => { swiped.current = true; move(MOVES[d]); }, 24);
  const down = useRef({ x: 0, t: 0 });
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat && statusRef.current === 'playing') { e.preventDefault(); move('up'); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [move]);
  const tap = (e: React.PointerEvent) => {
    if (swiped.current || performance.now() - down.current.t > TAP_MS) return;
    const box = areaRef.current!.getBoundingClientRect();
    const part = (e.clientX - box.left) / box.width;
    move(part < 0.33 ? 'left' : part > 0.67 ? 'right' : 'up');
  };

  const pickRunner = (id: string) => {
    playClick();
    setRunner(id);
    try { localStorage.setItem(RUNNER_KEY, id); } catch { /* private mode */ }
    scene.current?.setRunner(id).catch(() => { /* the runner on screen stays */ });
  };

  // ?debug: tests drive the round themselves.
  useEffect(() => {
    if (!DEBUG) return;
    const seen = new Map<number, boolean>();
    (window as unknown as Record<string, unknown>).__rush = {
      hold: (on = true) => { hold.current = on; },
      step: (n = 1) => { for (let i = 0; i < n && !world.current.over; i++) step(); showHud(); },
      autoplay: (n = 60, care = 1) => { for (let i = 0; i < n && !world.current.over; i++) { pilot(world.current, care, seen); step(); } showHud(); },
      press: (m: Move) => press(world.current, m),
      state: () => { const w = world.current; return { score: scoreOf(w), dist: w.dist, lane: w.lane, x: w.x, y: w.y, roll: w.roll, hearts: w.hearts, coins: w.coins, speed: w.speed, over: w.over }; },
      world: () => world.current,
      info: () => scene.current?.info(),
    };
    return () => { delete (window as unknown as Record<string, unknown>).__rush; };
  }, [step, showHud]);

  // ?fps: a small meter for checking the speed on a real iPad.
  const [meter, setMeter] = useState('');
  useEffect(() => {
    if (!FPS) return;
    let raf = 0, n = 0, from = performance.now(), worst = 0, last = from;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      n++; worst = Math.max(worst, now - last); last = now;
      if (now - from < 1000) return;
      const i = scene.current?.info();
      setMeter(`${Math.round((n * 1000) / (now - from))} fps · slowest ${Math.round(worst)} ms · ×${i?.dpr.toFixed(2)} pixels · shadows ${i?.shadows ? 'on' : 'off'}`);
      n = 0; worst = 0; from = now;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const me = runnerById(runner);
  return (
    <GameShell
      swipeGame
      gameId="rush_3d" title="Rush Runner" icon="🏃" xpScale={30}
      status={status} score={over.score} round={round}
      overTitle={over.score > 0 ? `Great run, ${me.name}!` : 'Bonk! Have another go!'}
      overStats={[
        { label: 'Distance', value: `${over.metres.toLocaleString()} m` },
        { label: 'Coins', value: `🪙 ${over.coins}` },
        ...(over.near ? [{ label: 'Close ones', value: `⚡ ${over.near}` }] : []),
      ]}
      startLabel={loaded ? '▶ Start running!' : '⏳ Building the city…'}
      onStart={start} onPause={() => setStatus('paused')} onResume={() => setStatus('playing')}
      readyContent={
        <div>
          <p className="font-fredoka text-xl mb-2">Pick your runner!</p>
          <div className="grid grid-cols-4 gap-2 mb-3" role="group" aria-label="Runner">
            {RUNNERS.map(r => (
              <button key={r.id} onClick={() => pickRunner(r.id)} aria-pressed={runner === r.id}
                className={`rounded-2xl border-2 p-1 ${runner === r.id ? 'border-yellow-300 bg-yellow-300/25' : 'border-white/15 bg-white/10'}`}>
                <img src={`${import.meta.env.BASE_URL}models/rush/${r.id}.webp`} alt="" width={160} height={160} draggable={false}
                  className="w-full aspect-square object-contain" />
                <span className="block font-fredoka text-lg leading-tight">{r.name}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 mb-3 font-nunito text-base text-violet-100">
            {[['← →', 'Change lane'], ['↑', 'Jump'], ['↓', 'Roll']].map(([k, t]) => (
              <div key={t} className="rounded-xl bg-white/10 py-1.5"><b className="block font-fredoka text-xl text-white">{k}</b>{t}</div>
            ))}
          </div>
          <p className="font-nunito text-base text-violet-200 mb-3">Swipe anywhere. You have {HEARTS} hearts!</p>
          <button onClick={() => { playClick(); onClassic(); }} className="w-full min-h-[44px] rounded-xl bg-white/10 font-nunito text-base px-3 mb-1">
            🦖 Play the classic runner instead
          </button>
        </div>
      }
    >
      <div ref={areaRef} className="absolute inset-0 game-surface overflow-hidden" style={{ touchAction: 'none' }} data-testid="rush-3d"
        onPointerDown={e => { swiped.current = false; down.current = { x: e.clientX, t: performance.now() }; }} onPointerUp={tap}>
        <div ref={boxRef} className="absolute inset-0" />
        {FPS && <div className="absolute bottom-2 left-2 z-10 rounded bg-black/70 px-2 py-1 font-mono text-sm pointer-events-none">{meter}</div>}
        {status !== 'ready' && (
          <div className="absolute inset-x-0 top-0 p-3 pointer-events-none flex items-start justify-between gap-3 font-fredoka">
            <div className="flex flex-col gap-2 items-start">
              <div className="rounded-full bg-indigo-950/60 px-3 py-1 text-2xl tracking-wide" role="img" aria-label={`${hud.hearts} hearts left`}>
                {'❤️'.repeat(hud.hearts)}<span className="opacity-30 grayscale">{'❤️'.repeat(HEARTS - hud.hearts)}</span>
              </div>
              {hud.shield && <span className="rounded-full bg-indigo-950/60 px-3 py-1 text-xl">🛡️</span>}
              {(['magnet', 'double'] as const).map(k => hud[k] > 0 && (
                <span key={k} className="rounded-full bg-indigo-950/60 px-3 py-1 text-xl flex items-center gap-2">
                  {POWERS[k].icon}
                  <span className="block w-16 h-2 rounded-full bg-white/25 overflow-hidden"><span className="block h-full rounded-full origin-left" style={{ width: `${hud[k] * 100}%`, background: POWER_COLOR[k] }} /></span>
                </span>
              ))}
            </div>
            <div className="rounded-2xl bg-indigo-950/60 px-4 py-1.5 text-right leading-tight">
              <div className="text-3xl md:text-4xl tabular-nums" data-testid="rush-score">{hud.score.toLocaleString()}</div>
              <div className="text-xl text-yellow-300 tabular-nums">🪙 {hud.coins}</div>
            </div>
          </div>
        )}
        {status === 'playing' && (hud.hint
          ? <div className="absolute inset-x-0 top-[24%] text-center pointer-events-none"><span className="inline-block rounded-2xl bg-indigo-950/75 px-5 py-3 font-fredoka text-2xl md:text-3xl">{hud.hint}</span></div>
          : toast.text && <div key={toast.id} className="rush-toast absolute inset-x-0 top-[22%] text-center pointer-events-none font-fredoka text-3xl md:text-4xl" style={{ color: toast.color }}>{toast.text}</div>)}
      </div>
    </GameShell>
  );
}
