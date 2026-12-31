// 🎱 Billiards: 8-ball on a 3D table, against the computer or two people on one iPad. Turn the cue with a
// finger, pull the cue on the right back, let go. Rules and the computer: billiardsLogic.ts · how balls move:
// billiards/poolPhysics.ts · pictures: billiards/poolStage.ts (3D), poolScene.ts (drawn) · this file: turns,
// fingers, sounds, the page round the table.
import { useCallback, useEffect, useRef, useState } from 'react';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { createRng } from '../../games/engine/rng';
import { useGameLoop } from '../../games/engine/useGameLoop';
import { useGameStore } from '../../store';
import { playClack, playClick, playCorrect, playCushion, playNote, playPocket, playPop, playUnlock } from '../../utils/sounds';
import { REDUCED } from './art/kit';
import { FAMILY_SCORE, groupOf, judge, kindOf, newMatch, numbersOf, pack, place, potted, shoot, soloScore, think, unpack, wanted, white } from './billiardsLogic';
import type { Group, Level, Match, Plan, Verdict } from './billiardsLogic';
import { STEP_HZ, makeBall, resting, sight, stepBalls } from './billiards/poolPhysics';
import type { PoolEvent, Sight, Spin } from './billiards/poolPhysics';
import { PoolScene } from './billiards/poolScene';
import { CLOTHS, PoolShow, ballPicture } from './billiards/poolShow';
import type { Cloth, PoolPicture, Room } from './billiards/poolShow';
import { flatOnly } from './ludo/load3d';

const Q = new URLSearchParams(window.location.search), DEBUG = Q.has('debug'), SEED = Q.get('seed'), SETUP = 'billiards_setup', KEPT = 'billiards_game';
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const keep = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* it just isn't kept */ } };
interface Setup { two: boolean; level: Level; each: 3 | 7; cloth: Cloth }
const LEVELS: { id: Level; name: string; says: string }[] = [{ id: 'easy', name: 'Rookie', says: 'Still learning' }, { id: 'medium', name: 'Pro', says: 'Knows the angles' }, { id: 'hard', name: 'Legend', says: 'Hardly ever misses' }];
const readSetup = (raw: string | null): Setup => { let s: Partial<Setup> | null = null; try { s = JSON.parse(raw ?? '') as Partial<Setup>; } catch { /* nothing kept */ } return { two: !!s?.two, level: LEVELS.find(l => l.id === s?.level)?.id ?? 'easy', each: s?.each === 7 ? 7 : 3, cloth: CLOTHS.find(c => c.id === s?.cloth)?.id ?? 'blue' }; };
interface Kept { match: Match; two: boolean; level: Level }
const readKept = (): Kept | null => { try { const k = JSON.parse(read(KEPT) ?? 'null') as { match?: string; two?: boolean; level?: Level } | null, match = unpack(k?.match ?? null); return match ? { match, two: !!k?.two, level: LEVELS.find(l => l.id === k?.level)?.id ?? 'easy' } : null; } catch { return null; } };
const KIND: Record<Group, string> = { full: 'full colours', half: 'stripes' };
const turnBy = (a: number, b: number) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const NONE: Spin = { side: 0, top: 0 };

export default function Billiards() {
  const me = useGameStore(s => s.userName) || 'You', beginner = useGameStore(s => !s.highScores.billiards);
  const [status, setStatus] = useState<ShellStatus>('ready'), [round, setRound] = useState(0), [setup, setSetup] = useState<Setup>(() => readSetup(read(SETUP))), [kept, setKept] = useState<Kept | null>(readKept);
  const [end, setEnd] = useState<{ score: number; title: string; stats: { label: string; value: string }[] } | null>(null), [, look] = useState(0), [says, setSays] = useState<{ n: number; text: string; bad: boolean } | null>(null), [spinOpen, setSpinOpen] = useState(false), [flat, setFlat] = useState(flatOnly);
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), picture = useRef<PoolPicture | null>(null), show = useRef(new PoolShow()), room = useRef<Room>({ w: 0, h: 0, dpr: 1, x: 0, y: 0, rw: 0, rh: 0 });
  const rng = useRef(createRng(SEED ? Number(SEED) || 1 : Math.floor(Math.random() * 2 ** 31)));
  const live = useRef({ match: newMatch(7, createRng(8)), angle: -Math.PI / 2, power: 0, spin: NONE, events: [] as PoolEvent[], thinker: null as Generator<undefined, Plan> | null, plan: null as (Plan & { t: number; from: number }) | null, wait: 0, time: 0, held: false, two: false, level: 'easy' as Level, hold: false, seen: null as Sight | null, n: 0 });
  const statusRef = useRef(status); statusRef.current = status; const calm = REDUCED();
  const redraw = useCallback(() => look(n => n + 1), []);
  const tell = useCallback((text: string, bad = false) => setSays({ n: ++live.current.n, text, bad }), []);
  useEffect(() => { if (!says) return; const t = window.setTimeout(() => setSays(null), 2600); return () => window.clearTimeout(t); }, [says]);
  const human = useCallback(() => { const L = live.current; return statusRef.current === 'playing' && (L.two || L.match.turn === 0); }, []);

  // ── the picture: 3D where the device can, drawn otherwise ──
  useEffect(() => {
    const el = canvas.current; if (!el) return; let gone = false; picture.current = null;
    if (flat) picture.current = new PoolScene(el); else import('./billiards/poolStage').then(m => { if (!gone) picture.current = new m.PoolStage(el, () => { if (!gone) setFlat(true); }); }).catch(() => { if (!gone) setFlat(true); });
    return () => { gone = true; picture.current?.dispose(); picture.current = null; };
  }, [flat]);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const measure = () => { const { width: w, height: h } = el.getBoundingClientRect(), small = Math.min(w, h) < 500, wide = w > h, rail = small ? 54 : 84, left = small ? 40 : 58, top = wide && small ? 44 : small ? 104 : 74; room.current = { w, h, dpr: Math.min(window.devicePixelRatio || 1, 2), x: left, y: top, rw: w - left - rail, rh: h - top - (small ? 6 : 12) }; };
    measure(); const ro = new ResizeObserver(measure); ro.observe(el); return () => ro.disconnect();
  }, []);
  useEffect(() => { show.current.reset(live.current.match.balls); }, []);

  // ── turns ──
  /** Turns the cue to the nearest ball that may be played, so that she starts with something sensible. */
  const face = useCallback(() => { const L = live.current, m = L.match, w = white(m), l = wanted(m, m.turn).map(n => m.balls.find(b => b.n === n)!).sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y)); L.angle = m.opening ? -Math.PI / 2 : l[0] ? Math.atan2(l[0].y - w.y, l[0].x - w.x) : L.angle; L.power = 0; L.spin = NONE; }, []);
  const begin = useCallback((match: Match, two: boolean, level: Level) => {
    Object.assign(live.current, { match, two, level, events: [], thinker: null, plan: null, wait: 30, held: false }); show.current.reset(match.balls); face(); setEnd(null); setSpinOpen(false); setRound(r => r + 1); setStatus('playing'); tell(match.opening ? (match.turn === 0 ? (two ? `${me} opens the game` : 'You open the game') : two ? 'Player 2 opens the game' : `${LEVELS.find(l => l.id === level)!.name} opens the game`) : 'On we go!');
  }, [face, me, tell]);
  const start = useCallback(() => { if (status === 'ready' && kept) { begin(kept.match, kept.two, kept.level); setKept(null); } else begin(newMatch(setup.each, rng.current, setup.two ? (rng.current() < 0.5 ? 0 : 1) : 0), setup.two, setup.level); }, [status, kept, begin, setup]);
  const nameOf = useCallback((p: 0 | 1) => { const L = live.current; return p === 0 ? me : L.two ? 'Player 2' : LEVELS.find(l => l.id === L.level)!.name; }, [me]);
  const hit = useCallback((power: number) => {
    const L = live.current, w = white(L.match), s = show.current; if (power < 0.03 || !shoot(L.match, L.angle, power, L.spin)) return; s.struck = 1; s.strike = { x: w.x, y: w.y, angle: L.angle }; if (L.match.opening && power > 0.6) s.shake = 1; L.events = []; L.power = 0; L.plan = null; L.held = false; setSpinOpen(false); playClack(0.25 + power * 0.5); redraw();
  }, [redraw]);

  const settle = useCallback((v: Verdict) => {
    const L = live.current, m = L.match, who = nameOf(v.by), next = nameOf(m.turn), you = !L.two && v.by === 0;
    if (v.won) {
      const mine = m.winner === 0, score = L.two ? FAMILY_SCORE : soloScore(m, L.level); keep(KEPT, null); setKept(null);
      setEnd({ score, title: L.two ? `${who} won!` : mine ? 'You won!' : `${who} won this one`, stats: [{ label: 'Balls in', value: `${potted(m, 0)} : ${potted(m, 1)}` }, { label: 'Shots', value: `${m.shots[0]} : ${m.shots[1]}` }] }); setStatus('over'); return;
    }
    keep(KEPT, JSON.stringify({ match: pack(m), two: L.two, level: L.level })); const own = L.two ? `${who}: ` : '';
    if (v.foul) tell({ white: 'The white ball went in', nothing: `${own}no ball was touched`, wrong: `${own}${groupOf(m, v.by) && !wanted(m, v.by).includes(8) ? `${KIND[groupOf(m, v.by)!]} first` : 'wrong ball first'}`, black: 'The black one was too early, so it comes back' }[v.foul] + `. ${!L.two && m.turn === 0 ? 'Put the white ball where you like!' : L.two ? `${next} puts the white ball anywhere.` : ''}`, true);
    else if (v.claimed) { playUnlock(); tell(`${you ? 'You have' : `${who} has`} the ${KIND[v.claimed]}!`); }
    else if (v.again) { if (you || L.two) playCorrect(); const left = wanted(m, v.by); tell(left[0] === 8 && groupOf(m, v.by) ? `${you ? 'Now the black one!' : `${who} plays the black one now`}` : v.pots.length > 1 ? 'Two at once!' : you ? 'Nice one! Go again.' : `${who} goes again`); }
    else if (L.two || m.turn === 0) tell(L.two ? `${next}’s turn` : 'Your turn');
    L.wait = 24; face(); redraw();
  }, [face, nameOf, redraw, tell]);

  const tick = useCallback(() => {
    const L = live.current, m = L.match, s = show.current; L.time += 1 / STEP_HZ; s.tick(1 / STEP_HZ); if (statusRef.current !== 'playing') return;
    if (m.phase === 'roll') {
      s.before(m.balls); const from = L.events.length; stepBalls(m.balls, L.events); s.after(m.balls, 1 / STEP_HZ); let loud = 0;
      for (const e of L.events.slice(from)) { if (e.type === 'hit') loud = Math.max(loud, e.speed / 90); else if (e.type === 'wall') { if (e.speed > 6) playCushion(Math.min(1, e.speed / 110)); } else { s.drop(e.n, e.pocket); playPocket(); if (kindOf(e.n)) window.setTimeout(() => playNote(520 + e.n * 22, 0.12, 'triangle', 0.1), 130); redraw(); } } if (loud > 0.01) playClack(Math.min(1, loud));
      if (resting(m.balls)) settle(judge(m, L.events)); return;
    }
    if (L.wait > 0) { L.wait--; return; }
    if (L.two || m.turn === 0 || L.hold) return;
    // The computer: thinks one idea a tick, then turns its cue, pulls back and plays.
    if (!L.plan) { L.thinker ??= think(m, L.level, rng.current); const t = L.thinker.next(); if (!t.done) return; L.thinker = null; if (m.phase === 'place') place(m, t.value.x, t.value.y); L.plan = { ...t.value, t: 0, from: L.angle }; return; }
    const p = L.plan; p.t++; const turn = Math.min(1, p.t / 42), k = turn * turn * (3 - 2 * turn); L.angle = p.from + turnBy(p.angle, p.from) * k; L.power = p.t < 50 ? 0 : p.power * Math.min(1, (p.t - 50) / 24); if (p.t >= 78) { L.angle = p.angle; L.spin = p.spin; hit(p.power); }
  }, [hit, redraw, settle]);

  const draw = useCallback((alpha: number) => {
    const P = picture.current, L = live.current, m = L.match; if (!P || !room.current.w) return; const mine = human(), still = m.phase === 'aim' || m.phase === 'place', aiming = statusRef.current !== 'ready' && still && m.phase !== 'roll' && (mine || !!L.plan), w = white(m); if (aiming) L.seen = sight(m.balls, w, L.angle);
    P.draw({ room: room.current, cloth: setup.cloth, balls: m.balls, alpha: m.phase === 'roll' && !L.hold ? alpha : 1, time: L.time, aim: aiming && L.seen && !L.held ? { angle: L.angle, power: L.power, sight: L.seen, quiet: !mine, spin: L.spin } : null, hand: mine && m.phase === 'place' ? (m.opening ? 'line' : 'all') : null, held: L.held, mine: mine && still && m.first ? wanted(m, m.turn) : [], calm }, show.current);
  }, [human, setup.cloth, calm]);
  const pause = useCallback(() => { finger.current = null; live.current.held = false; if (statusRef.current === 'playing') { live.current.power = live.current.plan ? live.current.power : 0; setStatus('paused'); } }, []);
  useGameLoop({ tickHz: STEP_HZ, update: () => { if (!live.current.hold) tick(); }, draw, running: status === 'playing', onHidden: pause });

  // ── fingers on the table: drag turns the cue, a tap points it there, the white ball can be moved when it is hers to place ──
  const finger = useRef<{ id: number; x: number; y: number; far: number; moves: boolean; a: number } | null>(null);
  const spot = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  const around = (px: number, py: number) => { const [x, y] = picture.current!.at(px, py), w = white(live.current.match); return { a: Math.atan2(y - w.y, x - w.x), d: Math.hypot(x - w.x, y - w.y), x, y }; };
  const down = (e: React.PointerEvent) => {
    const L = live.current; if (!human() || !picture.current || finger.current || (L.match.phase !== 'aim' && L.match.phase !== 'place')) return; const [px, py] = spot(e), p = around(px, py); e.currentTarget.setPointerCapture?.(e.pointerId); setSpinOpen(false);
    finger.current = { id: e.pointerId, x: px, y: py, far: 0, moves: L.match.phase === 'place' && p.d < 3.6, a: p.a }; if (finger.current.moves) { L.held = true; playPop(); }
  };
  const move = (e: React.PointerEvent) => {
    const f = finger.current, L = live.current; if (f?.id !== e.pointerId || !picture.current) return; const [px, py] = spot(e), p = around(px, py); f.far = Math.max(f.far, Math.hypot(px - f.x, py - f.y));
    if (f.moves) { place(L.match, p.x, p.y); show.current.was[0] = [white(L.match).x, white(L.match).y]; return; } if (f.far < 6) return;
    // Close to the white ball the line follows the finger, further away it turns more slowly: that is for the last bit.
    if (p.d > 1.2) L.angle += turnBy(p.a, f.a) * Math.max(0.35, Math.min(1, 9 / p.d)); f.a = p.a;
  };
  const up = (e: React.PointerEvent) => { const f = finger.current, L = live.current; if (f?.id !== e.pointerId) return; finger.current = null; if (f.moves) { L.held = false; face(); redraw(); } else if (f.far < 6 && e.type === 'pointerup' && picture.current) { const p = around(f.x, f.y); if (p.d > 1.5) { const near = L.match.balls.find(b => !b.down && b.n && Math.hypot(b.x - p.x, b.y - p.y) < 1.7), w = white(L.match); L.angle = near ? Math.atan2(near.y - w.y, near.x - w.x) : p.a; playClick(); } } };
  // Keys: ← → turn (with Shift finely), ↑ ↓ strength, Space plays.
  useEffect(() => {
    const kd = (e: KeyboardEvent) => { const L = live.current; if (!human() || L.match.phase === 'roll') return; const fine = e.shiftKey ? 0.15 : 1; if (e.code === 'ArrowLeft') L.angle -= 0.025 * fine; else if (e.code === 'ArrowRight') L.angle += 0.025 * fine; else if (e.code === 'ArrowUp') L.power = Math.min(1, L.power + 0.04); else if (e.code === 'ArrowDown') L.power = Math.max(0, L.power - 0.04); else if (e.code === 'Space') { if (L.power > 0) hit(L.power); } else return; e.preventDefault(); };
    window.addEventListener('keydown', kd); return () => window.removeEventListener('keydown', kd);
  }, [human, hit]);

  useEffect(() => {
    if (!DEBUG) return;
    const api = {
      get match() { return live.current.match; }, get status() { return statusRef.current; }, get flat() { return flat; }, get angle() { return live.current.angle; }, get ready() { return !!picture.current; }, info: () => (picture.current as unknown as { info?: () => unknown })?.info?.(),
      hold: (on = true) => { live.current.hold = on; }, step: (n = 1) => { const was = live.current.hold; live.current.hold = false; for (let i = 0; i < n && statusRef.current === 'playing'; i++) tick(); live.current.hold = was; },
      aim: (a: number, power = 0, spin?: Spin) => { live.current.angle = a; live.current.power = power; if (spin) live.current.spin = spin; }, hit: (power: number) => hit(power),
      /** Only these balls stay on the table. */
      put: (at: Record<number, [number, number]>, more: Partial<Match> = {}) => { const m = live.current.match; for (const b of m.balls) { const p = at[b.n]; Object.assign(b, makeBall(b.n, p?.[0] ?? 0, p?.[1] ?? 0)); b.down = !p; } Object.assign(m, { opening: false, phase: 'aim' }, more); live.current.thinker = null; live.current.plan = null; live.current.wait = 0; show.current.reset(m.balls); face(); redraw(); },
      on: (x: number, y: number) => picture.current?.on(x, y),
    };
    (window as unknown as { __billiards: typeof api }).__billiards = api; return () => { delete (window as unknown as { __billiards?: unknown }).__billiards; };
  }, [tick, hit, face, redraw, flat]);

  const L = live.current, m = L.match, playing = status !== 'ready', mineNow = playing && (L.two || m.turn === 0) && (m.phase === 'aim' || m.phase === 'place'), change = (c: Partial<Setup>) => { playClick(); const s = { ...setup, ...c }; setSetup(s); keep(SETUP, JSON.stringify(s)); };
  return (
    <GameShell
      gameId="billiards" title="Billiards" icon="🎱" xpScale={10} status={status} score={end?.score ?? 0} round={round} celebrateEnd={L.two || m.winner === 0} overTitle={end?.title} overStats={end?.stats}
      swipeGame startLabel={kept ? '▶ Carry on' : '▶ Start'} onStart={start} onPause={pause} onResume={() => setStatus('playing')}
      overExtra={end && <button onClick={() => { playClick(); setStatus('ready'); }} className="mb-3 min-h-[48px] w-full rounded-full bg-white/15 font-fredoka text-lg">🎱 Change the game</button>}
      readyContent={kept ? <KeptGame k={kept} me={me} onNew={() => { playClick(); keep(KEPT, null); setKept(null); }} /> : <Menu s={setup} onChange={change} />}
    >
      <div ref={box} className="game-surface absolute inset-0 overflow-hidden bg-[#0d0a1c]" data-testid="billiards-table" style={{ touchAction: 'none' }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <canvas key={flat ? 'flat' : '3d'} ref={canvas} className="block h-full w-full" />
        {playing && <>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-stretch justify-between gap-2 p-2 [@media(max-height:500px)]:pr-16">{([0, 1] as const).map(p => <Plate key={p} m={m} p={p} name={nameOf(p)} on={m.turn === p && m.phase !== 'over'} thinking={!L.two && p === 1 && m.turn === 1 && m.phase !== 'roll'} />)}</div>
          <Fine off={!mineNow} onTurn={d => { L.angle += d; }} />
          <Power off={!mineNow} cloth={setup.cloth} hint={beginner && m.shots[0] < 2} onPull={p => { L.power = p; }} onLet={p => { if (p > 0.03) hit(p); else L.power = 0; }} />
          <SpinPad off={!mineNow} spin={L.spin} open={spinOpen} onOpen={() => { playClick(); setSpinOpen(o => !o); }} onSpin={s => { L.spin = s; redraw(); }} />
          <div role="status" className="pointer-events-none absolute inset-x-0 top-[32%] flex justify-center px-6">{says && status === 'playing' && <p key={says.n} className={`pool-says rounded-2xl px-6 py-3 text-center font-fredoka text-2xl text-white shadow-xl ${says.bad ? 'bg-rose-700/90' : 'bg-violet-950/85'}`}>{says.text}</p>}</div>
        </>}
        <style>{'@keyframes pool-says { 0% { opacity: 0; transform: translateY(14px) scale(.94) } 9%, 84% { opacity: 1; transform: none } 100% { opacity: 0; transform: translateY(-8px) } } .pool-says { animation: pool-says 2.6s both } @keyframes pool-pull { 0%, 20% { transform: translateY(0) } 60%, 78% { transform: translateY(90px) } 100% { transform: translateY(0) } } @media (prefers-reduced-motion: reduce) { .pool-pull { animation: none !important } }'}</style>
      </div>
    </GameShell>
  );
}

/** Who plays, what they have to pot, and whose turn it is. */
function Plate({ m, p, name, on, thinking }: { m: Match; p: 0 | 1; name: string; on: boolean; thinking: boolean }) {
  const g = groupOf(m, p), list = g ? numbersOf(m, g) : [], last = !!g && wanted(m, p)[0] === 8;
  return (
    <div data-testid={`plate-${p}`} data-turn={on} className={`min-w-0 max-w-[48%] rounded-2xl border-2 px-3 py-1.5 font-fredoka text-white transition-colors ${p ? 'text-right' : ''} ${on ? 'border-yellow-300 bg-violet-950/90' : 'border-white/10 bg-violet-950/60 opacity-80'}`}>
      <p className="truncate text-lg leading-tight">{name}{thinking && <span className="ml-2 font-nunito text-sm text-violet-200">is thinking…</span>}</p>
      <p className={`mt-1 flex min-h-[22px] flex-wrap items-center gap-1 ${p ? 'justify-end' : ''}`} aria-label={g ? `${KIND[g]}, ${list.filter(n => m.balls.find(b => b.n === n)!.down).length} of ${list.length} in` : 'Any ball'}>
        {g ? <>{list.map(n => <img key={n} src={ballPicture(n)} alt="" className={`h-[22px] w-[22px] ${m.balls.find(b => b.n === n)!.down ? 'opacity-20 grayscale' : ''}`} />)}<img src={ballPicture(8)} alt="" className={`ml-1 h-[22px] w-[22px] ${last ? 'rounded-full ring-2 ring-yellow-300' : 'opacity-50'}`} /></> : <span className="font-nunito text-sm text-violet-200">Any ball</span>}
      </p>
    </div>
  );
}

/** The cue at the side: pull it down, let go. Back to the top = not now. */
function Power({ off, cloth, hint, onPull, onLet }: { off: boolean; cloth: Cloth; hint: boolean; onPull: (p: number) => void; onLet: (p: number) => void }) {
  const track = useRef<HTMLDivElement>(null), from = useRef<{ id: number; y: number } | null>(null), [p, setP] = useState(0), now = useRef(0), c = CLOTHS.find(q => q.id === cloth)!;
  const go = (e: React.PointerEvent) => { const h = track.current!.getBoundingClientRect().height - 90, v = Math.max(0, Math.min(1, (e.clientY - from.current!.y) / h)); now.current = v; setP(v); onPull(v); };
  const done = (e: React.PointerEvent) => { if (from.current?.id !== e.pointerId) return; from.current = null; const v = e.type === 'pointerup' ? now.current : 0; now.current = 0; setP(0); onLet(v); };
  return (
    <div ref={track} data-testid="power" role="slider" aria-label="Pull back to shoot" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)} className={`absolute right-1 top-[16%] h-[62%] max-h-[620px] w-12 touch-none overflow-hidden rounded-2xl border-2 border-white/15 bg-black/45 transition-opacity sm:right-2 sm:w-16 ${off ? 'pointer-events-none opacity-30' : ''}`}
      onPointerDown={e => { e.stopPropagation(); if (off || from.current) return; e.currentTarget.setPointerCapture?.(e.pointerId); from.current = { id: e.pointerId, y: e.clientY }; }} onPointerMove={e => { e.stopPropagation(); if (from.current?.id === e.pointerId) go(e); }} onPointerUp={e => { e.stopPropagation(); done(e); }} onPointerCancel={done}>
      <div className="absolute inset-x-0 top-0" style={{ height: `${p * 100}%`, background: `linear-gradient(${c.glow}22, ${p > 0.75 ? '#ff4f6a' : p > 0.45 ? '#ffd25e' : c.glow}cc)` }} />
      {[0.25, 0.5, 0.75].map(k => <i key={k} className="absolute inset-x-2 h-0.5 bg-white/20" style={{ top: `${k * 100}%` }} />)}
      <div className={hint && !p && !off ? 'pool-pull absolute inset-x-0 top-0' : 'absolute inset-x-0 top-0'} style={hint && !p && !off ? { animation: 'pool-pull 2.4s ease-in-out infinite' } : undefined}>
        <div className="mx-auto w-3 rounded-b-full sm:w-4" style={{ transform: `translateY(${(track.current ? track.current.clientHeight - 90 : 300) * p}px)`, height: 640, background: 'linear-gradient(#2f6fc0 0 10px, #f6f1e6 10px 34px, #e0b070 34px 300px, #1a1226 300px)', boxShadow: '0 0 14px rgba(0,0,0,.6)' }} />
      </div>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-1 text-center font-fredoka text-sm text-white">{p ? `${Math.round(p * 100)}` : 'Pull'}</span>
    </div>
  );
}
/** A wheel for the last hair's breadth. */
function Fine({ off, onTurn }: { off: boolean; onTurn: (d: number) => void }) {
  const last = useRef<{ id: number; y: number } | null>(null), [roll, setRoll] = useState(0);
  return (
    <div data-testid="fine" aria-label="Turn the cue a little" role="group" className={`absolute left-0.5 top-[24%] h-[40%] max-h-[420px] w-11 touch-none overflow-hidden rounded-xl border-2 border-white/15 sm:left-1.5 sm:w-12 ${off ? 'pointer-events-none opacity-30' : ''}`} style={{ background: 'linear-gradient(rgba(5,3,16,.95), rgba(60,50,96,.75) 50%, rgba(5,3,16,.95))' }}
      onPointerDown={e => { e.stopPropagation(); if (last.current) return; e.currentTarget.setPointerCapture?.(e.pointerId); last.current = { id: e.pointerId, y: e.clientY }; }} onPointerMove={e => { e.stopPropagation(); const l = last.current; if (l?.id !== e.pointerId) return; const d = e.clientY - l.y; l.y = e.clientY; onTurn(d * 0.0011); setRoll(r => r + d); }} onPointerUp={e => { e.stopPropagation(); last.current = null; }} onPointerCancel={() => { last.current = null; }}>
      <div className="absolute inset-x-1.5 inset-y-0" style={{ backgroundImage: 'repeating-linear-gradient(rgba(255,255,255,.55) 0 2px, transparent 2px 13px)', backgroundPositionY: roll, WebkitMaskImage: 'linear-gradient(transparent, #000 35%, #000 65%, transparent)', maskImage: 'linear-gradient(transparent, #000 35%, #000 65%, transparent)' }} />
    </div>
  );
}
/** Where the tip meets the white ball. */
function SpinPad({ off, spin, open, onOpen, onSpin }: { off: boolean; spin: Spin; open: boolean; onOpen: () => void; onSpin: (s: Spin) => void }) {
  const drag = useRef(false), set = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); let x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2; const d = Math.hypot(x, y), most = 0.62; if (d > most) { x *= most / d; y *= most / d; } onSpin(d < 0.1 ? NONE : { side: x / most, top: y / most }); };
  const dot = (s: number) => <i className="absolute rounded-full bg-red-600 shadow" style={{ width: s, height: s, left: `calc(${50 + spin.side * 31}% - ${s / 2}px)`, top: `calc(${50 - spin.top * 31}% - ${s / 2}px)` }} />, skin = { background: 'radial-gradient(circle at 34% 28%, #fff, #efe9da 45%, #b7aea0)' };
  return (
    <>
      <button aria-label="Where to hit the white ball" aria-expanded={open} disabled={off} onPointerDown={e => e.stopPropagation()} onClick={onOpen} className={`absolute bottom-2 right-1 h-12 w-12 rounded-full border-2 border-white/40 sm:bottom-3 sm:right-2 sm:h-16 sm:w-16 ${off ? 'opacity-30' : ''}`} style={skin}>{dot(12)}</button>
      {open && !off && (
        <div data-testid="spin-pad" className="absolute bottom-20 right-2 w-52 rounded-3xl border-2 border-white/20 bg-violet-950/95 p-3 text-center font-nunito text-base text-violet-100 sm:bottom-24" onPointerDown={e => e.stopPropagation()}>
          <div className="relative mx-auto h-40 w-40 touch-none rounded-full" style={skin} onPointerDown={e => { e.stopPropagation(); drag.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); set(e); }} onPointerMove={e => { e.stopPropagation(); if (drag.current) set(e); }} onPointerUp={e => { e.stopPropagation(); drag.current = false; }}><i className="absolute inset-[19%] rounded-full border-2 border-dashed border-black/20" />{dot(20)}</div>
          <p className="mt-2 leading-tight">{spin.top > 0.3 ? 'High: it rolls on after the hit' : spin.top < -0.3 ? 'Low: it comes back after the hit' : Math.abs(spin.side) > 0.3 ? 'Side: it turns off the cushion' : 'Middle: it stays calm'}</p>
        </div>
      )}
    </>
  );
}

const Choice = ({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: React.ReactNode; label?: string }) => <button aria-pressed={on} aria-label={label} onClick={onClick} className={`min-h-[52px] flex-1 rounded-2xl px-2 font-fredoka text-lg leading-tight ${on ? 'bg-yellow-300 text-violet-950' : 'bg-white/15 text-white'}`}>{children}</button>;
function Menu({ s, onChange }: { s: Setup; onChange: (c: Partial<Setup>) => void }) {
  const [help, setHelp] = useState(false);
  return (
    <div className="space-y-2.5 text-left font-nunito text-lg leading-snug text-violet-100">
      <p><b>Drag</b> to turn the cue, <b>pull</b> the cue at the side, let go. Pot all your balls, then the black one!</p>
      <div className="flex gap-2" role="group" aria-label="Who plays"><Choice on={!s.two} onClick={() => onChange({ two: false })}>🤖 Computer</Choice><Choice on={s.two} onClick={() => onChange({ two: true })}>👫 Two players</Choice></div>
      {!s.two && <div className="flex gap-2" role="group" aria-label="How good is the computer">{LEVELS.map(l => <Choice key={l.id} on={s.level === l.id} onClick={() => onChange({ level: l.id })}>{l.name}<span className="block font-nunito text-sm font-bold">{l.says}</span></Choice>)}</div>}
      <div className="flex gap-2" role="group" aria-label="How long"><Choice on={s.each === 3} onClick={() => onChange({ each: 3 })}>Quick · 3 balls each</Choice><Choice on={s.each === 7} onClick={() => onChange({ each: 7 })}>Full · 7 balls each</Choice></div>
      <div className="flex justify-center gap-3" role="group" aria-label="Colour of the cloth">{CLOTHS.map(c => <button key={c.id} aria-label={c.name} aria-pressed={s.cloth === c.id} onClick={() => onChange({ cloth: c.id })} className={`h-12 w-12 rounded-full border-4 ${s.cloth === c.id ? 'border-yellow-300' : 'border-white/20'}`} style={{ background: `radial-gradient(circle at 35% 30%, ${c.glow}, ${c.color} 60%)` }} />)}</div>
      <button aria-expanded={help} onClick={() => { playClick(); setHelp(!help); }} className="min-h-[44px] w-full rounded-full bg-white/10 font-fredoka text-base text-white">{help ? 'Hide the rules' : '📖 The rules'}</button>
      {help && <ul className="list-disc space-y-1 pl-5 text-base"><li>The first ball that goes in after the opening shot decides who has the full colours and who has the stripes.</li><li>Pot one of yours and you go again.</li><li>Touch one of yours first. If not, or if the white ball goes in, the other player may put the white ball anywhere.</li><li>The black ball comes last. If it goes in too early, it just comes back.</li></ul>}
    </div>
  );
}
function KeptGame({ k, me, onNew }: { k: Kept; me: string; onNew: () => void }) {
  return (
    <div className="font-nunito text-lg text-violet-100">
      <p>Your game is still on the table: {me} against {k.two ? 'Player 2' : LEVELS.find(l => l.id === k.level)!.name}.</p>
      <p className="my-3 flex flex-wrap justify-center gap-1.5">{k.match.balls.filter(b => b.n && !b.down).map(b => <img key={b.n} src={ballPicture(b.n)} alt="" className="h-9 w-9" />)}</p>
      <button onClick={onNew} className="min-h-[48px] w-full rounded-full bg-white/15 font-fredoka text-lg text-white">Start a new game instead</button>
    </div>
  );
}
