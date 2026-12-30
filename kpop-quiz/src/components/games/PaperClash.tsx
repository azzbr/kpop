import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { useGameLoop, useCanvasSize } from '../../games/engine/useGameLoop';
import { useSteerInput } from '../../games/engine/useSteerInput';
import { createRng } from '../../games/engine/rng';
import { useGameStore } from '../../store';
import { playCoin, playNote, playPerfect, playPop, playUnlock } from '../../utils/sounds';
import { clamp, picture } from './art/kit';
import { createWorld, step, steerAngle, steerDir, percentOf, GOODY_KINDS, GOODY_TICKS, SAFE_START_TICKS, TICK_HZ } from './paperClashLogic';
import type { World, Dir, Difficulty, GoodyKind } from './paperClashLogic';
import { goody } from './paper/paperArt';
import { PaperScene } from './paper/paperScene';
import { drawPixelArt } from '../secret/pixelLogic';

// 🗺️ Paper Clash: draw loops on a big sheet of paper and own everything inside them.
// Rules: paperClashLogic.ts · pictures: paper/ · this file: steering, sounds and the counters.

const ROUND_SECONDS = 180;
const ROUND_TICKS = ROUND_SECONDS * TICK_HZ;
/** How long we look at the splash before the card comes. */
const GOODBYE_MS = 1100;
const GLASS = { background: 'rgba(38,20,70,.8)' };
const TIPS: Record<GoodyKind, string> = { bolt: 'Super speed', snow: 'Slows the others', bubble: 'Keeps you safe' };

interface Feed { text: string; t: number }
interface Hud { secondsLeft: number; myPct: number; board: { name: string; emoji: string; color: string; pct: number; me: boolean }[]; powers: { kind: GoodyKind; left: number }[] }

const params = new URLSearchParams(window.location.search);
const DEBUG = params.has('debug');
const SEED = params.get('seed');

export default function PaperClash() {
  const userName = useGameStore(s => s.userName);
  const equipped = useGameStore(s => s.equipped);
  const pixelArt = useGameStore(s => s.pixelArt);
  const setGameState = useGameStore(s => s.setGameState);
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [showPad, setShowPad] = useState(false);
  const [hud, setHud] = useState<Hud>({ secondsLeft: ROUND_SECONDS, myPct: 0, board: [], powers: [] });
  const [over, setOver] = useState({ score: 0, title: '', kills: 0, seconds: 0 });

  const worldRef = useRef<World | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;
  const scene = useRef(new PaperScene());
  const demo = useRef<{ w: World; at: number } | null>(null);
  const goodbye = useRef<{ at: number; title: string } | null>(null);
  const feed = useRef<Feed[]>([]);
  const peakPct = useRef(0);
  const holdRef = useRef(false);
  // The arena waits for her first move, so a round never ends before she has touched the screen.
  const [waiting, setWaiting] = useState(true);
  const waitingRef = useRef(true);
  const go = useCallback(() => { if (waitingRef.current) { waitingRef.current = false; setWaiting(false); } }, []);
  const [claims, setClaims] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const size = useCanvasSize(canvasRef);
  const minimap = useMemo(() => document.createElement('canvas'), []);

  // Pixel Studio art worn as the player's token.
  const skinArt = pixelArt.find(a => a.id === equipped.skin) ?? null;
  const skin = useMemo(() => {
    if (!skinArt) return null;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    drawPixelArt(ctx, skinArt, 0, 0, 64);
    return c;
  }, [skinArt]);

  const refreshMinimap = useCallback(() => {
    const w = worldRef.current;
    if (!w) return;
    minimap.width = w.size;
    minimap.height = w.size;
    const ctx = minimap.getContext('2d')!;
    const img = ctx.createImageData(w.size, w.size);
    const rgb = w.players.map(p => hexToRgb(p.color));
    for (let i = 0; i < w.owner.length; i++) {
      const o = w.owner[i];
      const [r, g, b] = o ? rgb[o - 1] : [255, 253, 246];
      img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = w.arena[i] ? 255 : 0;
    }
    ctx.putImageData(img, 0, 0);
  }, [minimap]);

  const updateHud = useCallback(() => {
    const w = worldRef.current;
    if (!w) return;
    const board = w.players
      .filter(p => p.alive || p.isHuman)
      .map(p => ({ name: p.isHuman ? 'You' : p.name, emoji: p.emoji, color: p.color, pct: percentOf(w, p.id), me: p.isHuman }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5);
    setHud({ secondsLeft: Math.max(0, Math.ceil((ROUND_TICKS - w.tick) / TICK_HZ)), myPct: percentOf(w, 1), board, powers: GOODY_KINDS.map(kind => ({ kind, left: ((kind === 'bolt' ? w.boltUntil : kind === 'snow' ? w.snowUntil : w.players[0].safeUntil) - w.tick) / GOODY_TICKS[kind] })).filter(p => p.left > 0 && (p.kind !== 'bubble' || w.tick > SAFE_START_TICKS)) });
  }, []);

  const endRound = useCallback((title: string) => {
    const w = worldRef.current!;
    const pct = Math.max(peakPct.current, percentOf(w, 1));
    setOver({ score: Math.round(pct * 10), title, kills: w.players[0].kills, seconds: Math.round(w.tick / TICK_HZ) });
    setStatus('over');
  }, []);

  const start = useCallback(() => {
    const seed = SEED ? Number(SEED) : Math.floor(Math.random() * 1e9);
    const w = createWorld({ rng: createRng(seed), difficulty, safeTicks: SAFE_START_TICKS, goodies: true, humanName: userName || 'You', humanEmoji: equipped.avatar, humanColor: equipped.color });
    worldRef.current = w;
    feed.current = [];
    scene.current.reset(w);
    goodbye.current = null;
    waitingRef.current = true;
    setWaiting(true);
    setClaims(0);
    peakPct.current = percentOf(w, 1);
    if (skin && equipped.skin) useGameStore.getState().findSecret('pixel_skin');
    refreshMinimap();
    updateHud();
    setRound(r => r + 1);
    setStatus('playing');
  }, [difficulty, equipped, userName, refreshMinimap, updateHud, skin]);

  const tick = useCallback(() => {
    const w = worldRef.current;
    if (!w || statusRef.current !== 'playing') return;
    if (goodbye.current) return; // the splash; draw() ends the round
    step(w);
    scene.current.hear(w, w.events);
    const me = w.players[0];
    const now = performance.now();
    let changed = false;
    for (const e of w.events) {
      if (e.type === 'goody') { playUnlock(); continue; }
      changed = true;
      if (e.type === 'claim' && e.playerId === 1) {
        setClaims(c => c + 1);
        if (((e.cells ?? 0) / w.arenaCells) * 100 >= 3) playPerfect(); else playCoin();
      }
      if (e.type === 'death' && e.playerId !== 1) {
        const victim = w.players[e.playerId - 1], by = e.byId ? w.players[e.byId - 1] : null;
        feed.current.unshift({ text: by && by !== victim ? `${by.isHuman ? 'You' : by.name} knocked out ${victim.name}!` : `${victim.name} is out!`, t: now });
        feed.current = feed.current.slice(0, 3);
        if (e.byId === 1) playPop();
      }
    }
    if (changed) refreshMinimap();
    if (equipped.trail && me.alive && w.tick % 3 === 0) scene.current.drop(me.prevX, me.prevY);
    peakPct.current = Math.max(peakPct.current, percentOf(w, 1));
    if (w.tick % 10 === 0 || w.events.length) updateHud();

    if (!me.alive) {
      playNote(196, 0.3, 'triangle', 0.16);
      const deathEvent = w.events.find(e => e.type === 'death' && e.playerId === 1);
      const by = deathEvent?.byId ? w.players[deathEvent.byId - 1] : null;
      goodbye.current = { at: now + GOODBYE_MS, title: me.deathCause === 'wall' ? 'You left the paper!' : me.deathCause === 'own_trail' ? 'You crossed your own trail!' : by ? `Knocked out by ${by.emoji} ${by.name}!` : 'Knocked out!' };
    } else if (w.tick >= ROUND_TICKS || percentOf(w, 1) >= 99.5) endRound("Time's up!");
  }, [endRound, refreshMinimap, updateHud, equipped.trail]);

  const draw = useCallback((alpha: number) => {
    const el = canvasRef.current;
    if (!el) return;
    const playing = statusRef.current === 'playing';
    // Behind the start card a round plays by itself.
    if (statusRef.current === 'ready' && !worldRef.current) {
      const now = performance.now();
      const d = demo.current ??= (() => { const w = createWorld({ rng: createRng(11), humanThinks: true, humanEmoji: equipped.avatar, humanColor: equipped.color, humanName: 'You' }); w.players[0].safeUntil = Infinity; scene.current.reset(w); return { w, at: now }; })();
      for (let n = 0; d.at < now && n < 3; n++, d.at += 1000 / TICK_HZ) { step(d.w); scene.current.hear(d.w, d.w.events.map(e => ({ ...e }))); }
      if (d.at < now) d.at = now;
      scene.current.draw(el.getContext('2d')!, size.current, d.w, { alpha: clamp(1 - (d.at - now) / (1000 / TICK_HZ)), moving: true, trail: '', skin, map: minimap });
      return;
    }
    scene.current.draw(el.getContext('2d')!, size.current, worldRef.current, {
      alpha: playing && !waitingRef.current && !holdRef.current && !goodbye.current ? alpha : 1, moving: playing, trail: equipped.trail ?? '', skin, map: minimap,
    });
    const bye = goodbye.current;
    if (bye && playing && performance.now() > bye.at) { goodbye.current = null; endRound(bye.title); }
  }, [size, equipped.trail, equipped.avatar, equipped.color, skin, minimap, endRound]);

  const pause = useCallback(() => { if (statusRef.current === 'playing') setStatus('paused'); }, []);
  useGameLoop({ tickHz: TICK_HZ, update: () => { if (!holdRef.current && !waitingRef.current) tick(); }, draw, running: status === 'playing', onHidden: pause });

  const aim = useCallback((angle: number) => {
    const w = worldRef.current;
    if (w && statusRef.current === 'playing') { go(); steerAngle(w.players[0], angle); }
  }, [go]);
  const turn = useCallback((d: Dir) => {
    const w = worldRef.current;
    if (w && statusRef.current === 'playing') { go(); steerDir(w.players[0], d); }
  }, [go]);
  const touch = useSteerInput(areaRef, aim, turn);

  // Joystick ring under the finger (drawn in the DOM so it costs nothing on the canvas).
  const ringRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const t = touch.current, ring = ringRef.current, knob = knobRef.current;
      if (!ring || !knob) return;
      ring.style.opacity = t.active && statusRef.current === 'playing' ? '1' : '0';
      ring.style.transform = `translate(${t.ox - 44}px, ${t.oy - 44}px)`;
      knob.style.transform = `translate(${t.x - 18}px, ${t.y - 18}px)`;
      knob.style.opacity = ring.style.opacity;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [touch]);

  // Debug hook for automated tests: ?debug&seed=42 exposes the world and a step function.
  useEffect(() => {
    if (!DEBUG) return;
    const api = {
      get world() { return worldRef.current; },
      get status() { return statusRef.current; },
      start,
      hold: (on = true) => { holdRef.current = on; },
      steerAngle: (rad: number) => aim(rad),
      steerDir: (d: Dir) => turn(d),
      step: (n = 1) => { go(); for (let i = 0; i < n && statusRef.current === 'playing'; i++) tick(); },
      percent: () => (worldRef.current ? percentOf(worldRef.current, 1) : 0),
    };
    (window as unknown as { __game: typeof api }).__game = api;
    return () => { delete (window as unknown as { __game?: unknown }).__game; };
  }, [start, tick, aim, turn, go]);

  const icons = useMemo(() => Object.fromEntries(GOODY_KINDS.map(k => [k, picture(c => goody(c, k))])) as Record<GoodyKind, string>, []);
  const beginner = useGameStore(s => (s.highScores.paper_clash ?? 0) < 50);
  const mins = Math.floor(hud.secondsLeft / 60);
  const secs = String(hud.secondsLeft % 60).padStart(2, '0');

  return (
    <GameShell
      swipeGame
      gameId="paper_clash"
      title="Paper Clash"
      icon="🗺️"
      xpScale={6}
      status={status}
      score={over.score}
      round={round}
      formatScore={s => `${(s / 10).toFixed(1)}%`}
      overTitle={over.title}
      overStats={[
        { label: 'Knock-outs', value: String(over.kills) },
        { label: 'Survived', value: `${Math.floor(over.seconds / 60)}:${String(over.seconds % 60).padStart(2, '0')}` },
      ]}
      onStart={start}
      onPause={pause}
      onResume={() => setStatus('playing')}
      readyContent={
        <div className="text-left font-nunito text-base text-violet-100 space-y-3">
          <HowToPlay color={equipped.color} />
          <p className="text-lg leading-snug"><b>Drag</b> to steer. Go out, loop round and come home: everything inside is yours. Don't let anyone touch your trail!</p>
          <div className="grid grid-cols-3 gap-2 text-center font-bold leading-tight">
            {GOODY_KINDS.map(k => <div key={k} className="rounded-2xl bg-white/5 px-1 py-2"><img src={icons[k]} alt="" className="mx-auto h-11 w-11" />{TIPS[k]}</div>)}
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-2">
            <span className="w-12 h-12 rounded-full flex items-center justify-center text-3xl border-2 border-white overflow-hidden" style={{ background: equipped.color }}>
              {skin ? <img src={skin.toDataURL()} alt="" className="w-full h-full" style={{ imageRendering: 'pixelated' }} /> : equipped.avatar}
            </span>
            <span className="flex-1">Your look {equipped.trail && `· trail ${equipped.trail}`}</span>
            <button onClick={() => setGameState('locker')} className="min-h-[44px] px-3 rounded-xl bg-white/15 font-fredoka">🎒 Locker</button>
          </div>
          <div>
            <div className="font-fredoka text-lg mb-1">Bots</div>
            <div className="grid grid-cols-3 gap-2">
              {(['easy', 'normal', 'hard'] as Difficulty[]).map(d => (
                <button key={d} onClick={() => setDifficulty(d)}
                  className={`min-h-[48px] rounded-xl font-fredoka text-lg capitalize ${d === difficulty ? 'bg-fuchsia-500' : 'bg-white/10'}`}>{d}</button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-3 min-h-[44px]">
            <input type="checkbox" checked={showPad} onChange={e => setShowPad(e.target.checked)} className="w-6 h-6 accent-fuchsia-500" />
            Show arrow buttons too
          </label>
        </div>
      }
    >
      <div ref={areaRef} className="absolute inset-0 game-surface" style={{ touchAction: 'none' }}>
        <canvas ref={canvasRef} className="w-full h-full block" />

        <div ref={ringRef} className="absolute left-0 top-0 w-[88px] h-[88px] rounded-full border-4 border-violet-900/40 bg-white/40 pointer-events-none opacity-0" />
        <div ref={knobRef} className="absolute left-0 top-0 w-9 h-9 rounded-full bg-violet-700/70 pointer-events-none opacity-0" />

        {status === 'playing' || status === 'paused' ? (
          <>
            <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1.5 font-fredoka text-white">
              <div className="rounded-full px-4 py-1 text-xl tabular-nums" style={hud.secondsLeft <= 15 ? { background: '#e8364f' } : GLASS}>⏱️ {mins}:{secs}</div>
              <div className="rounded-full px-4 py-1 text-2xl tabular-nums" style={GLASS}>{hud.myPct.toFixed(1)}<span className="text-lg opacity-80">% yours</span></div>
              {hud.powers.map(p => (
                <div key={p.kind} className="flex items-center gap-2 rounded-full py-0.5 pl-1 pr-3" style={GLASS}>
                  <img src={icons[p.kind]} alt={TIPS[p.kind]} className="h-9 w-9" />
                  <span className="block h-2.5 w-16 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-white" style={{ width: `${Math.min(1, p.left) * 100}%` }} /></span>
                </div>
              ))}
            </div>
            <ol className="pointer-events-none absolute right-2 top-2 w-[166px] rounded-2xl px-2 py-2 font-nunito text-[15px] font-bold text-white sm:w-[190px]" style={GLASS}>
              {hud.board.map((b, i) => (
                <li key={b.name + i} className="flex items-center gap-1.5 rounded-lg px-1.5 leading-7" style={b.me ? { background: '#fff', color: '#2b1650' } : undefined}>
                  <span className="w-4 text-center">{i === 0 ? '👑' : i + 1}</span>
                  <span className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white/70" style={{ background: b.color }} />
                  <span className="flex-1 truncate">{b.name}</span>
                  <span className="tabular-nums">{b.pct.toFixed(1)}%</span>
                </li>
              ))}
            </ol>
            <FeedList feed={feed} />
            {status === 'playing' && (waiting || (claims === 0 && beginner)) && (
              <div className="absolute inset-x-0 top-[26%] px-4 text-center pointer-events-none" role="status">
                <span className="inline-block rounded-2xl px-5 py-3 font-fredoka text-xl text-white md:text-3xl" style={GLASS}>
                  {waiting ? '👆 Drag anywhere to start!' : 'Go out, loop round, and come home to claim it!'}
                </span>
              </div>
            )}
          </>
        ) : null}

        {showPad && status === 'playing' && (
          <div className="absolute bottom-4 left-4 grid grid-cols-3 gap-1 opacity-80">
            {([[null, 0, null], [3, null, 1], [null, 2, null]] as (Dir | null)[][]).flat().map((d, i) =>
              d === null ? <div key={i} className="w-16 h-16" /> : (
                <button key={i} onPointerDown={() => turn(d)}
                  className="w-16 h-16 rounded-2xl bg-white/20 text-3xl active:bg-white/40" aria-label={['Up', 'Right', 'Down', 'Left'][d]}>
                  {['⬆️', '➡️', '⬇️', '⬅️'][d]}
                </button>
              ))}
          </div>
        )}
      </div>
    </GameShell>
  );
}

/** Kill feed under the timer: re-renders a few times a second from the ref. */
function FeedList({ feed }: { feed: React.MutableRefObject<Feed[]> }) {
  const [, force] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => force(n => n + 1), 400);
    return () => window.clearInterval(id);
  }, []);
  const now = performance.now();
  const items = feed.current.filter(f => now - f.t < 3500);
  return (
    <div className="absolute bottom-4 left-2 flex flex-col gap-1 pointer-events-none text-white">
      {items.map(f => (
        <div key={f.t} className="rounded-full px-3 py-1 font-nunito text-base font-bold" style={GLASS}>💥 {f.text}</div>
      ))}
    </div>
  );
}

/** A tiny looping demo on the start card: a trail leaves home, curves round and fills in. */
function HowToPlay({ color }: { color: string }) {
  const loop = 'M60 70 C 110 70, 150 40, 150 20 C 150 0, 100 -5, 70 20 C 62 30, 60 50, 60 60';
  return (
    <svg viewBox="20 -8 160 92" className="w-full h-28 rounded-2xl bg-[#fffdf6]" aria-hidden>
      <circle cx="55" cy="62" r="18" fill={color} />
      <motion.path d={`${loop} Z`} fill={color} initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.9, 0.9, 0] }}
        transition={{ duration: 3.2, times: [0, 0.6, 0.68, 0.92, 1], repeat: Infinity }} />
      <motion.path d={loop} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: [0, 1, 1, 0] }}
        transition={{ duration: 3.2, times: [0, 0.6, 0.92, 1], repeat: Infinity, ease: 'easeInOut' }} />
    </svg>
  );
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
