// 🧋 Cloud Café: pour, add, serve. The cloud cat's bubble-tea café, one day at a time.
// Rules: cloudCafeLogic.ts · pictures: cafe/ · this file: the buttons, sounds and counters.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { useCanvasSize, useGameLoop } from '../../games/engine/useGameLoop';
import { useWide } from '../../games/engine/useWide';
import { createRng } from '../../games/engine/rng';
import { playClick, playNote, playPerfect, playPop, playSplash, playTick, playUnlock } from '../../utils/sounds';
import { picture } from './art/kit';
import {
  DAY_SECONDS, FLAVOURS, PEARLS, SEATS, TICK_HZ, TOPPINGS, addPearls, addTopping, createCafe, dayDone, dayOf, newCup, newsFor, secondsLeft, serve, startPour, step, stopPour,
} from './cloudCafeLogic';
import type { Cafe } from './cloudCafeLogic';
import { PEARL_NAME, TEA, TOP_NAME, cloudCat, drink, pearlHeap, teaFruit, topping, wish } from './cafe/cafeArt';
import { CafeScene } from './cafe/cafeScene';

const params = new URLSearchParams(window.location.search);
const DEBUG = params.has('debug');
const SEED = params.get('seed');
const GLASS = { background: 'rgba(76,44,120,.86)' };
const readDay = () => { try { return Math.max(1, Number(localStorage.getItem('cafe_day')) || 1); } catch { return 1; } };
const words = (c: Cafe) => c.seats.map(f => (f ? `${f.guest}: ${f.order.flavours.map(n => TEA[FLAVOURS[n]].name).join(' and ')}${f.order.pearls >= 0 ? `, ${PEARL_NAME[PEARLS[f.order.pearls]]}` : ''}${f.order.topping >= 0 ? `, ${TOP_NAME[TOPPINGS[f.order.topping]]}` : ''}` : ''));

export default function CloudCafe() {
  const wide = useWide();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);
  const scene = useRef(new CafeScene());
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState(readDay); // the latest day she may play
  const [day, setDay] = useState(open);
  const [hud, setHud] = useState({ score: 0, left: DAY_SECONDS, served: 0, streak: 0, pearls: -1, topping: -1, layers: 0, orders: ['', '', ''] });
  const [over, setOver] = useState({ score: 0, served: 0, perfect: 0, streak: 0, done: false, news: '' });
  const statusRef = useRef(status);
  statusRef.current = status;
  const game = useRef<Cafe | null>(null);
  const hold = useRef(false);
  const lastTick = useRef(0);

  const sync = useCallback(() => { const c = game.current; if (c) setHud({ score: c.score, left: secondsLeft(c), served: c.served, streak: c.streak, pearls: c.cup.pearls, topping: c.cup.topping, layers: c.cup.layers.length, orders: words(c) }); }, []);

  const start = useCallback(() => {
    game.current = createCafe(createRng(SEED ? Number(SEED) : Math.floor(Math.random() * 1e9)), day);
    scene.current.reset();
    lastTick.current = 0;
    sync();
    setRound(r => r + 1);
    setStatus('playing');
  }, [day, sync]);

  const sound = useCallback((c: Cafe) => {
    for (const e of c.events) {
      if (e.type === 'served') { [523, 659, 784].forEach((f, i) => setTimeout(() => playNote(f * (1 + Math.min(5, e.streak - 1) * 0.06), 0.12, 'triangle', 0.13), i * 60)); if (e.perfect) setTimeout(playPerfect, 200); }
      else if (e.type === 'arrive') { playNote(880, 0.09, 'sine', 0.07); setTimeout(() => playNote(1175, 0.12, 'sine', 0.07), 90); }
      else if (e.type === 'leave') playNote(247, 0.22, 'triangle', 0.1);
      else if (e.type === 'wrong') playNote(220, 0.1, 'triangle', 0.1);
      else if (e.type === 'spill') playSplash();
      else if (e.type === 'pour' && e.exact) playNote(1319, 0.14, 'sine', 0.1);
    }
  }, []);
  /** After something she did between two ticks: show and play it now. */
  const now = useCallback((act: (c: Cafe) => void) => {
    const c = game.current;
    if (!c || statusRef.current !== 'playing' || c.over) return;
    c.events = [];
    act(c);
    scene.current.hear(c, c.events);
    sound(c);
    c.events = [];
    sync();
  }, [sound, sync]);

  const tick = useCallback(() => {
    const c = game.current;
    if (!c || statusRef.current !== 'playing') return;
    step(c);
    scene.current.hear(c, c.events);
    sound(c);
    if (c.pouring >= 0 && c.tick % 3 === 0) playNote(300 + (c.cup.layers[c.cup.layers.length - 1]?.to ?? 0) * 620, 0.06, 'sine', 0.05);
    const left = secondsLeft(c);
    if (left <= 5 && left > 0 && left !== lastTick.current) { lastTick.current = left; playTick(); }
    if (c.events.length || c.tick % 10 === 0) sync();
    if (c.over) {
      const done = dayDone(c), next = c.day + 1, fresh = done && next > readDay();
      if (fresh) { try { localStorage.setItem('cafe_day', String(next)); } catch { /* the next day just isn't remembered */ } setOpen(next); playUnlock(); }
      setOver({ score: c.score, served: c.served, perfect: c.perfect, streak: c.bestStreak, done, news: done ? newsFor(next) : '' });
      if (done) setDay(next);
      setStatus('over');
    }
  }, [sound, sync]);

  const draw = useCallback(() => {
    const el = canvasRef.current;
    if (el && size.current.w) scene.current.draw(el.getContext('2d')!, size.current, game.current, statusRef.current === 'playing');
  }, [size]);
  const pause = useCallback(() => { if (statusRef.current !== 'playing') return; if (game.current) stopPour(game.current); setStatus('paused'); }, []);
  useGameLoop({ tickHz: TICK_HZ, update: () => { if (!hold.current) tick(); }, draw, running: status === 'playing', onHidden: pause });

  useEffect(() => {
    if (!DEBUG) return;
    const api = {
      get cafe() { return game.current; },
      get status() { return statusRef.current; },
      hold: (on = true) => { hold.current = on; },
      step: (n = 1) => { for (let i = 0; i < n && statusRef.current === 'playing'; i++) tick(); },
      /** Fills the cup exactly the way this friend wants it. */
      make: (seat: number) => now(c => { const f = c.seats[seat]; if (f) c.cup = wish(f.order); }),
    };
    (window as unknown as { __cafe: typeof api }).__cafe = api;
    return () => { delete (window as unknown as { __cafe?: unknown }).__cafe; };
  }, [tick, now]);

  const pics = useMemo(() => ({
    tea: FLAVOURS.map((_, n) => picture(c => teaFruit(c, n), 68)), pearls: PEARLS.map((_, n) => picture(c => pearlHeap(c, n), 66)), top: TOPPINGS.map((_, n) => picture(c => topping(c, n), 66)),
    cat: picture(c => cloudCat(c, { blink: false, mood: 'happy', look: [0, 0.2], paw: 0 }), 64), cup: picture(c => { c.translate(0, 0.2); drink(c, { layers: [{ flavour: 0, to: 0.42 }, { flavour: 1, to: 0.82 }], pearls: 0, topping: 0 }); }, 60),
  }), []);
  const menu = game.current?.menu ?? dayOf(day);
  const small = 'relative flex min-h-[64px] min-w-0 flex-1 flex-col items-center justify-center rounded-2xl px-1 font-nunito text-[13px] font-bold leading-tight text-violet-950';
  const face = (on: boolean) => ({ background: on ? '#fff3a3' : '#fff', boxShadow: `0 5px 0 ${on ? '#e0b400' : '#cbb8ec'}`, transform: on ? 'translateY(2px)' : undefined });

  const taps = (
    <div className="flex flex-1 gap-2" role="group" aria-label="Taps">
      {FLAVOURS.slice(0, menu.flavours).map((id, n) => (
        <button key={id} aria-label={`Pour ${TEA[id].name}`} className="flex min-h-[84px] min-w-0 flex-1 touch-none select-none flex-col items-center justify-center rounded-2xl font-fredoka text-base leading-none text-white active:translate-y-1"
          style={{ background: `linear-gradient(${TEA[id].color}, ${TEA[id].color}cc)`, boxShadow: '0 6px 0 rgba(76,44,120,.45)', textShadow: '0 2px 3px rgba(60,20,90,.55)', WebkitTouchCallout: 'none' }}
          onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); now(c => { startPour(c, n); }); }}
          onPointerUp={() => now(stopPour)} onPointerCancel={() => now(stopPour)} onLostPointerCapture={() => now(stopPour)} onContextMenu={e => e.preventDefault()}
          onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); now(c => { startPour(c, n); }); } }} onKeyUp={() => now(stopPour)}>
          <img src={pics.tea[n]} alt="" className="h-12 w-12" draggable={false} />
          <span className="max-w-full truncate text-[12.5px] sm:px-0.5 sm:text-[15px]">{TEA[id].name}</span>
        </button>
      ))}
    </div>
  );
  const extras = (
    <div className="flex flex-1 gap-2" role="group" aria-label="Extras">
      {PEARLS.slice(0, menu.pearls).map((id, n) => <button key={id} aria-pressed={hud.pearls === n} className={small} style={face(hud.pearls === n)} onClick={() => { playPop(); now(c => addPearls(c, n)); }}><img src={pics.pearls[n]} alt="" className="h-9 w-9" draggable={false} />{PEARL_NAME[id]}</button>)}
      {TOPPINGS.slice(0, menu.toppings).map((id, n) => <button key={id} aria-pressed={hud.topping === n} className={small} style={face(hud.topping === n)} onClick={() => { playPop(); now(c => addTopping(c, n)); }}><img src={pics.top[n]} alt="" className="h-9 w-9" draggable={false} />{TOP_NAME[id]}</button>)}
      <button className={`${small} max-w-[92px]`} style={{ background: '#e6dcf7', boxShadow: '0 5px 0 #b9a5de' }} onClick={() => { playClick(); now(newCup); }}><span className="text-2xl leading-none" aria-hidden>🗑️</span>New cup</button>
    </div>
  );

  return (
    <GameShell
      gameId="cloud_cafe"
      title="Cloud Café"
      icon="🧋"
      xpScale={18}
      status={status}
      score={over.score}
      round={round}
      overTitle={over.done ? 'What a lovely day!' : 'The café is closing!'}
      overStats={[
        { label: 'Happy friends', value: String(over.served) },
        { label: 'Perfect pours', value: String(over.perfect) },
        { label: 'Best streak', value: String(over.streak) },
      ]}
      againLabel={over.done ? `▶ Day ${day}` : undefined}
      overExtra={over.news ? <p className="rounded-2xl bg-white/10 px-4 py-2 font-nunito text-lg">New on day {day}: <b>{over.news}</b>!</p> : undefined}
      onStart={start}
      onPause={pause}
      onResume={() => setStatus('playing')}
      readyContent={
        <div className="space-y-3 text-left font-nunito text-lg leading-snug text-violet-100">
          <div className="flex items-center gap-2 rounded-2xl bg-white/10 p-2">
            <img src={pics.cat} alt="" className="h-24 w-24 shrink-0" />
            <p>The cloud cat needs help! <b>Hold a tap</b> until the tea reaches the line, add what the picture shows, then <b>tap the friend</b>.</p>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/10 p-2 font-fredoka">
            <button aria-label="Day before" disabled={day <= 1} onClick={() => { playClick(); setDay(d => d - 1); }} className="h-14 w-14 rounded-full bg-white/20 text-2xl disabled:opacity-30">◀</button>
            <div className="text-center"><div className="text-3xl text-yellow-300">Day {day}</div><div className="font-nunito text-base">{day > 1 && newsFor(day) ? `New: ${newsFor(day)}` : `Make ${dayOf(day).goal} friends happy`}</div></div>
            <button aria-label="Next day" disabled={day >= open} onClick={() => { playClick(); setDay(d => d + 1); }} className="h-14 w-14 rounded-full bg-white/20 text-2xl disabled:opacity-30">▶</button>
          </div>
        </div>
      }
    >
      <div className="absolute inset-0 flex flex-col game-surface" style={{ background: '#dccbf7' }}>
        <div className="relative min-h-0 flex-1">
          <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
          {status !== 'ready' && (
            <>
              {Array.from({ length: SEATS }, (_, i) => (
                <button key={i} aria-label={hud.orders[i] ? `Serve ${hud.orders[i]}` : `Seat ${i + 1}, empty`} disabled={!hud.orders[i]} onClick={() => now(c => { serve(c, i); })}
                  className="absolute top-0 h-[66%]" style={{ left: `${(i * 100) / SEATS}%`, width: `${100 / SEATS}%`, WebkitTapHighlightColor: 'transparent' }} />
              ))}
              <div className="pointer-events-none absolute inset-x-2 flex items-center gap-2 font-fredoka text-lg text-white" style={{ top: '68.5%' }}>
                <span className="rounded-full px-3 py-1 tabular-nums" style={hud.left <= 10 ? { background: '#e8364f' } : GLASS}>⏱️ {hud.left}</span>
                <span className="rounded-full px-3 py-1" style={GLASS}>Day {game.current?.day ?? day}</span>
                <span className="flex-1" />
                {hud.streak > 1 && <span className="rounded-full bg-orange-500 px-3 py-1">🔥 {hud.streak}</span>}
                <span className="rounded-full px-3 py-1 tabular-nums" style={GLASS} aria-label={`${hud.served} of ${menu.goal} happy friends`}>😊 {hud.served}/{menu.goal}</span>
                <span className="rounded-full px-3 py-1 tabular-nums text-yellow-300" style={GLASS} data-testid="cafe-score">⭐ {hud.score}</span>
              </div>
            </>
          )}
        </div>
        <div className={`flex gap-3 px-2 pb-3 pt-2 ${wide ? 'flex-row' : 'flex-col'}`} style={{ background: 'linear-gradient(#8a63c9,#6b45a8)', paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}>
          {taps}{extras}
        </div>
      </div>
    </GameShell>
  );
}
