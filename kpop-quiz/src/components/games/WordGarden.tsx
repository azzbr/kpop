// 🌱 Word Garden: swipe through the letters, fill the crossword, make the garden bloom.
// Rules: wordGardenLogic.ts · levels: data/wordGarden.ts · flowers: garden/gardenArt.ts.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as Press } from 'react';
import { motion } from 'framer-motion';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { useWide } from '../../games/engine/useWide';
import { useGameStore } from '../../store';
import { playClick, playNote, playPerfect, playPop, playUnlock } from '../../utils/sounds';
import { useSafeTimeout } from '../../utils/useSafeTimeout';
import { GARDENS, JAR, LEVELS, PER_GARDEN, cellsOf, gardenOf, hint, isDone, isOpen, nextOpen, plant, scoreFor, starsFor, tryWord } from './wordGardenLogic';
import type { Garden } from './wordGardenLogic';
import { bloomPicture, landscape, potPicture } from './garden/gardenArt';

const DEBUG = new URLSearchParams(window.location.search).has('debug');
const STARS = 'wordgarden_stars', SEEDS = 'wordgarden_seeds';
const SCALE = [392, 440, 494, 523, 587, 659, 698];
const read = <T,>(k: string, or: T): T => { try { const v = JSON.parse(localStorage.getItem(k) ?? 'null'); return v ?? or; } catch { return or; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const CREAM = '#fffaf0', INK = '#4a2c6b';

export default function WordGarden() {
  const wide = useWide();
  const later = useSafeTimeout();
  const [stars, setStars] = useState<Record<string, number>>(() => read(STARS, {}));
  const [seeds, setSeeds] = useState<number>(() => read(SEEDS, 0));
  const [level, setLevel] = useState(() => nextOpen(read(STARS, {})));
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [over, setOver] = useState({ score: 0, stars: 0, extra: 0 });
  const garden = useRef<Garden>(plant(level));
  const [, draw] = useState(0);
  const show = () => draw(n => n + 1);
  const [wheel, setWheel] = useState<{ c: string; id: number }[]>([]);
  const [path, setPath] = useState<number[]>([]); // places on the wheel
  const [note, setNote] = useState<{ text: string; good: boolean; n: number } | null>(null);
  const [glow, setGlow] = useState<Set<string>>(new Set());
  const ending = useRef(false);

  const begin = (n: number) => {
    setLevel(n);
    garden.current = plant(n);
    ending.current = false;
    setWheel([...garden.current.level.wheel].map((c, id) => ({ c, id })).sort(() => Math.random() - 0.5));
    setPath([]); setNote(null); setGlow(new Set());
    setRound(r => r + 1);
    setStatus('playing');
  };
  const say = (text: string, good = false) => setNote(o => ({ text, good, n: (o?.n ?? 0) + 1 }));
  const light = useCallback((keys: string[]) => { setGlow(new Set(keys)); later(() => setGlow(new Set()), 900); }, [later]);

  const finish = useCallback(() => {
    const g = garden.current;
    if (!isDone(g) || ending.current) return;
    ending.current = true;
    const got = starsFor(g.hints), all = read<Record<string, number>>(STARS, {});
    all[g.n] = Math.max(all[g.n] ?? 0, got);
    write(STARS, all);
    later(playPerfect, 350);
    later(() => { setStars(all); setOver({ score: scoreFor(g.n, got), stars: got, extra: g.extra.size }); setStatus('over'); }, 1700);
  }, [later]);

  const submit = useCallback((word: string) => {
    const g = garden.current;
    if (status !== 'playing' || ending.current) return;
    const t = tryWord(g, word);
    if (t.kind === 'found') {
      [523, 659, 784].forEach((f, i) => later(() => playNote(f, 0.14, 'triangle', 0.14), i * 70));
      light([t.index, ...t.also].flatMap(i => cellsOf(g, i)));
      say(isDone(g) ? 'The garden blooms!' : ['Lovely!', 'Yes!', 'Great word!', 'Super!'][g.found.size % 4], true);
      finish();
    } else if (t.kind === 'extra') {
      playPop();
      const n = seeds + 1;
      if (n % JAR === 0) later(playUnlock, 200);
      setSeeds(n); write(SEEDS, n);
      say(n % JAR === 0 ? 'Jar full: a free hint!' : 'Extra word: +1 seed', true);
    } else { playNote(196, 0.12, 'triangle', 0.09); if (t.kind === 'again') light(cellsOf(g, t.index)); say(t.kind === 'again' || t.kind === 'extraAgain' ? 'You found that one' : t.kind === 'short' ? 'Three letters or more' : 'Not in my word book'); }
    show();
  }, [status, seeds, later, finish, light]);

  const free = Math.floor(seeds / JAR);
  const useHint = () => {
    const h = !ending.current && hint(garden.current, free > 0);
    if (!h) return;
    if (free > 0) { setSeeds(seeds - JAR); write(SEEDS, seeds - JAR); }
    playUnlock();
    light([h.key, ...h.also.flatMap(i => cellsOf(garden.current, i))]);
    finish();
    show();
  };
  const word = path.map(i => wheel[i]?.c ?? '').join('');

  // ── the wheel: swipe through letters, or tap them one by one ──
  const box = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: number; swiped: boolean } | null>(null);
  const [finger, setFinger] = useState<{ x: number; y: number } | null>(null);
  const at = (i: number) => { const a = (i / wheel.length) * Math.PI * 2 - Math.PI / 2; return { x: 50 + Math.cos(a) * 34, y: 50 + Math.sin(a) * 34 }; };
  const spot = (e: Press) => { const r = box.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }; };
  const letterAt = (p: { x: number; y: number }) => wheel.findIndex((_, i) => Math.hypot(at(i).x - p.x, at(i).y - p.y) < 13);
  const ring = (n: number) => playNote(SCALE[Math.min(SCALE.length - 1, n)], 0.09, 'triangle', 0.1);
  const down = (e: Press) => {
    if (status !== 'playing' || press.current || ending.current) return;
    const p = spot(e), i = letterAt(p);
    if (i < 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    press.current = { id: e.pointerId, swiped: false };
    setFinger(p);
    if (path[path.length - 1] === i) setPath(path.slice(0, -1)); else if (!path.includes(i)) { ring(path.length); setPath([...path, i]); }
  };
  const move = (e: Press) => {
    if (press.current?.id !== e.pointerId) return;
    const p = spot(e), i = letterAt(p);
    setFinger(p);
    if (i < 0 || i === path[path.length - 1]) return;
    // The first letter of a swipe starts a new word, even when letters were tapped before.
    const from = press.current.swiped ? path : path.slice(-1);
    press.current.swiped = true;
    if (from[from.length - 2] === i) setPath(from.slice(0, -1)); else if (!from.includes(i)) { ring(from.length); setPath([...from, i]); }
  };
  const up = (e: Press) => {
    if (press.current?.id !== e.pointerId) return;
    const swiped = press.current.swiped;
    press.current = null;
    setFinger(null);
    if (swiped) { if (e.type === 'pointerup') submit(word); setPath([]); }
  };
  const send = useCallback(() => { submit(word); setPath([]); }, [submit, word]);
  const shuffle = () => { playClick(); setPath([]); setWheel(w => { const n = [...w].sort(() => Math.random() - 0.5); return n.every((q, i) => q.id === w[i].id) ? [...w.slice(1), w[0]] : n; }); };

  useEffect(() => {
    if (status !== 'playing') return;
    const kd = (e: KeyboardEvent) => {
      if (e.key === 'Enter') { if (word) send(); } else if (e.key === 'Backspace') setPath(p => p.slice(0, -1));
      else if (/^[a-zA-Z]$/.test(e.key) && !e.metaKey && !e.ctrlKey) setPath(p => { const i = wheel.findIndex((q, k) => q.c === e.key.toLowerCase() && !p.includes(k)); return i < 0 ? p : [...p, i]; }); else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
  }, [status, wheel, word, send]);

  useEffect(() => {
    if (!DEBUG) return;
    const api = { garden: () => garden.current, submit, open: begin, solve: () => garden.current.level.words.forEach(w => submit(w[0])) };
    (window as unknown as { __garden: typeof api }).__garden = api;
    return () => { delete (window as unknown as { __garden?: unknown }).__garden; };
  });

  // ── sizes ──
  const area = useRef<HTMLDivElement>(null), board = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 700, h: 400, W: 834, H: 1100 });
  useLayoutEffect(() => {
    const look = () => { const a = area.current?.getBoundingClientRect(), b = board.current?.getBoundingClientRect(); if (a && b) setRoom({ w: b.width, h: b.height, W: a.width, H: a.height }); };
    look();
    const ro = new ResizeObserver(look);
    if (area.current) ro.observe(area.current);
    if (board.current) ro.observe(board.current);
    return () => ro.disconnect();
  }, [wide]);
  const place = gardenOf(level), W = Math.round(room.W), H = Math.round(room.H);
  const back = useMemo(() => landscape(place, Math.max(200, W), Math.max(200, H)).toDataURL('image/jpeg', 0.85), [place, W, H]);
  const g = garden.current, size = Math.floor(Math.min(94, (room.w - 16) / g.w, (room.h - 12) / g.h));
  const wheelSize = Math.floor(wide ? Math.min(room.W * 0.38, room.H - 90, 440) : Math.min(room.W * 0.8, room.H * 0.42, 430));
  const next = level < LEVELS ? level + 1 : 0, won = over.stars, total = Object.values(stars).reduce((n, s) => n + s, 0);
  const nth = (n: number) => `${gardenOf(n)}-${((n - 1) % PER_GARDEN) + 1}`;

  return (
    <GameShell
      swipeGame
      gameId="word_garden"
      title="Word Garden"
      icon="🌱"
      xpScale={15}
      celebrateEnd
      status={status}
      score={over.score}
      round={round}
      overTitle={`Level ${nth(level)} blooms! ${'⭐'.repeat(won)}`}
      overStats={[{ label: 'Level stars', value: `${won} of 3` }, { label: 'Extra words', value: String(over.extra) }]}
      startLabel={`▶ Play level ${nth(level)}`}
      againLabel={next && isOpen(next, stars) ? `▶ Next level ${nth(next)}` : '🔁 Play again'}
      leaveLabel="🌻 My garden"
      onBack={() => { if (status === 'ready') useGameStore.getState().setGameState('game_mode'); else setStatus('ready'); }}
      onStart={() => begin(status === 'over' && next && isOpen(next, stars) ? next : level)}
      onPause={() => setStatus('paused')}
      onResume={() => setStatus('playing')}
      readyContent={
        <>
          <p className="mb-2 font-nunito text-lg leading-snug text-violet-100"><b>Swipe</b> from letter to letter to make words. Every level grows a flower. ⭐ {total} of {LEVELS * 3}</p>
          <Beds stars={stars} selected={level} onPick={n => { playClick(); setLevel(n); }} />
        </>
      }
    >
      <div ref={area} className={`absolute inset-0 flex game-surface ${wide ? 'flex-row items-stretch' : 'flex-col'}`} style={{ background: `url(${back}) center/cover` }}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col p-2">
          {/* One flower for every word: it opens when the word is found. */}
          <div className="flex shrink-0 justify-center gap-1" role="img" aria-label={`${g.found.size} of ${g.level.words.length} words found`} data-testid="garden-found" data-found={g.found.size}>
            {g.level.words.map((_, i) => <motion.img key={`${level}-${i}`} src={i < g.found.size ? bloomPicture(i + level) : potPicture(0, 0)} alt="" className="h-10 w-10 sm:h-14 sm:w-14" initial={false} animate={i < g.found.size ? { scale: [0.3, 1.25, 1], rotate: [0, 14, 0] } : { scale: 0.8 }} transition={{ duration: 0.45 }} draggable={false} />)}
          </div>
          <div ref={board} className="relative min-h-0 flex-1">
            <div className="absolute left-1/2 top-1/2" style={{ width: g.w * size, height: g.h * size, transform: 'translate(-50%,-50%)' }} data-testid="garden-grid">
              {status !== 'ready' && [...g.cells.entries()].map(([k, c]) => {
                const open = g.open.has(k), on = glow.has(k);
                return (
                  <div key={k} className="absolute p-[2px]" style={{ left: c.x * size, top: c.y * size, width: size, height: size }}>
                    <motion.div className="flex h-full w-full items-center justify-center rounded-[24%] font-fredoka uppercase leading-none" initial={false}
                      animate={open ? { scale: on ? [1, 1.18, 1] : 1, backgroundColor: on ? '#ffe066' : CREAM } : { backgroundColor: 'rgba(255,255,255,.55)' }} transition={{ duration: 0.4, delay: on ? (c.x + c.y) * 0.04 : 0 }}
                      style={{ color: INK, fontSize: size * 0.62, boxShadow: open ? '0 3px 0 rgba(74,44,107,.35)' : 'inset 0 2px 0 rgba(74,44,107,.18)' }}>{open ? c.letter : ''}</motion.div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className={`flex shrink-0 flex-col items-center justify-end gap-2 px-2 ${wide ? 'justify-center' : ''}`} style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
          <div className="flex h-14 items-center justify-center" role="status">
            {word ? (
              <div className="flex items-center gap-2 rounded-full px-5 py-1.5 font-fredoka text-3xl uppercase tracking-wide text-white shadow-lg" style={{ background: INK }}>{word}
                {!finger && word.length > 2 && <button onClick={send} aria-label="Check the word" className="-mr-2 h-11 w-11 rounded-full bg-green-500 text-2xl">✓</button>}
              </div>
            ) : note ? (
              <motion.div key={note.n} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: [0, 1, 1, 0] }} transition={{ duration: 2.2, times: [0, 0.08, 0.8, 1] }} className="rounded-full px-5 py-2 font-fredoka text-xl shadow-lg" style={{ background: note.good ? '#fff3a3' : '#fff', color: INK }}>{note.text}</motion.div>
            ) : null}
          </div>
          <div className="relative flex items-end justify-center" style={{ width: wide ? wheelSize + 130 : Math.min(room.W - 8, wheelSize + 150), height: wheelSize }}>
            <button onClick={shuffle} aria-label="Mix the letters" className="absolute bottom-0 left-0 z-10 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full text-3xl shadow-lg" style={{ background: CREAM }}>🔀</button>
            <div ref={box} data-testid="garden-wheel" className="relative touch-none select-none rounded-full" style={{ width: wheelSize, height: wheelSize, background: 'radial-gradient(circle, rgba(255,250,240,.96) 55%, rgba(255,240,214,.92))', boxShadow: `0 8px 0 rgba(74,44,107,.3), inset 0 0 0 6px #fff` }}
              onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
                <polyline points={[...path.map(i => `${at(i).x},${at(i).y}`), ...(finger && path.length ? [`${finger.x},${finger.y}`] : [])].join(' ')} fill="none" stroke="#7c4dff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {wheel.map((q, i) => {
                const p = at(i), on = path.includes(i);
                return <span key={q.id} data-letter={q.c} className="pointer-events-none absolute flex items-center justify-center rounded-full font-fredoka uppercase leading-none transition-[left,top,transform] duration-200" style={{ left: `${p.x}%`, top: `${p.y}%`, width: '23%', height: '23%', transform: `translate(-50%,-50%) scale(${on ? 1.12 : 1})`, fontSize: wheelSize * 0.15, background: on ? '#7c4dff' : 'transparent', color: on ? '#fff' : INK }}>{q.c}</span>;
              })}
            </div>
            <button onClick={useHint} aria-label={free ? `Free hint, ${free} left` : 'Hint'} className="absolute bottom-2 right-0 z-10 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full text-3xl shadow-lg" style={{ background: free ? '#ffe066' : CREAM }}>💡
              <span className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 gap-[3px] rounded-full bg-white px-1.5 py-1 shadow" aria-hidden>{Array.from({ length: JAR }, (_, i) => <span key={i} className="h-2 w-2 rounded-full" style={{ background: free || i < seeds % JAR ? '#38b000' : '#ddd3ea' }} />)}</span>
            </button>
          </div>
        </div>
      </div>
    </GameShell>
  );
}

/** The four flower beds on the start card: a flower for every finished level. */
function Beds({ stars, selected, onPick }: { stars: Record<string, number>; selected: number; onPick: (n: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current, on = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && on) el.scrollTop += on.getBoundingClientRect().top - el.getBoundingClientRect().top - el.clientHeight / 2;
  }, []);
  return (
    <div ref={box} className="mb-3 max-h-[34vh] space-y-3 overflow-y-auto pr-1 text-left sm:max-h-[46vh] landscape:max-h-[32vh]">
      {GARDENS.map((bed, b) => (
        <section key={bed.name} className="rounded-2xl p-2" style={{ background: ['#8fd873', '#ffc2d9', '#63c793', '#7d68c4'][b], color: b === 3 ? '#fff' : INK }}>
          <h3 className="mb-1 font-fredoka text-lg">{bed.emoji} {bed.name}</h3>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
            {Array.from({ length: PER_GARDEN }, (_, i) => b * PER_GARDEN + i + 1).map(n => {
              const open = isOpen(n, stars), got = stars[n] ?? 0;
              return (
                <button key={n} disabled={!open} aria-pressed={n === selected} onClick={() => onPick(n)} aria-label={`Level ${b + 1}-${((n - 1) % PER_GARDEN) + 1}${open ? `, ${got} of 3 stars` : ' (locked)'}`}
                  className="flex min-h-[76px] flex-col items-center justify-center rounded-xl disabled:opacity-50" style={{ background: n === selected ? '#fff' : 'rgba(255,255,255,.38)', color: INK, boxShadow: n === selected ? '0 0 0 4px #7c4dff' : undefined }}>
                  <img src={potPicture(n, got ? 2 : open ? 1 : 0)} alt="" className="h-14 w-14" draggable={false} />
                  <span className="text-xs leading-none text-amber-600">{open ? <>{'★'.repeat(got)}<span className="opacity-30">{'★'.repeat(3 - got)}</span></> : '🔒'}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
