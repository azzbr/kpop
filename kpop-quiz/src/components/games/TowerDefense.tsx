// 🏰 Quiz Tower Defense: right answers earn coins, coins buy towers, towers send the critters home.
// Rules: towerDefenseLogic.ts · pictures: defense/ · this file: quiz, buttons, sounds.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { useGameLoop, useCanvasSize } from '../../games/engine/useGameLoop';
import { useWide } from '../../games/engine/useWide';
import { createRng } from '../../games/engine/rng';
import type { Rng } from '../../games/engine/rng';
import { useGameStore } from '../../store';
import { quizSources } from '../../online/quiz/sources';
import type { QuizSource } from '../../online/quiz/sources';
import { prepare, publicQuestion, toOriginal, isCorrect, correctText, shuffleIdx } from '../../online/quiz/quizLogic';
import type { PreparedQuestion } from '../../online/quiz/quizLogic';
import AnswerPad from '../quiz/AnswerPad';
import type { PadAnswer } from '../quiz/AnswerPad';
import { playClick, playCoin, playCorrect, playNote, playPerfect, playPop, playSplash, playUnlock, playWrong } from '../../utils/sounds';
import { picture } from './art/kit';
import { critter, towerBase, towerTop } from './defense/defenseArt';
import { DefenseScene } from './defense/defenseScene';
import type { Selection } from './defense/defenseScene';
import {
  MAPS, TICK_HZ, MAX_WAVES, TOWERS, TOWER_KINDS, ENEMIES, RAINBOW_STREAK,
  createWorld, step, startWave, placeTower, upgradeTower, upgradeCost, sellTower, sellValue,
  towerAt, tileFree, towerStats, applyAnswer, scoreOf, isBossWave, mapById, fireRainbow, wavePreview,
} from './towerDefenseLogic';
import type { World, TowerKind, Difficulty, EnemyKind } from './towerDefenseLogic';

const params = new URLSearchParams(window.location.search);
const DEBUG = params.has('debug');
const SEED = params.get('seed');
const DIFFS: { id: Difficulty; label: string; emoji: string }[] = [
  { id: 'easy', label: 'Easy', emoji: '🌱' },
  { id: 'normal', label: 'Normal', emoji: '🌳' },
  { id: 'hard', label: 'Hard', emoji: '🔥' },
];

interface Hud { hearts: number; coins: number; wave: number; cleared: number; phase: World['phase']; questionsLeft: number; streak: number; rainbows: number }
interface QuizState { prep: PreparedQuestion; shownAt: number; feedback: { ok: boolean; gain: number; rainbow: boolean; answer: string; fact?: string } | null }

const hudOf = (w: World): Hud => ({
  hearts: w.hearts, coins: w.coins, wave: w.wave, cleared: w.cleared, phase: w.phase, questionsLeft: w.questionsLeft, streak: w.streak, rainbows: w.rainbows,
});

const GLASS = { background: 'rgba(38,20,70,.8)' };
/** Chunky buttons with a thick bottom edge. */
const chunky = (a: string, b: string, edge: string) => ({ background: `linear-gradient(${a}, ${b})`, boxShadow: `0 5px 0 ${edge}`, marginBottom: 5 });
const GREEN = chunky('#5fdc7a', '#2fae57', '#1d7a3b'), BLUE = chunky('#6fb4ff', '#4263eb', '#2b3fa3'), GREY = chunky('#7a6a9c', '#5a4b7c', '#3d3159');

/** Room for the buttons: below the board, or beside it on a wide screen. */
const PANEL = 164, SIDE = 236;

/** Shuffled questions from a source (polls have no right answer, so they are skipped). Own quizzes keep their order. */
function buildDeck(source: QuizSource, fallback: QuizSource, rng: Rng): PreparedQuestion[] {
  let all = source.questions().filter(q => q.type !== 'poll');
  if (!all.length) all = fallback.questions().filter(q => q.type !== 'poll');
  const order = source.group === 'My quizzes' ? all.map((_, i) => i) : shuffleIdx(all.length, rng);
  return order.map(i => prepare(all[i], rng));
}

export default function TowerDefense() {
  const myQuizzes = useGameStore(s => s.myQuizzes);
  const sources = useMemo(() => quizSources(myQuizzes), [myQuizzes]);
  const [sourceId, setSourceId] = useState(sources[0].id);
  const [mapId, setMapId] = useState(MAPS[0].id);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState<Hud>(() => hudOf(createWorld()));
  const [sel, setSel] = useState<Selection>(null);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [quiz, setQuiz] = useState<QuizState | null>(null);
  const [over, setOver] = useState({ score: 0, title: '', stopped: 0, cleared: 0, right: '0/0', streak: 0 });
  const source = sources.find(s => s.id === sourceId) ?? sources[0];

  const worldRef = useRef<World | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;
  const quizRef = useRef(quiz);
  quizRef.current = quiz;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const selRef = useRef(sel);
  selRef.current = sel;
  const holdRef = useRef(false);
  const deck = useRef<PreparedQuestion[]>([]);
  const deckPos = useRef(0);
  const rngRef = useRef<Rng>(createRng(1));
  const scene = useRef(new DefenseScene());
  const hudBar = useRef<HTMLDivElement>(null);
  const wide = useWide();
  const pausedAt = useRef(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);

  const sync = useCallback(() => { if (worldRef.current) setHud(hudOf(worldRef.current)); }, []);

  const nextQuestion = useCallback((): PreparedQuestion => {
    if (deckPos.current >= deck.current.length) {
      deck.current = buildDeck(source, sources[0], rngRef.current);
      deckPos.current = 0;
    }
    return deck.current[deckPos.current++];
  }, [source, sources]);

  const openQuiz = useCallback(() => {
    const w = worldRef.current;
    if (!w || w.questionsLeft <= 0) return;
    setSel(null);
    setQuiz({ prep: nextQuestion(), shownAt: Date.now(), feedback: null });
  }, [nextQuestion]);

  const start = useCallback(() => {
    const seed = SEED ? Number(SEED) : Math.floor(Math.random() * 1e9);
    rngRef.current = createRng(seed);
    deck.current = buildDeck(source, sources[0], rngRef.current);
    deckPos.current = 0;
    const w = createWorld({ mapId, difficulty });
    worldRef.current = w;
    scene.current.reset();
    setSel(null);
    setSpeed(1);
    setHud(hudOf(w));
    setRound(r => r + 1);
    setStatus('playing');
    setQuiz({ prep: deck.current[deckPos.current++], shownAt: Date.now(), feedback: null });
  }, [source, sources, mapId, difficulty]);

  const finish = useCallback((w: World) => {
    const won = w.phase === 'won';
    setQuiz(null);
    setSel(null);
    setOver({
      score: scoreOf(w),
      title: won ? 'You kept the castle safe! 🏰' : `The critters got in on wave ${w.wave}. Great try!`,
      stopped: w.stopped, cleared: w.cleared, right: `${w.correct}/${w.answered}`, streak: w.bestStreak,
    });
    setStatus('over');
  }, []);

  const tick = useCallback(() => {
    const w = worldRef.current;
    if (!w || statusRef.current !== 'playing' || quizRef.current || w.phase !== 'wave') return;
    let popped = false, leaked = false;
    for (let s = 0; s < speedRef.current && w.phase === 'wave'; s++) {
      step(w);
      scene.current.hear(w, w.events);
      for (const e of w.events) { if (e.type === 'pop') popped = true; else if (e.type === 'leak') leaked = true; }
    }
    if (popped) playPop();
    if (leaked) playWrong();
    // step() changes the phase, which TypeScript can't see through the early return above.
    const phase = w.phase as World['phase'];
    if (phase !== 'wave' || popped || leaked || w.tick % 6 === 0) sync();
    if (phase === 'won' || phase === 'lost') { finish(w); return; }
    if (phase === 'build') {
      playUnlock();
      if (w.questionsLeft > 0) openQuiz();
    }
  }, [sync, finish, openQuiz]);

  // ------------------------------------------------------------------ drawing

  const draw = useCallback((alpha: number) => {
    const el = canvasRef.current;
    if (!el) return;
    const w = worldRef.current, { w: cw, h: ch, dpr } = size.current;
    if (!cw || !ch) return;
    const live = statusRef.current === 'playing' && !quizRef.current;
    scene.current.draw(el.getContext('2d')!, {
      w: cw, h: ch, dpr, turned: !wide, top: hudBar.current?.offsetHeight ?? 60, right: wide ? SIDE : 0, bottom: wide ? 0 : PANEL,
    }, w, w?.map ?? mapById(mapId), {
      alpha: live ? alpha : 1, sel: selRef.current, running: live, speed: speedRef.current,
      hint: live && !!w && !w.towers.length && w.coins >= TOWERS.archer.cost,
    });
  }, [size, mapId, wide]);

  const pause = useCallback(() => {
    if (statusRef.current === 'playing') { pausedAt.current = Date.now(); setStatus('paused'); }
  }, []);
  const resume = useCallback(() => {
    const q = quizRef.current;
    if (q && pausedAt.current) setQuiz({ ...q, shownAt: q.shownAt + (Date.now() - pausedAt.current) });
    setStatus('playing');
  }, []);

  useGameLoop({
    tickHz: TICK_HZ,
    update: () => { if (!holdRef.current) tick(); },
    draw,
    running: status === 'playing' && !quiz && hud.phase === 'wave',
    onHidden: pause,
  });

  // ------------------------------------------------------------------ input

  const onPointerDown = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const w = worldRef.current;
    if (!w || status !== 'playing') return;
    const rect = ev.currentTarget.getBoundingClientRect();
    const at = scene.current.tileAt(ev.clientX - rect.left, ev.clientY - rect.top);
    if (!at) { setSel(null); return; }
    const { x, y } = at;
    const t = towerAt(w, x, y);
    if (t) { playClick(); setSel(sel?.type === 'tower' && sel.id === t.id ? null : { type: 'tower', id: t.id }); return; }
    if (tileFree(w, x, y)) {
      playClick();
      setSel(sel?.type === 'tile' && sel.x === x && sel.y === y ? null : { type: 'tile', x, y, preview: sel?.type === 'tile' ? sel.preview : null });
      return;
    }
    setSel(null);
  };

  const build = (kind: TowerKind) => {
    const w = worldRef.current;
    if (!w || sel?.type !== 'tile') return;
    const t = placeTower(w, sel.x, sel.y, kind);
    if (t) { playCoin(); playNote(330, 0.12, 'triangle', 0.12); scene.current.built(sel.x, sel.y); setSel(null); sync(); }
  };

  const upgrade = (id: number) => {
    const w = worldRef.current;
    if (w && upgradeTower(w, id)) { playUnlock(); sync(); }
  };

  const sell = (id: number) => {
    const w = worldRef.current;
    if (w && sellTower(w, id)) { playCoin(); setSel(null); sync(); }
  };

  const go = () => {
    const w = worldRef.current;
    if (w && startWave(w)) { playClick(); setSel(null); sync(); }
  };

  const rainbow = () => {
    const w = worldRef.current;
    if (!w || !fireRainbow(w)) return;
    scene.current.hear(w, w.events.filter(e => e.type === 'rainbow'));
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => playNote(f, 0.2, 'triangle', 0.14), i * 70));
    playSplash();
    sync();
  };

  const submit = useCallback((pad: PadAnswer) => {
    const w = worldRef.current;
    const q = quizRef.current;
    if (!w || !q || q.feedback || statusRef.current !== 'playing') return;
    const ok = isCorrect(q.prep.q, toOriginal(q.prep, pad)) === true;
    const had = w.rainbows, gain = applyAnswer(w, ok, Date.now() - q.shownAt);
    if (w.rainbows > had) setTimeout(playPerfect, 350);
    if (ok) {
      playCorrect();
      playCoin();
      useGameStore.setState(s => ({ totalCorrectAnswers: s.totalCorrectAnswers + 1 }));
      useGameStore.getState().checkAndAwardBadges();
    } else playWrong();
    setQuiz({ ...q, feedback: { ok, gain, rainbow: w.rainbows > had, answer: correctText(q.prep.q), fact: q.prep.q.fact } });
    sync();
  }, [sync]);

  const closeQuiz = () => { playClick(); setQuiz(null); };
  const another = () => { playClick(); openQuiz(); };

  // Debug hook for automated tests: ?debug&seed=42 exposes the world and a step function.
  useEffect(() => {
    if (!DEBUG) return;
    const api = {
      get world() { return worldRef.current; },
      get status() { return statusRef.current; },
      start,
      hold: (on = true) => { holdRef.current = on; },
      step: (n = 1) => { for (let i = 0; i < n && statusRef.current === 'playing'; i++) tick(); sync(); },
      placeTower: (x: number, y: number, kind: TowerKind) => { const w = worldRef.current; const t = w ? placeTower(w, x, y, kind) : null; sync(); return t; },
      giveCoins: (n: number) => { if (worldRef.current) { worldRef.current.coins += n; sync(); } },
      startWave: () => { const w = worldRef.current; const ok = w ? startWave(w) : false; sync(); return ok; },
      closeQuiz: () => setQuiz(null),
      spot: (x: number, y: number) => scene.current.spot(x, y),
      rainbows: (n: number) => { if (worldRef.current) { worldRef.current.rainbows = n; sync(); } },
    };
    (window as unknown as { __game: typeof api }).__game = api;
    return () => { delete (window as unknown as { __game?: unknown }).__game; };
  }, [start, tick, sync]);

  // ------------------------------------------------------------------ UI

  const w = worldRef.current;
  const selTower = sel?.type === 'tower' && w ? w.towers.find(t => t.id === sel.id) ?? null : null;
  const nextWave = hud.wave + 1;
  const pub = quiz ? publicQuestion(quiz.prep) : null;
  const pics = useMemo(() => ({
    tower: Object.fromEntries(TOWER_KINDS.flatMap(k => [1, 2, 3].map(l => [`${k}${l}`, picture(c => {
      c.translate(0, 0.08); towerBase(c, k, l); c.translate(0, k === 'zapper' ? -0.46 : k === 'bubble' ? -0.24 : -0.33); if (k === 'archer' || k === 'bubble') c.rotate(-0.5); towerTop(c, k, l);
    }, 128)]))) as Record<string, string>,
    enemy: Object.fromEntries((Object.keys(ENEMIES) as EnemyKind[]).map(k => [k, picture(c => critter(c, k, 0), 125)])) as Record<EnemyKind, string>,
  }), []);
  const pick = (on: boolean) => `min-h-[48px] rounded-2xl px-2 font-fredoka text-base border-[3px] ${on ? 'border-yellow-300 bg-white text-violet-950' : 'border-transparent bg-white/10 text-white'}`;
  const waiting = hud.phase === 'build';

  const answerButton = (
    <button onClick={() => { playClick(); openQuiz(); }} disabled={hud.questionsLeft <= 0 || status !== 'playing'}
      className="min-h-[56px] flex-1 rounded-2xl px-3 font-fredoka text-lg leading-tight text-white disabled:opacity-40" style={BLUE}>
      📝 Answer <span className="opacity-85">({hud.questionsLeft})</span>
    </button>
  );

  let panel;
  if (sel?.type === 'tile') {
    panel = (
      <div className={`grid gap-2 ${wide ? 'grid-cols-2' : 'grid-cols-4'}`}>
        {TOWER_KINDS.map(k => {
          const def = TOWERS[k], afford = hud.coins >= def.cost, on = sel.preview === k;
          return (
            <button key={k} onClick={() => { playClick(); if (on && afford) build(k); else setSel({ ...sel, preview: k }); }} aria-label={`${def.name}, ${def.cost} coins`}
              className={`flex flex-col items-center justify-between rounded-2xl border-[3px] px-1 py-1 text-center font-fredoka text-white ${on ? 'border-yellow-300 bg-white/25' : 'border-transparent bg-white/10'} ${afford ? '' : 'opacity-60'}`}>
              <img src={pics.tower[`${k}1`]} alt="" className="h-[58px] w-[58px]" draggable={false} />
              <span className="text-[15px] leading-tight">{on ? (afford ? 'Tap to build' : 'Need more') : def.blurb}</span>
              <span className={`text-lg leading-tight ${afford ? 'text-yellow-300' : 'text-rose-300'}`}>💰 {def.cost}</span>
            </button>
          );
        })}
        {wide && <button onClick={() => { playClick(); setSel(null); }} className="col-span-2 min-h-[48px] rounded-2xl bg-white/15 font-fredoka text-lg text-white">Close</button>}
      </div>
    );
  } else if (selTower) {
    const def = TOWERS[selTower.kind], st = towerStats(selTower), cost = upgradeCost(selTower), next = cost !== null ? def.levels[selTower.level] : null;
    const bar = (label: string, now: number, then: number | undefined, max: number) => (
      <div className="flex items-center gap-2 text-[15px]"><span className="w-14 text-left">{label}</span>
        <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-white/15"><span className="absolute inset-y-0 left-0 rounded-full bg-green-400/60" style={{ width: `${((then ?? now) / max) * 100}%` }} /><span className="absolute inset-y-0 left-0 rounded-full bg-yellow-300" style={{ width: `${(now / max) * 100}%` }} /></span></div>
    );
    panel = (
      <div className={`flex gap-2 text-white ${wide ? 'flex-col' : 'items-stretch'}`}>
        <div className="flex flex-1 items-center gap-2 rounded-2xl bg-white/10 px-2 py-1 font-nunito font-bold">
          <img src={pics.tower[`${selTower.kind}${selTower.level}`]} alt="" className="h-[72px] w-[72px] shrink-0" />
          <div className="min-w-0 flex-1 space-y-1"><div className="truncate text-left font-fredoka text-lg leading-tight">{def.name}</div>{bar('Power', st.damage, next?.damage, 8)}{bar('Reach', st.range, next?.range, 3.2)}</div>
        </div>
        <div className={`flex gap-2 ${wide ? '' : 'w-[42%] flex-col sm:w-auto sm:flex-row'}`}>
          <button onClick={() => upgrade(selTower.id)} disabled={cost === null || hud.coins < cost} className="min-h-[52px] flex-1 rounded-2xl px-3 font-fredoka text-lg leading-tight disabled:opacity-40" style={GREEN}>
            {cost === null ? 'Top level!' : <>Upgrade <span className="whitespace-nowrap">💰 {cost}</span></>}
          </button>
          <button onClick={() => sell(selTower.id)} className="min-h-[52px] rounded-2xl px-3 font-fredoka text-base leading-tight" style={GREY}>Sell <span className="whitespace-nowrap">+{sellValue(selTower)}</span></button>
        </div>
      </div>
    );
  } else if (waiting) {
    panel = (
      <div className="flex flex-col gap-2 text-white">
        <div className={`flex items-center rounded-2xl bg-white/10 px-3 py-1 font-fredoka ${wide ? 'flex-wrap gap-x-3 gap-y-1' : 'gap-3 overflow-hidden'}`} data-testid="next-wave">
          <span className={`text-base leading-tight ${wide ? 'w-full' : ''}`}>{nextWave > MAX_WAVES ? 'Done!' : isBossWave(nextWave) ? 'Big wave!' : 'Next wave'}</span>
          {wavePreview(Math.min(nextWave, MAX_WAVES)).map(p => <span key={p.kind} className="flex items-center text-lg"><img src={pics.enemy[p.kind]} alt={ENEMIES[p.kind].name} className="h-11 w-11" />×{p.n}</span>)}
        </div>
        <div className={`flex gap-2 ${wide ? 'flex-col' : ''}`}>
          {answerButton}
          <button onClick={go} disabled={status !== 'playing'} className="min-h-[56px] flex-[1.3] rounded-2xl px-3 font-fredoka text-xl text-white" style={GREEN}>▶ Start wave {nextWave}</button>
        </div>
        <p className="text-center font-nunito text-base leading-tight">{hud.coins >= TOWERS.archer.cost ? 'Tap a square on the grass to build a tower.' : 'Right answers earn coins for towers.'}</p>
      </div>
    );
  } else {
    panel = (
      <div className={`flex gap-2 text-white ${wide ? 'flex-col' : ''}`}>
        <button onClick={rainbow} disabled={hud.rainbows < 1} aria-label={`Rainbow, ${hud.rainbows} ready`}
          className={`min-h-[84px] flex-1 rounded-2xl px-2 font-fredoka text-lg leading-tight ${hud.rainbows ? 'text-white' : 'text-white/80'}`}
          style={hud.rainbows ? { background: 'linear-gradient(100deg,#ff6b6b,#ff922b 22%,#e8b800 42%,#37b24d 60%,#4dabf7 80%,#9775fa)', boxShadow: '0 5px 0 #5f3dc4', marginBottom: 5, textShadow: '0 2px 3px rgba(40,10,70,.7)' } : GREY}>
          🌈 Rainbow
          {hud.rainbows ? <span className="block text-base">{hud.rainbows > 1 ? '2 ready!' : 'Ready!'}</span> : (
            <span className="mt-1 flex justify-center gap-1.5">{Array.from({ length: RAINBOW_STREAK }, (_, i) => <span key={i} className={`h-3.5 w-3.5 rounded-full ${i < hud.streak % RAINBOW_STREAK ? 'bg-yellow-300' : 'bg-white/25'}`} />)}</span>
          )}
        </button>
        <div className="flex flex-1 flex-col gap-1">
          <div className="flex">{answerButton}</div>
          <button onClick={() => { playClick(); setSpeed(v => (v === 1 ? 2 : 1)); }} aria-pressed={speed === 2} className={`min-h-[48px] rounded-2xl font-fredoka text-lg ${speed === 2 ? 'bg-orange-500' : 'bg-white/15'}`}>⏩ Speed ×{speed}</button>
        </div>
      </div>
    );
  }

  return (
    <GameShell
      gameId="tower_defense"
      title="Quiz Tower Defense"
      icon="🏰"
      xpScale={40}
      status={status}
      score={over.score}
      round={round}
      overTitle={over.title}
      overStats={[
        { label: 'Waves survived', value: `${over.cleared}/${MAX_WAVES}` },
        { label: 'Critters sent home', value: String(over.stopped) },
        { label: 'Right answers', value: over.right },
        { label: 'Best streak', value: `🔥 ${over.streak}` },
      ]}
      onStart={start}
      onPause={pause}
      onResume={resume}
      readyContent={
        <div className="max-h-[56dvh] space-y-3 overflow-y-auto pr-1 text-left font-nunito text-base text-violet-100">
          <div className="grid grid-cols-3 gap-2 text-center font-bold leading-tight">
            {([['📝', 'Right answers earn coins'], ['tower', 'Coins build towers'], ['critter', 'Towers send critters home']] as const).map(([pic, text]) => (
              <div key={text} className="rounded-2xl bg-white/10 px-1 py-2">
                {pic === '📝' ? <div className="flex h-14 items-center justify-center text-4xl">📝</div> : <img src={pic === 'tower' ? pics.tower.archer2 : pics.enemy.duck} alt="" className="mx-auto h-14 w-14" />}
                {text}
              </div>
            ))}
          </div>
          <p><b>{RAINBOW_STREAK} right in a row</b> make a 🌈 rainbow. Keep your 10 hearts through {MAX_WAVES} waves!</p>
          <div>
            <div className="mb-1 font-fredoka text-lg">Place</div>
            <div className="grid grid-cols-2 gap-2">
              {MAPS.map(m => <button key={m.id} aria-pressed={mapId === m.id} onClick={() => { playClick(); setMapId(m.id); }} className={pick(mapId === m.id)}>{m.emoji} {m.name}</button>)}
            </div>
          </div>
          <div>
            <div className="mb-1 font-fredoka text-lg">How hard?</div>
            <div className="grid grid-cols-3 gap-2">
              {DIFFS.map(d => <button key={d.id} aria-pressed={difficulty === d.id} onClick={() => { playClick(); setDifficulty(d.id); }} className={pick(difficulty === d.id)}>{d.emoji} {d.label}</button>)}
            </div>
          </div>
          <div className="font-fredoka text-lg">Questions</div>
          {(['Topics', 'My quizzes', 'School', 'Music'] as const).map(g => {
            const list = sources.filter(s => s.group === g);
            if (!list.length) return null;
            return (
              <div key={g}>
                <div className="mb-1 font-nunito text-base text-violet-300">{g}</div>
                <div className="flex flex-wrap gap-2">
                  {list.map(s => <button key={s.id} aria-pressed={sourceId === s.id} onClick={() => setSourceId(s.id)} className={pick(sourceId === s.id)}>{s.emoji} {s.title}</button>)}
                </div>
              </div>
            );
          })}
        </div>
      }
    >
      <div className="absolute inset-0 game-surface overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full block touch-none" onPointerDown={onPointerDown} />

        <div ref={hudBar} className="pointer-events-none absolute left-0 top-0 flex flex-wrap items-center gap-1.5 p-2 font-fredoka text-white" style={{ right: wide ? SIDE : 0 }}>
          <span className="rounded-full px-3.5 py-1.5 text-xl tabular-nums" style={GLASS} aria-label={`${hud.hearts} hearts`}>❤️ {hud.hearts}</span>
          <span className="rounded-full px-3.5 py-1.5 text-xl tabular-nums text-yellow-300" style={GLASS} aria-label={`${hud.coins} coins`}>💰 {hud.coins}</span>
          <span className="flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xl" style={GLASS}>
            Wave {Math.max(1, waiting ? Math.min(nextWave, MAX_WAVES) : hud.wave)}
            <span className="hidden gap-[3px] sm:flex" aria-hidden>{Array.from({ length: MAX_WAVES }, (_, i) => <span key={i} className={`h-3 rounded-full ${(i + 1) % 5 ? 'w-2' : 'w-3.5'} ${i < hud.cleared ? 'bg-green-400' : i === hud.cleared ? 'bg-yellow-300' : 'bg-white/25'}`} />)}</span>
            <span className="text-base opacity-80 sm:hidden">/ {MAX_WAVES}</span>
          </span>
          {hud.streak >= 2 && <span className="rounded-full bg-orange-500 px-3 py-1.5 text-lg">🔥 {hud.streak}</span>}
        </div>

        <div className={`absolute flex flex-col rounded-t-3xl px-2 ${wide ? 'right-2 top-2 max-h-[calc(100%-16px)] justify-start overflow-y-auto rounded-3xl py-2' : 'inset-x-0 bottom-0 justify-center pt-2'}`}
          style={{ ...GLASS, ...(wide ? { width: SIDE - 16 } : { minHeight: PANEL, paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }) }}>
          {panel}
        </div>

        <AnimatePresence>
          {quiz && pub && status !== 'over' && (
            <motion.div key="quiz" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
              className="absolute inset-0 z-10 overflow-y-auto px-3 py-3 text-white" style={{ background: 'rgba(33,17,66,.84)' }}>
              <div className="mx-auto max-w-3xl">
                <div className="mb-3 flex flex-wrap items-center gap-2 font-fredoka text-lg">
                  <span className="rounded-full bg-white/15 px-3 py-1.5 text-yellow-300">💰 {hud.coins}</span>
                  <span className="rounded-full bg-white/15 px-3 py-1.5">📝 {hud.questionsLeft} left</span>
                  <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5" aria-label={`Rainbow: ${hud.streak % RAINBOW_STREAK} of ${RAINBOW_STREAK}`}>🌈 {Array.from({ length: RAINBOW_STREAK }, (_, i) => <span key={i} className={`h-3.5 w-3.5 rounded-full ${i < hud.streak % RAINBOW_STREAK || (quiz.feedback?.rainbow) ? 'bg-yellow-300' : 'bg-white/25'}`} />)}</span>
                  <div className="flex-1" />
                  {!quiz.feedback && (
                    <button onClick={closeQuiz} className="min-h-[48px] rounded-full bg-white/20 px-4 font-fredoka text-base">
                      {waiting ? 'Skip and build' : 'Back to the castle'}
                    </button>
                  )}
                </div>
                <div className="mb-4 overflow-hidden rounded-3xl bg-white text-center text-slate-900 shadow-xl">
                  <div className="px-5 pb-4 pt-5">
                    {pub.emoji && <div className="mb-2 text-6xl">{pub.emoji}</div>}
                    <h2 className="font-fredoka text-2xl leading-tight md:text-3xl">{pub.text}</h2>
                  </div>
                  {/* The faster the answer, the more extra coins: this bar runs out in 15 seconds. */}
                  <div className="flex items-center gap-2 bg-amber-100 px-4 py-1.5 font-fredoka text-base text-amber-800">
                    <span className="whitespace-nowrap">Speed bonus</span>
                    <span className="h-3 flex-1 overflow-hidden rounded-full bg-amber-200"><span key={quiz.prep.q.text} className="td-bonus block h-full rounded-full bg-amber-500" style={{ animationPlayState: status === 'playing' && !quiz.feedback ? 'running' : 'paused' }} /></span>
                  </div>
                </div>
                <AnimatePresence mode="wait">
                  {quiz.feedback ? (
                    <motion.div key="fb" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.25 }}
                      className="rounded-3xl p-5 text-center" style={{ background: quiz.feedback.ok ? '#2b8a3e' : '#c2415b' }}>
                      <div className="font-fredoka text-3xl">{quiz.feedback.ok ? `Right! +${quiz.feedback.gain} 💰` : `Not quite. +${quiz.feedback.gain} 💰 for trying`}</div>
                      {quiz.feedback.rainbow && <div className="mt-1 font-fredoka text-2xl text-yellow-200">🌈 You made a rainbow!</div>}
                      {!quiz.feedback.ok && quiz.feedback.answer && <div className="font-nunito text-xl">The answer was <b>{quiz.feedback.answer}</b></div>}
                      {quiz.feedback.fact && <div className="mt-2 font-nunito text-lg">💡 {quiz.feedback.fact}</div>}
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <button onClick={another} disabled={hud.questionsLeft <= 0} className="min-h-[56px] rounded-2xl bg-white/25 font-fredoka text-xl disabled:opacity-40">
                          {hud.questionsLeft > 0 ? `📝 Next (${hud.questionsLeft})` : 'No more now'}
                        </button>
                        <button onClick={closeQuiz} className="min-h-[56px] rounded-2xl bg-white font-fredoka text-xl text-violet-950">{waiting ? 'Build!' : 'Back to the castle'}</button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div key={`q${quiz.shownAt}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                      <AnswerPad question={pub} onAnswer={submit} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </GameShell>
  );
}
