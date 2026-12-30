// 🐍 Snake Arena: grow the longest snake in the garden in 3 minutes.
// Rules: snakeArenaLogic.ts · pictures: snake/ · this file: input, sounds and the counters.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { useGameLoop, useCanvasSize } from '../../games/engine/useGameLoop';
import { createRng } from '../../games/engine/rng';
import { useGameStore } from '../../store';
import { playCoin, playNote, playPerfect, playSwish, playUnlock } from '../../utils/sounds';
import { canvas } from './art/kit';
import { createWorld, step, leaderboard, lengthScore, POWER_KINDS, POWER_SECONDS, TICK_HZ, MIN_LEN } from './snakeArenaLogic';
import type { PowerKind, SnakeWorld } from './snakeArenaLogic';
import { MY_SKIN, POWER_LOOK, goody, head } from './snake/snakeArt';
import { SnakeScene } from './snake/snakeScene';

const ROUND_SECONDS = 180;
const ROUND_TICKS = ROUND_SECONDS * TICK_HZ;
/** How long we look at the dizzy snake before the card comes. */
const GOODBYE_TICKS = 34;
const SCALE = [523, 587, 659, 698, 784, 880, 988, 1047];

interface Hud { secondsLeft: number; len: number; board: { id: number; name: string; emoji: string; color: string; len: number; me: boolean }[]; powers: { kind: PowerKind; left: number }[]; golden: boolean }

const params = new URLSearchParams(window.location.search);
const DEBUG = params.has('debug');
const SEED = params.get('seed');

const GLASS = 'rgba(28,14,52,.72)';
const TIPS: Record<PowerKind, string> = { magnet: 'Pulls fruit to you', bubble: 'Saves one bump', rocket: 'Free boost', double: 'Fruit count twice' };

/** How good a fruit is for the demo: near, and not behind. */
const near = (f: { x: number; y: number }, h: { x: number; y: number }, angle: number) => { const dx = f.x - h.x, dy = f.y - h.y, d = Math.hypot(dx, dy); return d + (Math.cos(Math.atan2(dy, dx) - angle) < 0.3 ? 500 : 0) + (Math.hypot(f.x, f.y) > 1300 ? 900 : 0); };

/** A drawing (about 1 in radius) as a picture for the page. */
function picture(draw: (c: CanvasRenderingContext2D) => void) {
  const k = canvas(160, 160), c = k.getContext('2d');
  if (!c) return '';
  c.translate(80, 80); c.scale(66, 66); draw(c);
  return k.toDataURL();
}

export default function SnakeArena() {
  const userName = useGameStore(s => s.userName);
  const equipped = useGameStore(s => s.equipped);
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState<Hud>({ secondsLeft: ROUND_SECONDS, len: 0, board: [], powers: [], golden: false });
  const [over, setOver] = useState({ score: 0, title: '', kills: 0, seconds: 0 });
  const [boostHeld, setBoostHeld] = useState(false);

  const worldRef = useRef<SnakeWorld | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;
  const holdRef = useRef(false); // ?debug only: tests step the game themselves
  const scene = useRef(new SnakeScene());
  const demo = useRef<{ w: SnakeWorld; at: number } | null>(null);
  const me = useRef({ emoji: '😎', color: '#3b82f6' });
  me.current = { emoji: equipped?.avatar || '😎', color: equipped?.color || '#3b82f6' };
  const goodbye = useRef(0);
  const eatRun = useRef({ n: 0, tick: 0 });
  const steerPointer = useRef<number | null>(null);
  const keys = useRef({ left: false, right: false, space: false, button: false });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const size = useCanvasSize(canvasRef);

  const updateHud = useCallback(() => {
    const w = worldRef.current;
    if (!w) return;
    const me = w.snakes[0];
    setHud({
      secondsLeft: Math.max(0, Math.ceil((ROUND_TICKS - w.tick) / TICK_HZ)),
      len: Math.floor(me.len),
      powers: POWER_KINDS.filter(k => me.until[k] > w.tick).map(kind => ({ kind, left: (me.until[kind] - w.tick) / (POWER_SECONDS[kind] * TICK_HZ) })),
      golden: !!w.golden,
      board: leaderboard(w).slice(0, 5).map(s => ({
        id: s.id, name: s.isHuman ? 'You' : s.name, emoji: s.emoji, color: s.color, len: Math.floor(s.len), me: s.isHuman,
      })),
    });
  }, []);

  const endRound = useCallback((title: string) => {
    const w = worldRef.current!;
    const me = w.snakes[0];
    setOver({ score: lengthScore(me), title, kills: me.kills, seconds: Math.round(w.tick / TICK_HZ) });
    setBoostHeld(false);
    keys.current = { left: false, right: false, space: false, button: false };
    setStatus('over');
  }, []);

  const start = useCallback(() => {
    const seed = SEED ? Number(SEED) : Math.floor(Math.random() * 1e9);
    worldRef.current = createWorld({
      rng: createRng(seed),
      humanName: userName || 'You',
      humanEmoji: equipped?.avatar || '😎',
      humanColor: equipped?.color || '#3b82f6',
    });
    scene.current.reset();
    goodbye.current = 0;
    eatRun.current = { n: 0, tick: 0 };
    keys.current = { left: false, right: false, space: false, button: false };
    setBoostHeld(false);
    updateHud();
    setRound(r => r + 1);
    setStatus('playing');
  }, [userName, equipped, updateHud]);

  const applyKeys = useCallback(() => {
    const w = worldRef.current;
    if (!w) return;
    const me = w.snakes[0];
    const k = keys.current;
    me.input.turn = k.left === k.right ? 0 : k.left ? -1 : 1;
    me.input.boost = k.space || k.button;
  }, []);

  const tick = useCallback(() => {
    const w = worldRef.current;
    if (!w || statusRef.current !== 'playing') return;
    if (goodbye.current) { // the dizzy moment
      scene.current.hear(w, []);
      if (--goodbye.current === 0) {
        const me = w.snakes[0], by = me.killedBy ? w.snakes[me.killedBy - 1] : null;
        endRound(me.deathCause === 'wall' ? 'You bumped the hedge!' : by ? `You bumped into ${by.emoji} ${by.name}!` : 'Bumped out!');
      }
      return;
    }
    applyKeys();
    step(w);
    scene.current.hear(w, w.events);
    const me = w.snakes[0];
    for (const e of w.events) {
      const mine = e.snakeId === 1;
      if (e.type === 'eat' && mine) {
        // Fruit in a row climb a little scale.
        const run = eatRun.current;
        run.n = w.tick - run.tick < 26 ? run.n + 1 : 0;
        if (w.tick - run.tick > 2) playNote(SCALE[Math.min(run.n, SCALE.length - 1)], 0.09, 'triangle', 0.09);
        run.tick = w.tick;
      } else if (e.type === 'power') playUnlock();
      else if (e.type === 'saved' && mine) playSwish();
      else if (e.type === 'goldenOut') playNote(1047, 0.25, 'sine', 0.12);
      else if (e.type === 'golden' && mine) playPerfect();
      else if (e.type === 'death' && e.byId === 1 && !mine) playCoin();
    }
    if (w.tick % 6 === 0 || w.events.some(e => e.type === 'death' || e.type === 'power')) updateHud();

    if (!me.alive) { playNote(196, 0.3, 'triangle', 0.16); goodbye.current = GOODBYE_TICKS; }
    else if (w.tick >= ROUND_TICKS) endRound("Time's up!");
  }, [applyKeys, endRound, updateHud]);

  const draw = useCallback((alpha: number) => {
    const el = canvasRef.current;
    if (!el) return;
    const playing = statusRef.current === 'playing';
    // Behind the start card a round plays by itself.
    if (statusRef.current === 'ready' && !worldRef.current) {
      const now = performance.now(), d = demo.current ??= { w: createWorld({ rng: createRng(4), humanName: 'You', humanEmoji: me.current.emoji, humanColor: me.current.color }), at: now };
      for (let n = 0; d.at < now && n < 3; n++, d.at += 1000 / TICK_HZ) {
        const s = d.w.snakes[0], h = s.segs[0];
        s.ghostUntil = Infinity;
        if (d.w.tick % 20 === 0) { const f = d.w.food.reduce((a, b) => (near(a, h, s.angle) < near(b, h, s.angle) ? a : b)); s.input.angle = Math.atan2(f.y - h.y, f.x - h.x); }
        step(d.w); scene.current.hear(d.w, d.w.events.filter(e => e.type === 'eat'));
      }
      if (d.at < now) d.at = now;
      scene.current.draw(el.getContext('2d')!, size.current, d.w, 1, true);
      return;
    }
    scene.current.draw(el.getContext('2d')!, size.current, worldRef.current, playing && !goodbye.current && !holdRef.current ? alpha : 1, playing);
  }, [size]);

  const pause = useCallback(() => {
    if (statusRef.current === 'playing') { setStatus('paused'); setBoostHeld(false); keys.current.button = false; }
  }, []);
  useGameLoop({ tickHz: TICK_HZ, update: () => { if (!holdRef.current) tick(); }, draw, running: status === 'playing', onHidden: pause });

  // Steering: the snake turns towards wherever the finger is, relative to the head (the screen centre).
  const steerTo = useCallback((clientX: number, clientY: number) => {
    const w = worldRef.current;
    const el = areaRef.current;
    if (!w || !el || statusRef.current !== 'playing') return;
    const rect = el.getBoundingClientRect();
    const dx = clientX - rect.left - rect.width / 2;
    const dy = clientY - rect.top - rect.height / 2;
    if (dx * dx + dy * dy < 16) return;
    w.snakes[0].input.angle = Math.atan2(dy, dx);
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (steerPointer.current !== null && e.pointerType !== 'mouse') return;
    steerPointer.current = e.pointerId;
    areaRef.current?.setPointerCapture?.(e.pointerId);
    steerTo(e.clientX, e.clientY);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    // A mouse steers just by hovering; fingers steer while touching.
    if (e.pointerId === steerPointer.current || e.pointerType === 'mouse') steerTo(e.clientX, e.clientY);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (e.pointerId === steerPointer.current) steerPointer.current = null;
  };

  // Keyboard: ←/→ or A/D turn, Space boosts.
  useEffect(() => {
    const set = (e: KeyboardEvent, down: boolean) => {
      const k = keys.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') k.left = down;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') k.right = down;
      else if (e.code === 'Space') k.space = down;
      else return;
      e.preventDefault();
      // After a key turn, keep going the new way instead of snapping back to the old finger angle.
      const w = worldRef.current;
      if (!down && w && !k.left && !k.right) w.snakes[0].input.angle = w.snakes[0].angle;
    };
    const kd = (e: KeyboardEvent) => set(e, true);
    const ku = (e: KeyboardEvent) => set(e, false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, []);

  const boost = (on: boolean) => {
    keys.current.button = on;
    setBoostHeld(on);
  };

  // Debug hook for automated tests: ?debug&seed=42 exposes the world and a step function.
  useEffect(() => {
    if (!DEBUG) return;
    const api = {
      get world() { return worldRef.current; },
      get status() { return statusRef.current; },
      start,
      hold: (on = true) => { holdRef.current = on; },
      step: (n = 1) => { for (let i = 0; i < n && statusRef.current === 'playing'; i++) tick(); },
      steer: (angle: number) => { const w = worldRef.current; if (w) w.snakes[0].input.angle = angle; },
      boost: (on = true) => { keys.current.button = on; },
      give: (k: PowerKind) => { const w = worldRef.current; if (w) w.snakes[0].until[k] = w.tick + POWER_SECONDS[k] * TICK_HZ; },
      length: () => (worldRef.current ? worldRef.current.snakes[0].len : 0),
    };
    (window as unknown as { __game: typeof api }).__game = api;
    return () => { delete (window as unknown as { __game?: unknown }).__game; };
  }, [start, tick]);

  const mins = Math.floor(hud.secondsLeft / 60);
  const secs = String(hud.secondsLeft % 60).padStart(2, '0');
  const canBoost = hud.len > MIN_LEN || hud.powers.some(p => p.kind === 'rocket');
  const icons = useMemo(() => Object.fromEntries(POWER_KINDS.map(k => [k, picture(c => goody(c, k))])) as Record<PowerKind, string>, []);
  const myColor = equipped?.color || '#3b82f6';
  const myHead = useMemo(() => picture(c => { c.scale(0.86, 0.86); head(c, myColor, MY_SKIN, 'happy', false); }), [myColor]);

  return (
    <GameShell
      swipeGame
      gameId="snake_arena"
      title="Snake Arena"
      icon="🐍"
      xpScale={5}
      status={status}
      score={over.score}
      round={round}
      overTitle={over.title}
      overStats={[
        { label: 'Knock-outs', value: String(over.kills) },
        { label: 'Survived', value: `${Math.floor(over.seconds / 60)}:${String(over.seconds % 60).padStart(2, '0')}` },
      ]}
      onStart={start}
      onPause={pause}
      onResume={() => setStatus('playing')}
      readyContent={
        <div className="font-nunito text-base text-violet-100">
          <div className="flex items-center gap-4 rounded-2xl p-3 text-left" style={{ background: 'rgba(255,255,255,.1)' }}>
            <img src={myHead} alt="" className="w-20 h-20 shrink-0" />
            <p className="flex-1 leading-snug"><b className="text-lg">Drag anywhere</b> and your snake follows your finger. Eat fruit to grow. Don't bump your head on another snake!</p>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-left">
            {POWER_KINDS.map(k => (
              <div key={k} className="flex items-center gap-2 rounded-xl bg-white/5 px-2 py-1.5">
                <img src={icons[k]} alt="" className="w-10 h-10 shrink-0" />
                <span className="leading-tight font-bold">{TIPS[k]}</span>
              </div>
            ))}
          </div>
          <p className="mt-3">Hold <b>BOOST</b> to zoom. Keys: ← → and Space.</p>
        </div>
      }
    >
      <div
        ref={areaRef}
        className="absolute inset-0 game-surface"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {(status === 'playing' || status === 'paused') && (
          <>
            <div className="absolute top-2 left-2 flex flex-col items-start gap-1.5 font-fredoka pointer-events-none text-white">
              <div className="rounded-full px-4 py-1 text-xl tabular-nums" style={{ background: hud.secondsLeft <= 15 ? '#e8364f' : GLASS }}>⏱️ {mins}:{secs}</div>
              <div className="rounded-full px-4 py-1 text-2xl tabular-nums" style={{ background: GLASS }} data-testid="snake-length"><span className="text-base opacity-80">Length</span> {hud.len}</div>
              {hud.powers.map(p => (
                <div key={p.kind} className="flex items-center gap-2 rounded-full py-0.5 pl-1 pr-3" style={{ background: GLASS }}>
                  <img src={icons[p.kind]} alt={POWER_LOOK[p.kind].label} className="w-9 h-9" />
                  <span className="block h-2.5 w-16 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full" style={{ width: `${p.left * 100}%`, background: POWER_LOOK[p.kind].color }} /></span>
                </div>
              ))}
            </div>
            <ol className="absolute top-2 right-2 rounded-2xl px-2 py-2 font-nunito text-[15px] font-bold w-[158px] sm:w-[178px] pointer-events-none text-white" style={{ background: GLASS }}>
              {hud.board.map((b, i) => (
                <li key={b.id} className="flex items-center gap-1.5 rounded-lg px-1.5 leading-7" style={b.me ? { background: '#fff', color: '#2b1650' } : undefined}>
                  <span className="w-4 text-center">{i === 0 ? '👑' : i + 1}</span>
                  <span className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white/70" style={{ background: b.color }} />
                  <span className="flex-1 truncate">{b.name}</span>
                  <span className="tabular-nums">{b.len}</span>
                </li>
              ))}
            </ol>

            <button
              className="absolute bottom-4 right-4 w-28 h-28 rounded-full font-fredoka text-lg text-white flex flex-col items-center justify-center select-none"
              style={{
                marginBottom: 'env(safe-area-inset-bottom)', touchAction: 'none', opacity: canBoost ? 1 : 0.5,
                background: boostHeld && canBoost ? 'radial-gradient(circle at 40% 30%, #ffd36b, #ff7a1a)' : 'radial-gradient(circle at 40% 30%, #b18cff, #6a35e0)',
                border: '5px solid #fff', boxShadow: boostHeld ? '0 2px 0 rgba(20,10,50,.45)' : '0 8px 0 rgba(20,10,50,.35)', transform: boostHeld ? 'translateY(6px)' : 'none',
              }}
              onPointerDown={e => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); boost(true); }}
              onPointerMove={e => e.stopPropagation()}
              onPointerUp={e => { e.stopPropagation(); boost(false); }}
              onPointerCancel={e => { e.stopPropagation(); boost(false); }}
              onLostPointerCapture={() => boost(false)}
              onContextMenu={e => e.preventDefault()}
              aria-label="Boost"
            >
              <span className="text-4xl leading-none">🚀</span>
              BOOST
            </button>
          </>
        )}
      </div>
    </GameShell>
  );
}
