// The Ludo table: board, panels and dice, for one iPad and for online play alike. It shows the games it
// is fed one after another and says what the player at this device wants to do. It decides nothing.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as Press } from 'react';
import { useCanvasSize, useGameLoop } from '../../../games/engine/useGameLoop';
import { playClick, playCoin, playNote, playPop, playSwish, playTick, playUnlock, playWin } from '../../../utils/sounds';
import { picture } from '../art/kit';
import type { Action, Game, LudoEvent, Move } from '../ludoLogic';
import { homeCount, moves, noChoice } from '../ludoLogic';
import { LANDS, dice, faceUp, pawn } from './ludoArt';
import { LudoScene } from './ludoScene';
import type { Sound } from './ludoScene';
import { tableLayout } from './ludoLayout';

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
  onAct: (a: Wanted, p: number) => void;
  /** Everything up to this feed has been shown. */
  onShown?: (n: number) => void;
  /** A line under the name of whoever's turn it is, instead of the usual one. */
  note?: (p: number) => string | undefined;
}

const HOPS = [523, 587, 659, 698, 784, 880];
function sound(s: Sound, n = 1) {
  if (s === 'hop') playNote(HOPS[(n - 1) % 6], 0.08, 'triangle', 0.13);
  else if (s === 'shake') { playSwish(); playTick(); } else if (s === 'knock') playNote(210 - n * 22, 0.06, 'square', 0.07);
  else if (s === 'out') { playPop(); playNote(660, 0.12, 'triangle', 0.12); } else if (s === 'bump') { playNote(420, 0.1, 'square', 0.07); window.setTimeout(() => playNote(250, 0.16, 'square', 0.07), 90); window.setTimeout(() => playNote(160, 0.24, 'triangle', 0.13), 210); }
  else if (s === 'pop') playPop(); else if (s === 'goodie') playCoin(); else if (s === 'ride') playSwish(); else if (s === 'home') playUnlock(); else if (s === 'stuck') playNote(196, 0.16, 'triangle', 0.1); else if (s === 'win') playWin(); else if (s === 'spawn') playNote(988, 0.05, 'sine', 0.05);
}
/** What a move does, in words (for screen readers and the keyboard). */
const says = (m: Move) => `Piece ${m.piece + 1}: ${m.from < 0 ? 'come out' : m.to === 56 ? 'go home' : `move ${m.to - m.from}`}${m.bumps.length ? ', bump!' : m.goodie ? ', to a surprise' : m.safe ? ', to a safe square' : ''}`;

export default function LudoTable({ feed, mine, turned = false, paused = false, onAct, onShown, note }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);
  const scene = useRef<LudoScene | null>(null);
  if (!scene.current) { scene.current = new LudoScene(); scene.current.sound = sound; }
  const [shown, setShown] = useState<{ n: number; game: Game } | null>(null);
  const [wishing, setWishing] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const lastFed = useRef(-1), sent = useRef(-1);
  const tells = useRef({ onAct, onShown }); tells.current = { onAct, onShown };

  useEffect(() => {
    const el = canvasRef.current?.parentElement;
    if (!el) return;
    const look = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    look();
    const o = new ResizeObserver(look); o.observe(el);
    return () => o.disconnect();
  }, []);
  const lay = useMemo(() => tableLayout(Math.max(1, box.w), Math.max(1, box.h), turned), [box, turned]);

  useEffect(() => {
    const s = scene.current!, { n, events, game } = feed;
    if (n === lastFed.current) return;
    const next = n === lastFed.current + 1 && lastFed.current >= 0 && events.length > 0;
    lastFed.current = n;
    const show = () => { setShown({ n, game }); setWishing(false); tells.current.onShown?.(n); };
    if (next) s.play(events, game, show); else { s.set(game); show(); }
  }, [feed]);

  // Whose turn it is, and what this device may do now. Nothing is offered while things still move.
  const game = shown?.game ?? feed.game, p = game.turn, ready = !!shown && shown.n === feed.n && !paused && game.phase !== 'over' && mine(p);
  const list = useMemo(() => (ready ? moves(game) : []), [ready, game]);
  const act = useCallback((a: Wanted) => { if (!shown || sent.current === shown.n) return; sent.current = shown.n; scene.current!.options = []; scene.current!.waiting = false; setWishing(false); tells.current.onAct(a, shown.game.turn); }, [shown]);
  useEffect(() => { if (shown && sent.current > shown.n) sent.current = -1; }, [shown]);
  const canRoll = ready && game.phase === 'roll', canWish = canRoll && game.players[p].wishes > 0;
  useEffect(() => {
    const s = scene.current!;
    s.waiting = canRoll && !wishing;
    if (!list.length) { s.options = []; return; }
    if (noChoice(list)) { const t = window.setTimeout(() => act({ do: 'move', piece: list[0].piece }), 240); return () => window.clearTimeout(t); }
    s.options = list;
  }, [list, canRoll, wishing, act]);

  // The computer's turns go by faster; a device that has fallen behind catches up.
  const quick = !game.players[p].human;
  const draw = useCallback(() => {
    const el = canvasRef.current;
    if (el && size.current.w) scene.current!.draw(el.getContext('2d')!, lay, size.current.dpr, performance.now(), paused ? 0 : (feed.n - (shown?.n ?? feed.n) > 2 ? 3 : quick ? 1.5 : 1));
  }, [lay, size, paused, quick, feed.n, shown]);
  useGameLoop({ tickHz: 20, update: () => {}, draw, running: !paused });

  // ── throwing: press to shake, let go to throw; a flick sends it tumbling ──
  const grip = useRef<{ id: number; x: number; y: number; t: number; vx: number; vy: number } | null>(null);
  const press = (e: Press) => { if (!canRoll) return; e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); grip.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0 }; scene.current!.hold(true); playTick(); };
  const drag = (e: Press) => { const g = grip.current; if (!g || g.id !== e.pointerId) return; const now = performance.now(), dt = Math.max(8, now - g.t) / 1000; g.vx = g.vx * 0.5 + ((e.clientX - g.x) / dt) * 0.5; g.vy = g.vy * 0.5 + ((e.clientY - g.y) / dt) * 0.5; g.x = e.clientX; g.y = e.clientY; g.t = now; };
  const letGo = (e: Press, on: boolean) => { const g = grip.current; if (!g || g.id !== e.pointerId) return; grip.current = null; scene.current!.hold(false); if (on && canRoll) { scene.current!.throwAs(g.vx, g.vy); act({ do: 'roll' }); } };
  const choose = (e: Press) => { if (!list.length) return; const r = canvasRef.current!.getBoundingClientRect(), m = scene.current!.moveAt(e.clientX - r.left, e.clientY - r.top); if (m) { playClick(); act({ do: 'move', piece: m.piece }); } };

  const heads = useMemo(() => game.players.map(q => picture(c => { c.translate(0, 0.44); c.scale(1.34, 1.34); pawn(c, q.who, q.corner, 'happy', false); }, 58, 128)), [game.players.map(q => q.who + q.corner).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const faces = useMemo(() => [1, 2, 3, 4, 5, 6].map(v => picture(c => dice(c, faceUp(v), '#ff5a4d', true), 40, 128)), []);
  const upside = (n: number) => turned && n < 2;
  const line = (i: number) => {
    if (i !== p || game.phase === 'over') return '';
    const own = note?.(i); if (own) return own;
    if (!mine(i)) return game.players[i].human ? 'Their turn' : 'Thinking…';
    return canRoll ? (game.tries ? `Try ${game.tries + 1} of 3` : 'Throw the dice!') : list.length > 1 ? 'Pick a piece' : '';
  };

  return (
    <div className="absolute inset-0 overflow-hidden game-surface" data-testid="ludo" data-turn={p} data-ready={ready ? game.phase : ''} style={{ background: 'radial-gradient(120% 90% at 50% 45%, #6d5bd0 0%, #45359b 52%, #241a5e 100%)' }} onPointerDown={choose}>
      {box.w > 0 && game.players.map((q, i) => {
        const a = lay.panels[q.corner], on = i === p && game.phase !== 'over', L = LANDS[q.corner], tight = a.w < 230, pieces = q.at.length;
        return (
          <section key={i} aria-label={q.name} className="absolute rounded-3xl transition-shadow duration-200" style={{ left: a.x, top: a.y, width: a.w, height: a.h, transform: upside(q.corner) ? 'rotate(180deg)' : undefined, background: on ? `linear-gradient(160deg, ${L.color}, ${L.deep})` : 'rgba(255,255,255,.1)', boxShadow: on ? `0 0 0 3px #fff, 0 10px 26px ${L.deep}` : `inset 0 0 0 2px ${L.color}66` }}>
            <div className={`absolute flex ${a.below ? 'inset-x-0 top-0 flex-col items-center px-2 pt-1.5 text-center' : `inset-y-0 flex-col justify-center py-1 ${a.right !== upside(q.corner) ? 'right-0 items-end pr-2.5 text-right' : 'left-0 items-start pl-2.5'}`}`} style={a.below ? { bottom: lay.tray + 14 } : { width: a.w - lay.tray - 14 }}>
              <div className={`flex max-w-full items-center gap-1.5 ${a.right !== upside(q.corner) && !a.below ? 'flex-row-reverse' : ''}`}>
                <img src={heads[i]} alt="" className={tight ? 'h-10 w-10 shrink-0' : 'h-16 w-16 shrink-0'} draggable={false} />
                {!tight && <Name name={q.name} human={q.human} />}
              </div>
              {tight && <Name name={q.name} human={q.human} small />}
              <div className="flex items-center gap-1" role="img" aria-label={`${homeCount(q)} of ${pieces} home`}>
                {Array.from({ length: pieces }, (_, n) => <span key={n} className={`rounded-full border-2 border-white ${tight ? 'h-3 w-3' : 'h-4 w-4'}`} style={{ background: n < homeCount(q) ? '#ffd43b' : 'transparent' }} />)}
                {game.surprises && <span className={`ml-1 font-fredoka text-white ${tight ? 'text-sm' : 'text-lg'}`} aria-label={`${q.wishes} wishes`}>⭐{q.wishes}</span>}
              </div>
              {i === p && canWish ? (
                <button onClick={() => { playClick(); setWishing(true); }} className={`pointer-events-auto mt-1 rounded-full bg-yellow-300 font-fredoka text-violet-950 shadow-[0_3px_0_rgba(0,0,0,.3)] ${tight ? 'min-h-[44px] px-3 text-sm leading-tight' : 'min-h-[44px] px-4 text-lg'}`}>Use a wish</button>
              ) : <p className={`font-nunito font-extrabold text-white ${tight ? 'text-sm leading-tight' : 'text-lg'}`}>{line(i)}</p>}
            </div>
          </section>
        );
      })}
      {box.w > 0 && game.players.map((q, i) => (
        <button key={i} aria-label={i === p && canRoll ? `Throw the dice, ${q.name}` : `${q.name}’s dice tray`} disabled={!(i === p && canRoll)} data-testid={i === p && canRoll ? 'dice' : undefined}
          onPointerDown={press} onPointerMove={drag} onPointerUp={e => letGo(e, true)} onPointerCancel={e => letGo(e, false)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (canRoll && i === p) act({ do: 'roll' }); } }}
          className="absolute touch-none rounded-full" style={{ left: lay.trays[q.corner][0] - lay.tray / 2, top: lay.trays[q.corner][1] - lay.tray / 2, width: lay.tray, height: lay.tray, background: 'rgba(10,4,40,.34)', boxShadow: 'inset 0 4px 10px rgba(0,0,0,.45)' }} />
      ))}
      <canvas ref={canvasRef} aria-label="Ludo board" role="img" className="pointer-events-none absolute inset-0 block h-full w-full" />
      {/* The same choices for the keyboard and for screen readers. */}
      <div className="sr-only" role="group" aria-label="Moves">{list.length > 1 && list.map(m => <button key={m.piece} data-piece={m.piece} onClick={() => act({ do: 'move', piece: m.piece })}>{says(m)}</button>)}</div>
      {wishing && canWish && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/45 p-4" onPointerDown={e => { e.stopPropagation(); if (e.target === e.currentTarget) setWishing(false); }}>
          <div role="dialog" aria-label="Your wish" className="w-full max-w-sm rounded-3xl bg-white p-4 text-center text-violet-950 shadow-2xl" style={{ transform: upside(game.players[p].corner) ? 'rotate(180deg)' : undefined }}>
            <h2 className="font-fredoka text-2xl">Which number do you want?</h2>
            <div className="mt-2 grid grid-cols-3 gap-2">{faces.map((f, v) => <button key={v} aria-label={`Wish for ${v + 1}`} onClick={() => { playCoin(); act({ do: 'wish', value: v + 1 }); }} className="flex min-h-[84px] items-center justify-center rounded-2xl bg-violet-100 active:scale-95"><img src={f} alt="" className="h-20 w-20" draggable={false} /></button>)}</div>
            <button onClick={() => { playClick(); setWishing(false); }} className="mt-3 min-h-[48px] rounded-full bg-violet-100 px-6 font-fredoka text-lg">Keep it for later</button>
          </div>
        </div>
      )}
    </div>
  );
}

const Name = ({ name, human, small }: { name: string; human: boolean; small?: boolean }) => <span className={`max-w-full truncate font-fredoka text-white ${small ? 'text-base leading-tight' : 'text-2xl'}`}>{human ? name : `${name} 🤖`}</span>;
