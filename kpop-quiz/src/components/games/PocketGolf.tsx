// ⛳ Pocket Golf: mini golf in the garden, on the beach and on the moon. Drag back, let go, sink it.
// Rules: pocketGolfLogic.ts · holes: data/golfHoles.ts · pictures: golf/ · this file: aiming, sounds, counters.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { useCanvasSize, useGameLoop } from '../../games/engine/useGameLoop';
import { useGameStore } from '../../store';
import { COURSES } from '../../data/golfHoles';
import type { Course } from '../../data/golfHoles';
import { playClick, playNote, playPerfect, playPop, playSplash, playSwish, playUnlock } from '../../utils/sounds';
import { TICK_HZ, aimLine, createRound, holeOf, nextHole, shoot, step } from './pocketGolfLogic';
import type { Round } from './pocketGolfLogic';
import { GolfScene } from './golf/golfScene';

const DEBUG = new URLSearchParams(window.location.search).has('debug');
const GLASS = { background: 'rgba(38,20,70,.8)' };
const PLACE: Record<Course['id'], string> = {
  garden: 'linear-gradient(160deg,#8ee27c,#3fae5e)', beach: 'linear-gradient(160deg,#ffe2a3 45%,#58bdf0)', moon: 'linear-gradient(160deg,#4b3fa0,#221a4d)',
};
const readCourse = () => { try { const c = localStorage.getItem('golf_course'); return COURSES.find(x => x.id === c) ?? COURSES[0]; } catch { return COURSES[0]; } };
interface Pull { id: number; x: number; y: number; dx: number; dy: number }

export default function PocketGolf() {
  const color = useGameStore(s => s.equipped.color);
  const beginner = useGameStore(s => !s.highScores.pocket_golf);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);
  const scene = useRef(new GolfScene());
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [course, setCourse] = useState<Course>(readCourse);
  const [hud, setHud] = useState({ hole: 0, hits: 0, points: 0, name: '', par: 2 });
  const [over, setOver] = useState<{ score: number; aces: number; card: Round['card'] }>({ score: 0, aces: 0, card: [] });
  const statusRef = useRef(status);
  statusRef.current = status;
  const game = useRef<Round>(createRound(COURSES[0].holes));
  const pull = useRef<Pull | null>(null);
  const keys = useRef({ angle: -Math.PI / 2, power: 0.5, on: false });
  const wait = useRef(0);
  const hold = useRef(false);

  const sync = useCallback(() => { const r = game.current, d = holeOf(r).def; setHud({ hole: r.at, hits: r.hits, points: r.points, name: d.name, par: d.par }); }, []);

  const pick = (c: Course) => {
    playClick();
    setCourse(c);
    try { localStorage.setItem('golf_course', c.id); } catch { /* the choice just isn't kept */ }
    game.current = createRound(c.holes);
  };
  const start = useCallback(() => {
    game.current = createRound(course.holes);
    scene.current.reset();
    pull.current = null;
    keys.current = { angle: -Math.PI / 2, power: 0.5, on: false };
    sync();
    setRound(n => n + 1);
    setStatus('playing');
  }, [course, sync]);

  const tick = useCallback(() => {
    const r = game.current;
    step(r);
    scene.current.hear(r, r.events);
    for (const e of r.events) {
      if (e.type === 'wall') playNote(150 + Math.min(180, e.speed * 22), 0.06, 'triangle', Math.min(0.22, 0.05 + e.speed * 0.02));
      else if (e.type === 'bump') playPop();
      else if (e.type === 'splash') playSplash();
      else if (e.type === 'tunnel') playSwish();
      else if (e.type === 'sunk') {
        [392, 523, 659].forEach((f, i) => setTimeout(() => playNote(f, 0.14, 'triangle', 0.14), i * 70));
        if (e.hits <= holeOf(r).def.par) setTimeout(e.hits === 1 ? playPerfect : playUnlock, 260);
        wait.current = TICK_HZ * 2;
      } else if (e.type === 'moveOn') wait.current = TICK_HZ * 1.6;
    }
    if (r.events.length) sync();
    if (r.phase === 'done' && --wait.current <= 0) {
      nextHole(r);
      if ((r.phase as Round['phase']) === 'over') { setOver({ score: r.points, aces: r.card.filter(c => c.hits === 1).length, card: [...r.card] }); setStatus('over'); } else { scene.current.arrive(); sync(); }
    }
  }, [sync]);

  /** The pull on the glass → a direction and a strength. */
  const aimOf = useCallback((p: Pull | null) => {
    if (keys.current.on) return { angle: keys.current.angle, power: keys.current.power };
    if (!p) return null;
    const len = Math.hypot(p.dx, p.dy), full = Math.min(210, Math.max(130, Math.min(size.current.w, size.current.h) * 0.3));
    if (len < 14) return null;
    return { angle: scene.current.toHole(-p.dx, -p.dy), power: Math.min(1, (len - 8) / full) };
  }, [size]);

  const draw = useCallback((alpha: number) => {
    const el = canvasRef.current;
    if (!el || !size.current.w) return;
    const r = game.current, live = statusRef.current === 'playing', a = live && r.phase === 'aim' ? aimOf(pull.current) : null;
    scene.current.draw(el.getContext('2d')!, { ...size.current, top: 58, bottom: 6 }, r, course.id, { aim: a ? { ...a, line: aimLine(r, a.angle, a.power) } : null, color, running: live, alpha: hold.current ? 0 : alpha, hint: beginner && r.at === 0 && r.hits === 0 });
  }, [size, course.id, color, beginner, aimOf]);

  const pause = useCallback(() => { pull.current = null; if (statusRef.current === 'playing') setStatus('paused'); }, []);
  useGameLoop({ tickHz: TICK_HZ, update: () => { if (!hold.current) tick(); }, draw, running: status === 'playing', onHidden: pause });

  const hit = useCallback((angle: number, power: number) => {
    if (!shoot(game.current, angle, power)) return;
    playNote(260 + power * 200, 0.07, 'square', 0.09);
    sync();
  }, [sync]);

  const down = (e: React.PointerEvent) => {
    if (status !== 'playing' || pull.current) return;
    keys.current.on = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pull.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  };
  const move = (e: React.PointerEvent) => { const p = pull.current; if (p?.id === e.pointerId) { p.dx = e.clientX - p.x; p.dy = e.clientY - p.y; } };
  const up = (e: React.PointerEvent) => {
    const p = pull.current;
    if (p?.id !== e.pointerId) return;
    if (e.type === 'pointerup') move(e);
    pull.current = null;
    const a = e.type === 'pointerup' ? aimOf(p) : null;
    if (a) hit(a.angle, a.power);
  };

  // Keys: ← → turn, ↑ ↓ strength, Space hits.
  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (statusRef.current !== 'playing') return;
      const k = keys.current;
      if (e.code === 'ArrowLeft') k.angle -= 0.06; else if (e.code === 'ArrowRight') k.angle += 0.06;
      else if (e.code === 'ArrowUp') k.power = Math.min(1, k.power + 0.05); else if (e.code === 'ArrowDown') k.power = Math.max(0.1, k.power - 0.05);
      else if (e.code === 'Space') { if (k.on) hit(k.angle, k.power); k.on = false; e.preventDefault(); return; } else return;
      k.on = true;
      e.preventDefault();
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
  }, [hit]);

  useEffect(() => {
    if (!DEBUG) return;
    const api = {
      get round() { return game.current; },
      get status() { return statusRef.current; },
      hold: (on = true) => { hold.current = on; },
      step: (n = 1) => { for (let i = 0; i < n && statusRef.current === 'playing'; i++) tick(); },
      hit,
      ball: () => scene.current.at(game.current.ball.x, game.current.ball.y),
      /** Puts the ball next to the cup. */
      near: () => { const r = game.current, c = holeOf(r).cup; r.ball.x = c.x; r.ball.y = c.y + 0.9; },
    };
    (window as unknown as { __golf: typeof api }).__golf = api;
    return () => { delete (window as unknown as { __golf?: unknown }).__golf; };
  }, [tick, hit]);

  const dots = useMemo(() => course.holes.map(h => h.id), [course]);

  return (
    <GameShell
      swipeGame
      gameId="pocket_golf"
      title="Pocket Golf"
      icon="⛳"
      xpScale={15}
      status={status}
      score={over.score}
      round={round}
      overTitle={over.aces ? (over.aces > 1 ? `${over.aces} holes in one!` : 'A hole in one!') : 'All six holes done!'}
      overStats={[
        { label: 'Course', value: `${course.emoji} ${course.name}` },
        { label: 'Hits', value: over.card.map(c => c.hits).join(' · ') },
      ]}
      onStart={start}
      onPause={pause}
      onResume={() => setStatus('playing')}
      readyContent={
        <div className="space-y-3 text-left font-nunito text-lg leading-snug text-violet-100">
          <p><b>Drag back</b> anywhere and let go. The further you pull, the harder you hit. Fewer hits, more points!</p>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Course">
            {COURSES.map(c => (
              <button key={c.id} onClick={() => pick(c)} aria-pressed={course.id === c.id}
                className={`min-h-[104px] rounded-2xl border-4 font-fredoka text-lg ${course.id === c.id ? 'border-yellow-300' : 'border-transparent opacity-80'} ${c.id === 'moon' ? 'text-white' : 'text-violet-950'}`} style={{ background: PLACE[c.id] }}>
                <span className="block text-4xl">{c.emoji}</span>{c.name}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <div className="absolute inset-0 game-surface" data-testid="golf-area" style={{ touchAction: 'none' }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <canvas ref={canvasRef} className="block h-full w-full" />
        {status !== 'ready' && (
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 p-2 font-fredoka text-white">
            <div className="flex items-center gap-2 rounded-full px-4 py-1.5 text-xl" style={GLASS}>
              <span className="flex gap-1" aria-label={`Hole ${hud.hole + 1} of ${dots.length}`}>{dots.map((id, i) => <span key={id} className={`h-3 w-3 rounded-full ${i < hud.hole ? 'bg-green-400' : i === hud.hole ? 'bg-yellow-300' : 'bg-white/30'}`} />)}</span>
              <span className="hidden sm:inline">{hud.name}</span>
            </div>
            <div className="rounded-full px-4 py-1.5 text-xl tabular-nums" style={GLASS} data-testid="golf-hits">Hits {hud.hits} <span className="text-base opacity-80">par {hud.par}</span></div>
            <div className="flex-1" />
            <div className="rounded-full px-4 py-1.5 text-xl tabular-nums text-yellow-300" style={GLASS} data-testid="golf-points">⭐ {hud.points}</div>
          </div>
        )}
      </div>
    </GameShell>
  );
}
