// The Ludo table: board, panels and dice, for one iPad and for online play alike. It shows the games it
// is fed one after another and says what the player at this device wants to do. It decides nothing.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as Press } from 'react';
import { useCanvasSize, useGameLoop } from '../../../games/engine/useGameLoop';
import { playClick, playCoin, playNote, playPop, playSwish, playTick, playUnlock, playWin } from '../../../utils/sounds';
import type { Action, Game, LudoEvent, Move } from '../ludoLogic';
import { homeCount, moves, noChoice } from '../ludoLogic';
import { LANDS } from './ludoArt';
import { flatOnly, load3D } from './load3d';
import { LudoScene } from './ludoScene';
import { faceOf } from './ludoSetup';
import type { LudoShow, Sound } from './ludoShow';

export interface Feed { n: number; events: LudoEvent[]; game: Game }
/** What a player can ask for. The number on the dice is never hers to say. */
export type Wanted = { do: 'roll' } | Exclude<Action, { do: 'roll' }>;
interface Props {
  feed: Feed;
  /** Does this player sit at this device? */
  mine: (p: number) => boolean;
  /** The two at the top sit opposite: their panels are turned round. */
  turned?: boolean;
  paused?: boolean;
  /** A game that only runs in the background: no sounds, no plates. */
  quiet?: boolean;
  onAct: (a: Wanted, p: number) => void;
  /** Everything up to this feed has been shown. */
  onShown?: (n: number) => void;
  /** A line under the name of whoever's turn it is, instead of the usual one. */
  note?: (p: number) => string | undefined;
}

const HOPS = [523, 587, 659, 698, 784, 880];
function sound(s: Sound, n = 1) {
  if (s === 'hop') playNote(HOPS[(n - 1) % 6], 0.08, 'triangle', 0.13);
  else if (s === 'shake') { playSwish(); playTick(); } else if (s === 'knock') { playNote(150 + n * 90, 0.05, 'square', 0.03 + n * 0.06); playNote(1150 + n * 500, 0.022, 'triangle', 0.02 + n * 0.05); }
  else if (s === 'out') { playPop(); playNote(660, 0.12, 'triangle', 0.12); } else if (s === 'bump') { playNote(420, 0.1, 'square', 0.07); window.setTimeout(() => playNote(250, 0.16, 'square', 0.07), 90); window.setTimeout(() => playNote(160, 0.24, 'triangle', 0.13), 210); }
  else if (s === 'pop') playPop(); else if (s === 'goodie') playCoin(); else if (s === 'ride') playSwish(); else if (s === 'home') playUnlock(); else if (s === 'stuck') playNote(196, 0.16, 'triangle', 0.1); else if (s === 'win') playWin(); else if (s === 'spawn') playNote(988, 0.05, 'sine', 0.05);
}
/** What a move does, in words (for screen readers and the keyboard). */
const says = (m: Move) => `Piece ${m.piece + 1}: ${m.from < 0 ? 'come out' : m.to === 56 ? 'go home' : `move ${m.to - m.from}`}${m.bumps.length ? ', bump!' : m.goodie ? ', to a surprise' : m.safe ? ', to a safe square' : ''}`;

export default function LudoTable({ feed, mine, turned = false, paused = false, quiet = false, onAct, onShown, note }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null), deepRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);
  const hush = useRef(quiet); hush.current = quiet;
  // The 3D table, or the drawn one where 3D isn't possible (or stops working).
  const [scene, setScene] = useState<LudoShow | null>(null), [flat, setFlat] = useState(flatOnly);
  useEffect(() => {
    let gone = false, made: LudoShow | null = null;
    const ready = (s: LudoShow) => { made = s; s.sound = (a, b) => { if (!hush.current) sound(a, b); }; if (/[?&]debug/.test(window.location.search)) (window as unknown as { __ludoScene: LudoShow }).__ludoScene = s; setScene(s); };
    if (flat) ready(new LudoScene());
    else {
      const late = window.setTimeout(() => { if (!made) setFlat(true); }, 20000);
      load3D().then(make => { if (gone) return; window.clearTimeout(late); ready(make(deepRef.current!, () => setFlat(true))); }).catch(() => { if (!gone) setFlat(true); });
      return () => { gone = true; window.clearTimeout(late); made?.dispose(); setScene(null); };
    }
    return () => { made?.dispose(); setScene(null); };
  }, [flat]);
  const [shown, setShown] = useState<{ n: number; game: Game } | null>(null);
  const [wishing, setWishing] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const lastFed = useRef(-1), sent = useRef(-1), seen = useRef(-1);
  const tells = useRef({ onAct, onShown }); tells.current = { onAct, onShown };

  useEffect(() => {
    const el = canvasRef.current?.parentElement;
    if (!el) return;
    const look = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    look();
    const o = new ResizeObserver(look); o.observe(el);
    return () => o.disconnect();
  }, []);
  const lay = useMemo(() => (scene && box.w && box.h ? scene.fit(box.w, box.h, turned) : null), [scene, box, turned]);

  const on = useRef<LudoShow | null>(null);
  useEffect(() => {
    if (!scene) return;
    const s = scene, { n, events, game } = feed;
    if (on.current !== s) { on.current = s; lastFed.current = -1; }
    if (n === lastFed.current) return;
    // Far behind (this tab was asleep): straight to how things are now.
    const next = n === lastFed.current + 1 && lastFed.current >= 0 && events.length > 0 && n - seen.current < 6;
    lastFed.current = n;
    const show = () => { seen.current = n; setShown({ n, game }); setWishing(false); tells.current.onShown?.(n); };
    if (next) s.play(events, game, show); else { s.set(game); show(); }
  }, [feed, scene]);

  // Whose turn it is, and what this device may do now. Nothing is offered while things still move.
  const game = shown && shown.game.players.length === feed.game.players.length ? shown.game : feed.game, p = game.turn, ready = !!scene && !!shown && shown.n === feed.n && !paused && game.phase !== 'over' && mine(p);
  const list = useMemo(() => (ready ? moves(game) : []), [ready, game]);
  const act = useCallback((a: Wanted) => { if (!shown || sent.current === shown.n) return; sent.current = shown.n; if (scene) { scene.options = []; scene.waiting = false; } setWishing(false); tells.current.onAct(a, shown.game.turn); }, [shown, scene]);
  useEffect(() => { if (shown && sent.current > shown.n) sent.current = -1; }, [shown]);
  const canRoll = ready && game.phase === 'roll', canWish = canRoll && game.players[p].wishes > 0;
  useEffect(() => {
    const s = scene; if (!s) return;
    s.waiting = canRoll && !wishing;
    if (!list.length) { s.options = []; return; }
    if (noChoice(list)) { const t = window.setTimeout(() => act({ do: 'move', piece: list[0].piece }), 240); return () => window.clearTimeout(t); }
    s.options = list;
  }, [list, canRoll, wishing, act, scene]);

  // The computer's turns go by faster; a device that has fallen behind catches up.
  const quick = !game.players[p].human;
  const draw = useCallback(() => {
    const el = canvasRef.current;
    if (el && scene && lay && size.current.w) scene.draw(el.getContext('2d')!, lay, size.current.dpr, performance.now(), paused ? 0 : (feed.n - (shown?.n ?? feed.n) > 2 ? 3 : quick ? 1.5 : 1));
  }, [lay, size, paused, quick, feed.n, shown, scene]);
  useGameLoop({ tickHz: 20, update: () => {}, draw, running: !paused });

  // ── throwing: press to shake, let go to throw; a flick sends it tumbling ──
  const grip = useRef<{ id: number; x: number; y: number; t: number; vx: number; vy: number } | null>(null);
  const press = (e: Press) => { if (!canRoll) return; e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); grip.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0 }; scene?.hold(true); playTick(); };
  const drag = (e: Press) => { const g = grip.current; if (!g || g.id !== e.pointerId) return; const now = performance.now(), dt = Math.max(8, now - g.t) / 1000; g.vx = g.vx * 0.5 + ((e.clientX - g.x) / dt) * 0.5; g.vy = g.vy * 0.5 + ((e.clientY - g.y) / dt) * 0.5; g.x = e.clientX; g.y = e.clientY; g.t = now; };
  const letGo = (e: Press, on: boolean) => { const g = grip.current; if (!g || g.id !== e.pointerId) return; grip.current = null; scene?.hold(false); if (on && canRoll) { scene?.throwAs(g.vx, g.vy); act({ do: 'roll' }); } };
  const choose = (e: Press) => { if (!list.length || !scene || !lay) return; const r = canvasRef.current!.getBoundingClientRect(), m = scene.moveAt(e.clientX - r.left, e.clientY - r.top, lay.u * 0.95); if (m) { playClick(); act({ do: 'move', piece: m.piece }); } };

  const upside = (n: number) => turned && n < 2;
  const line = (i: number) => {
    if (i !== p || game.phase === 'over') return '';
    const own = note?.(i); if (own) return own;
    if (!mine(i)) return game.players[i].human ? 'Their turn' : 'Thinking…';
    return canRoll ? (game.tries ? `Try ${game.tries + 1} of 3` : 'Throw the dice!') : list.length > 1 ? 'Pick a piece' : '';
  };

  return (
    <div className="absolute inset-0 overflow-hidden game-surface" data-testid="ludo" data-turn={p} data-ready={ready ? game.phase : ''} data-table={!scene ? '' : flat ? 'drawn' : '3d'} style={{ background: 'radial-gradient(120% 90% at 50% 45%, #6d5bd0 0%, #45359b 52%, #241a5e 100%)' }} onPointerDown={choose}>
      {!flat && <canvas ref={deepRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block h-full w-full" />}
      <canvas ref={canvasRef} aria-label="Ludo board" role="img" className="pointer-events-none absolute inset-0 block h-full w-full" />
      {!lay && <p role="status" className="absolute inset-0 flex items-center justify-center font-fredoka text-3xl text-white">Setting the table…</p>}
      {lay && !quiet && game.players.map((q, i) => {
        const a = lay.panels[q.corner], on = i === p && game.phase !== 'over', L = LANDS[q.corner], turnedOver = upside(q.corner), pieces = q.at.length, right = a.right !== turnedOver && !a.below;
        // The plate leaves the dice tray free: beside it on an upright screen, above it on one on its side.
        const room = a.below ? { left: a.x, top: turnedOver ? a.y + lay.tray + 18 : a.y, width: a.w, height: a.h - lay.tray - 18 } : { left: a.right ? a.x + lay.tray + 16 : a.x, top: a.y, width: a.w - lay.tray - 16, height: a.h };
        const tall = room.height >= 100 && (room.height >= 128 || room.width < 96) && (room.width < 200 || room.height > 170), tight = room.width < 130 || room.height < 118 || (!tall && room.width < 200), row = !tall && room.height < 100, slim = room.width < 96;
        return (
          <section key={i} aria-label={q.name} className="absolute flex items-center" style={{ ...room, justifyContent: a.below ? 'center' : right ? 'flex-start' : 'flex-end', transform: turnedOver ? 'rotate(180deg)' : undefined }}>
            <div className={`flex max-h-full w-full max-w-[250px] items-center justify-center ${row ? 'gap-2' : 'flex-col'} overflow-hidden rounded-3xl px-2 text-center transition-[box-shadow,background] duration-200 ${tight ? 'py-1' : 'py-2'}`} style={{ background: on ? `linear-gradient(165deg, ${L.color}, ${L.deep})` : 'rgba(24,10,20,.62)', boxShadow: on ? `0 0 0 3px #fff, 0 8px 22px rgba(0,0,0,.45)` : `inset 0 0 0 2px ${L.color}` }}>
              <div className={`flex max-w-full items-center justify-center ${tall ? 'flex-col' : tight ? 'gap-1' : 'gap-2'}`}>
                {!(slim && i === p && canWish) && <img src={faceOf(q.who, q.corner)} alt="" className={`shrink-0 ${tall ? (slim ? 'h-11 w-11' : tight ? 'h-14 w-14' : room.height < 205 ? 'h-16 w-16' : 'h-20 w-20') : tight ? 'h-11 w-11' : 'h-[72px] w-[72px]'}`} draggable={false} />}
                <div className={tall ? 'max-w-full' : 'min-w-0'}><Name name={q.name} human={q.human} small={tight} />
                  <div className="mt-0.5 flex flex-wrap items-center justify-center gap-x-1" role="img" aria-label={`${homeCount(q)} of ${pieces} home`}>
                    {slim ? <span className="whitespace-nowrap font-fredoka text-sm text-white">🏠{homeCount(q)}/{pieces}</span> : Array.from({ length: pieces }, (_, n) => <span key={n} className={`shrink-0 rounded-full border-2 border-white ${tight ? 'h-3 w-3' : 'h-4 w-4'}`} style={{ background: n < homeCount(q) ? '#ffd43b' : 'transparent' }} />)}
                    {game.surprises && <span className={`ml-1 whitespace-nowrap font-fredoka text-yellow-200 ${tight ? 'text-sm' : 'text-lg'}`} aria-label={`${q.wishes} wishes`}>⭐{q.wishes}</span>}
                  </div>
                </div>
              </div>
              {i === p && canWish ? (
                <button onClick={() => { playClick(); setWishing(true); }} className={`${row ? 'shrink-0' : 'mt-1'} min-h-[44px] rounded-full bg-yellow-300 font-fredoka leading-tight text-violet-950 shadow-[0_3px_0_rgba(0,0,0,.3)] ${tight ? 'px-3 text-base' : 'px-5 text-lg'}`} aria-label="Use a wish">{slim ? '⭐ Wish' : 'Use a wish'}</button>
              ) : <p className={`font-nunito font-extrabold text-white ${row ? 'max-w-[84px] text-sm leading-tight empty:hidden' : tight ? 'min-h-[18px] text-sm leading-tight' : 'min-h-[28px] text-lg'}`}>{line(i)}</p>}
            </div>
          </section>
        );
      })}
      {lay && !quiet && game.players.map((q, i) => (
        <button key={i} aria-label={i === p && canRoll ? `Throw the dice, ${q.name}` : `${q.name}’s dice tray`} disabled={!(i === p && canRoll)} data-testid={i === p && canRoll ? 'dice' : undefined}
          onPointerDown={press} onPointerMove={drag} onPointerUp={e => letGo(e, true)} onPointerCancel={e => letGo(e, false)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (canRoll && i === p) act({ do: 'roll' }); } }}
          className="absolute touch-none rounded-full" style={{ left: lay.trays[q.corner][0] - lay.tray / 2, top: lay.trays[q.corner][1] - lay.tray / 2, width: lay.tray, height: lay.tray }} />
      ))}
      {/* The same choices for the keyboard and for screen readers. */}
      <div className="sr-only" role="group" aria-label="Moves">{list.length > 1 && list.map(m => <button key={m.piece} data-piece={m.piece} onClick={() => act({ do: 'move', piece: m.piece })}>{says(m)}</button>)}</div>
      {wishing && canWish && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/45 p-4" onPointerDown={e => { e.stopPropagation(); if (e.target === e.currentTarget) setWishing(false); }}>
          <div role="dialog" aria-label="Your wish" className="w-full max-w-sm rounded-3xl bg-white p-4 text-center text-violet-950 shadow-2xl" style={{ transform: upside(game.players[p].corner) ? 'rotate(180deg)' : undefined }}>
            <h2 className="font-fredoka text-2xl">Which number do you want?</h2>
            <div className="mt-2 grid grid-cols-3 gap-2">{[1, 2, 3, 4, 5, 6].map((n, v) => <button key={v} aria-label={`Wish for ${v + 1}`} onClick={() => { playCoin(); act({ do: 'wish', value: v + 1 }); }} className="flex min-h-[84px] items-center justify-center rounded-2xl bg-violet-100 active:scale-95"><img src={`/models/ludo/faces/die-${n}.webp`} alt="" className="h-[76px] w-[76px]" draggable={false} /></button>)}</div>
            <button onClick={() => { playClick(); setWishing(false); }} className="mt-3 min-h-[48px] rounded-full bg-violet-100 px-6 font-fredoka text-lg">Keep it for later</button>
          </div>
        </div>
      )}
    </div>
  );
}

const Name = ({ name, human, small }: { name: string; human: boolean; small?: boolean }) => <span className={`block max-w-full truncate font-fredoka text-white ${small ? 'text-base leading-tight' : 'text-2xl'}`}>{human ? name : `${name} 🤖`}</span>;
