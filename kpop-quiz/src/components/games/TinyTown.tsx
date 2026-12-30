// 🏘️ Tiny Town: build a little town on a floating island. No clock, no losing. The friends have wishes,
// and every wish that comes true brings something new to build.
// Rules: tinyTownLogic.ts · pictures: town/ · this file: building, wishes, buttons.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as Press } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { useCanvasSize, useGameLoop } from '../../games/engine/useGameLoop';
import { useGameStore } from '../../store';
import { playClick, playCoin, playNote, playPop, playSplash, playWin } from '../../utils/sounds';
import { useSafeTimeout } from '../../utils/useSafeTimeout';
import { picture } from './art/kit';
import { guest } from './cafe/cafeArt';
import { GUESTS } from './cloudCafeLogic';
import type { Guest } from './cloudCafeLogic';
import { WISHES, build, kindsFor, newTown, pack, progress, unpack, wishAt } from './tinyTownLogic';
import type { Kind } from './tinyTownLogic';
import { NAMES, ROOF, pieceIcon } from './town/townArt';
import { TownScene } from './town/townScene';

const DEBUG = new URLSearchParams(window.location.search).has('debug');
const KEY = 'tinytown';
const GLASS = { background: 'rgba(58,38,100,.86)' };
interface Save { t: string; w: number; night?: boolean }
const read = (): Save => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return { t: String(v?.t ?? ''), w: Math.max(0, Math.min(WISHES.length, Number(v?.w) || 0)), night: !!v?.night }; } catch { return { t: '', w: 0 }; } };

export default function TinyTown() {
  const later = useSafeTimeout();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);
  const scene = useRef(new TownScene());
  const saved = useRef(read());
  const town = useRef(unpack(saved.current.t));
  const undo = useRef<string[]>([]);
  const [status, setStatus] = useState<ShellStatus>('playing');
  const [granted, setGranted] = useState(saved.current.w);
  const [have, setHave] = useState(() => { const w = wishAt(saved.current.w); return w ? progress(town.current, w) : 0; });
  const [tool, setTool] = useState<Kind>('road');
  const [color, setColor] = useState(0);
  const [night, setNight] = useState(!!saved.current.night);
  const [steps, setSteps] = useState(0); // how much can be undone
  const [thanks, setThanks] = useState<{ who: Guest; text: string } | null>(null);
  const [asking, setAsking] = useState(false);
  const busy = useRef(false);
  const stroke = useRef<{ id: number; seen: Set<number> } | null>(null);
  const ghost = useRef<{ i: number; ok: boolean } | null>(null);
  // A phone on its side has little height: everything goes into one row.
  const [short, setShort] = useState(() => window.innerHeight < 500);
  useEffect(() => { const f = () => setShort(window.innerHeight < 500); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const panel = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null);

  const keep = useCallback((patch: Partial<Save> = {}) => { saved.current = { ...saved.current, t: pack(town.current), ...patch }; try { localStorage.setItem(KEY, JSON.stringify(saved.current)); } catch { /* private mode: the town just isn't kept */ } }, []);

  /** Has the wish come true? Then thank her, pay once, and open the next piece. */
  const look = useCallback(() => {
    const n = saved.current.w, wish = wishAt(n);
    if (!wish) return;
    const now = progress(town.current, wish);
    setHave(now);
    if (now < wish.need || busy.current) return;
    busy.current = true;
    keep({ w: n + 1 });
    later(() => {
      const r = useGameStore.getState().finishRound('tiny_town', n + 1, 1);
      playWin();
      scene.current.party('Thank you!');
      setThanks({ who: wish.who, text: `${wish.gives ? `You can now build: ${NAMES[wish.gives]}!` : 'How lovely!'} +${r.xp} XP · +${r.coins} 🪙` });
      later(() => { setThanks(null); setGranted(n + 1); busy.current = false; const next = wishAt(n + 1); if (next) { setHave(progress(town.current, next)); look(); } }, 3600);
    }, 500);
  }, [keep, later]);

  const put = useCallback((i: number, kind: Kind, tint: number) => {
    if (i < 0 || !build(town.current, i, kind, tint)) return false;
    scene.current.built(i, kind);
    if (kind === 'water') playSplash(); else if (kind === 'grass') playPop(); else if (kind === 'road') playNote(262, 0.05, 'triangle', 0.12); else playNote(330 + Math.max(0, town.current[i].floors - 1) * 90 + (i % 5) * 22, 0.12, 'triangle', 0.13);
    return true;
  }, []);

  const at = (e: Press) => { const r = canvasRef.current!.getBoundingClientRect(); return scene.current.squareAt(e.clientX - r.left, e.clientY - r.top); };
  const down = (e: Press) => {
    if (status !== 'playing' || stroke.current) return;
    const i = at(e);
    if (i < 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const before = pack(town.current);
    if (put(i, tool, color)) { undo.current = [...undo.current.slice(-29), before]; setSteps(undo.current.length); }
    stroke.current = { id: e.pointerId, seen: new Set([i]) };
    ghost.current = { i, ok: true };
  };
  const move = (e: Press) => {
    const s = stroke.current;
    if (!s) { if (e.pointerType === 'mouse') { const i = at(e); ghost.current = i >= 0 ? { i, ok: true } : null; } return; }
    if (s.id !== e.pointerId) return;
    const i = at(e);
    ghost.current = i >= 0 ? { i, ok: true } : null;
    if (i < 0 || s.seen.has(i)) return;
    s.seen.add(i);
    // Dragging lays things out; it doesn't pile floors on houses that are there.
    if (!(tool === 'house' && town.current[i].kind === 'house')) put(i, tool, color);
  };
  const up = (e: Press) => { if (stroke.current?.id !== e.pointerId) return; stroke.current = null; if (e.pointerType !== 'mouse') ghost.current = null; keep(); look(); };
  const back = () => { const last = undo.current.pop(); if (!last) return; playClick(); town.current = unpack(last); setSteps(undo.current.length); keep(); look(); };

  const draw = useCallback(() => {
    const el = canvasRef.current;
    if (el && size.current.w) scene.current.draw(el.getContext('2d')!, { ...size.current, top: short ? 0 : (top.current?.offsetHeight ?? 90) + 4, bottom: (panel.current?.offsetHeight ?? 130) + 4 }, town.current, { night, ghost: ghost.current });
  }, [size, night, short]);
  useGameLoop({ tickHz: 30, update: () => {}, draw, running: status === 'playing' });

  useEffect(() => {
    if (!DEBUG) return;
    const api = { town: () => town.current, spot: (i: number) => scene.current.spot(i), wish: () => wishAt(saved.current.w)?.id, granted: () => saved.current.w, put: (i: number, kind: Kind, tint = 0) => { put(i, kind, tint); keep(); look(); }, grant: (n: number) => { keep({ w: n }); setGranted(n); look(); } };
    (window as unknown as { __town: typeof api }).__town = api;
    return () => { delete (window as unknown as { __town?: unknown }).__town; };
  }, [put, keep, look]);

  const kinds = kindsFor(granted), wish = wishAt(granted), soon = WISHES.slice(granted).find(w => w.gives)?.gives;
  const pics = useMemo(() => Object.fromEntries([...kindsFor(WISHES.length), 'grass' as const].map(k => [k, picture(c => pieceIcon(c, k, color), 64)])) as Record<Kind, string>, [color]);
  const heads = useMemo(() => Object.fromEntries(GUESTS.map(g => [g, picture(c => { c.translate(0, -0.12); guest(c, g, 'happy', false, [0, 0]); }, 56)])) as Record<Guest, string>, []);
  const chip = 'flex h-11 w-11 shrink-0 sm:h-[52px] sm:w-[52px] items-center justify-center rounded-2xl text-2xl text-white disabled:opacity-35';
  const pick = (k: Kind) => { playClick(); setTool(k); };

  return (
    <GameShell gameId="tiny_town" title="Tiny Town" icon="🏘️" xpScale={1} status={status} score={0} round={0} formatScore={n => `${n} of ${WISHES.length}`}
      onStart={() => setStatus('playing')} onPause={() => { stroke.current = null; setStatus('paused'); }} onResume={() => setStatus('playing')} readyContent={null}>
      <div className="absolute inset-0 game-surface overflow-hidden">
        <canvas ref={canvasRef} data-testid="town" className="absolute inset-0 block h-full w-full touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { if (!stroke.current) ghost.current = null; }} />

        <div ref={top} className={`pointer-events-none absolute left-0 top-0 flex items-start p-2 ${short ? 'w-[36%]' : 'right-0 justify-center'}`}>
          <div className="flex w-full max-w-xl items-center gap-3 rounded-3xl py-1 pl-2 pr-4 font-nunito text-white" style={GLASS} role="status">
            <img src={heads[wish?.who ?? 'cat']} alt="" className={`${short ? 'h-11 w-11' : 'h-16 w-16'} shrink-0`} draggable={false} />
            {wish ? (
              <div className="min-w-0 flex-1">
                <p className={`font-bold leading-tight ${short ? 'text-sm' : 'text-lg'}`} data-testid="wish">{wish.text}</p>
                <div className="mt-1 flex items-center gap-2"><span className="h-3 flex-1 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-yellow-300 transition-[width] duration-300" style={{ width: `${(have / wish.need) * 100}%` }} /></span><span className="font-fredoka tabular-nums">{have}/{wish.need}</span></div>
              </div>
            ) : <p className="flex-1 text-lg font-bold leading-tight">Every wish came true! The island is yours, so build what you like.</p>}
          </div>
        </div>
        <AnimatePresence>
          {thanks && (
            <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 top-[26%] flex justify-center px-4">
              <div className="flex items-center gap-3 rounded-3xl bg-white px-5 py-3 shadow-2xl"><img src={heads[thanks.who]} alt="" className="h-20 w-20" /><p className="max-w-[260px] font-fredoka text-xl leading-tight text-violet-950">{thanks.text}</p></div>
            </motion.div>
          )}
          {asking && (
            <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 flex items-center justify-center bg-black/50 p-4">
              <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center text-violet-950" role="dialog" aria-label="A new island">
                <p className="mb-1 font-fredoka text-2xl">Start with an empty island?</p><p className="mb-4 font-nunito text-lg">You keep everything you can build. Undo brings this town back.</p>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => { playClick(); setAsking(false); }} className="min-h-[52px] rounded-2xl bg-violet-600 font-fredoka text-lg text-white">Keep my town</button>
                  <button onClick={() => { playCoin(); undo.current = [...undo.current.slice(-29), pack(town.current)]; setSteps(undo.current.length); town.current = newTown(); keep(); look(); setAsking(false); }} className="min-h-[52px] rounded-2xl bg-violet-100 font-fredoka text-lg">Empty island</button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={panel} className={`absolute inset-x-0 bottom-0 rounded-t-3xl px-2 pt-2 ${short ? 'flex flex-row-reverse items-center gap-2' : ''}`} style={{ ...GLASS, paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}>
          <div className={`flex items-center gap-1 sm:gap-2 ${short ? 'shrink-0' : 'mb-1'}`}>
            {(tool === 'house' || tool === 'shop') ? (
              <div className="flex flex-1 gap-1 sm:gap-1.5" role="group" aria-label="Colour">{ROOF.map((c, i) => <button key={c} aria-label={`Colour ${i + 1}`} aria-pressed={color === i} onClick={() => { playClick(); setColor(i); }} className="h-8 w-8 rounded-full sm:h-11 sm:w-11" style={{ background: c, border: color === i ? '5px solid #fff' : '3px solid rgba(255,255,255,.35)' }} />)}</div>
            ) : !short && <p className="flex-1 truncate pl-1 font-fredoka text-lg text-white">{NAMES[tool]}</p>}
            <button className={chip} style={{ background: 'rgba(255,255,255,.16)' }} onClick={back} disabled={!steps} aria-label="Undo">↩️</button>
            <button className={chip} style={{ background: 'rgba(255,255,255,.16)' }} onClick={() => { playClick(); setNight(n => { keep({ night: !n }); return !n; }); }} aria-label={night ? 'Make it day' : 'Make it night'}>{night ? '☀️' : '🌙'}</button>
            <button className={chip} style={{ background: 'rgba(255,255,255,.16)' }} onClick={() => { playClick(); setAsking(true); }} aria-label="New island">🏝️</button>
          </div>
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Things to build" style={{ touchAction: 'pan-x' }}>
            {(['grass', ...kinds] as Kind[]).map(k => (
              <button key={k} onClick={() => pick(k)} aria-pressed={tool === k} className={`flex shrink-0 flex-col items-center justify-end rounded-2xl pb-1 font-nunito text-[13px] font-bold leading-none ${short ? 'h-[66px] w-[62px]' : 'h-[86px] w-[78px]'}`} aria-label={NAMES[k]} style={{ background: tool === k ? '#fff' : 'rgba(255,255,255,.2)', color: tool === k ? '#3b2566' : '#fff' }}>
                {k === 'grass' ? <span className="mb-2 text-4xl" aria-hidden>🧹</span> : <img src={pics[k]} alt="" className={short ? 'h-[54px] w-[54px]' : 'h-[64px] w-[64px]'} draggable={false} />}{!short && NAMES[k]}
              </button>
            ))}
            {soon && !short && <div className="flex h-[86px] w-[78px] shrink-0 flex-col items-center justify-end rounded-2xl pb-1 font-nunito text-[13px] font-bold leading-none text-white/70" style={{ background: 'rgba(255,255,255,.08)' }}><img src={pics[soon]} alt="" className="h-[64px] w-[64px] opacity-40 grayscale" />🔒 Soon</div>}
          </div>
        </div>
      </div>
    </GameShell>
  );
}
