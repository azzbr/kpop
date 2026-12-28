import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { RoomApi, GameConfig } from '../../online/useRoom';
import { useHostGame, useCountdown } from '../../online/useHostGame';
import type { HostTools } from '../../online/useHostGame';
import { useArenaFinish, rankByScore, msLeft } from '../../online/helloGate';
import { playClick, playCorrect, playPop, playUnlock, playWin, playWrong } from '../../utils/sounds';
import OnScreenKeyboard from '../ui/OnScreenKeyboard';
import { FinalCard, NumberPad } from './RaceParts';
import { RoundPill, Scores, Waiting } from './ArenaParts';
import { PartyFrame, PausedNote, TimerBar } from './partyParts';
import { useBoard } from './partyHooks';
import { toRungs } from './arenaHelpers';
import { checkGuess, speedPoints } from './raceLogic';
import { BLITZ_GAMES, levelOf, makeBlitz, memoryPoints } from './brainBlitzRounds';
import type { BlitzOption, BlitzPrompt, BlitzRound } from './brainBlitzRounds';

// Brain Blitz: nine quick brain games mixed together, a new one every round (rounds and the mix:
// brainBlitzRounds.ts). The host keeps the answers; the view only holds them once a round is over.

const READY_MS = 2600;
const ANSWER_MS = 3400;
const MAX_TYPED = 24;

type Phase = 'ready' | 'study' | 'play' | 'answer' | 'final';
interface State {
  ids: string[];
  rounds: BlitzRound[];
  n: number;
  phase: Phase;
  endsAt: number;
  /** Who is finished this round, and the points they got. */
  done: Record<string, number>;
  scores: Record<string, number>;
  ranked: (string | string[])[];
}
interface View {
  n: number; of: number; phase: Phase; ms: number; total: number;
  game: BlitzRound['game'];
  type?: BlitzRound['type'];
  oneTry?: boolean;
  study?: BlitzRound['study'];
  prompt?: BlitzPrompt;
  hint?: string;
  options?: BlitzOption[];
  done: string[];
  scores: Record<string, number>;
  /** Only once the round is over. */
  right?: number; answer?: string; gained?: Record<string, number>;
  ranked?: (string | string[])[];
}

function beginRound(t: HostTools<State>, s: State, n: number): State {
  t.after('phase', READY_MS, () => {
    const cur = t.get();
    const r = cur.rounds[n];
    if (!r.study) { t.set(beginPlay(t, cur)); return; }
    t.after('phase', r.studyMs ?? 5000, () => t.set(beginPlay(t, t.get())));
    t.set({ ...cur, phase: 'study', endsAt: Date.now() + (r.studyMs ?? 5000) });
  });
  return { ...s, n, phase: 'ready', endsAt: Date.now() + READY_MS, done: {} };
}
function beginPlay(t: HostTools<State>, s: State): State {
  const ms = s.rounds[s.n].ms;
  t.after('phase', ms + 300, () => t.set(endRound(t, t.get())));
  return { ...s, phase: 'play', endsAt: Date.now() + ms };
}
function endRound(t: HostTools<State>, s: State): State {
  if (s.phase === 'answer' || s.phase === 'final') return s;
  const scores = { ...s.scores };
  for (const id of s.ids) scores[id] = (scores[id] ?? 0) + (s.done[id] ?? 0);
  t.after('phase', ANSWER_MS, () => {
    const cur = t.get();
    t.set(cur.n + 1 < cur.rounds.length ? beginRound(t, cur, cur.n + 1) : { ...cur, phase: 'final', ranked: rankByScore(cur.scores, cur.ids) });
  });
  return { ...s, phase: 'answer', endsAt: 0, scores };
}

export default function BrainBlitz({ room, config }: { room: RoomApi; config?: GameConfig }) {
  const { finish, reward } = useArenaFinish(room);
  const { boardMode, isBoard } = useBoard(room, config);
  const [typed, setTyped] = useState('');
  const [mine, setMine] = useState<{ n: number; tap?: number; sent?: boolean } | null>(null);
  const [nope, setNope] = useState(0);
  const wrongTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(wrongTimer.current), []);

  const { view, input, paused, tools } = useHostGame<State, View>(room, 'blitz', {
    board: boardMode,
    start: (ids, t) => beginRound(t, {
      ids, rounds: makeBlitz(config?.mix, levelOf(config?.difficulty), Number(config?.rounds) || 9), n: 0, phase: 'ready', endsAt: 0,
      done: {}, scores: Object.fromEntries(ids.map(id => [id, 0])), ranked: [],
    }, 0),
    onInput: (s, from, m, t) => {
      if (s.phase !== 'play' || m.n !== s.n || !s.ids.includes(from) || s.done[from] !== undefined) return;
      const r = s.rounds[s.n];
      let points: number | null = null;
      if (r.options) {
        points = m.tap === r.correctIndex ? speedPoints(msLeft(s.endsAt), r.ms) : 0;
      } else if (checkGuess(String(m.text ?? '').slice(0, 40), r.answer!, r.alts, r.type, !!r.fuzzy)) {
        points = r.oneTry ? memoryPoints(r.answer!) : speedPoints(msLeft(s.endsAt), r.ms);
      } else if (r.oneTry) points = 0;
      if (points === null) return;
      const next = { ...s, done: { ...s.done, [from]: points } };
      // Players who have left don't hold everyone up.
      const here = s.ids.filter(id => room.players.some(p => p.id === id));
      return here.every(id => next.done[id] !== undefined) ? endRound(t, next) : next;
    },
    onSkip: (s, t) => { if (s.phase === 'final' || s.phase === 'answer') return undefined; return endRound(t, s); },
    view: s => {
      const r = s.rounds[s.n];
      const over = s.phase === 'answer' || s.phase === 'final';
      return {
        n: s.n, of: s.rounds.length, phase: s.phase, ms: msLeft(s.endsAt), total: s.phase === 'study' ? r.studyMs ?? 1 : r.ms,
        game: r.game, type: r.type, oneTry: r.oneTry, done: Object.keys(s.done), scores: s.scores,
        ...(s.phase === 'study' ? { study: r.study } : {}),
        ...(s.phase === 'play' || over ? { prompt: r.prompt, hint: r.hint, options: r.options } : {}),
        ...(over ? { right: r.correctIndex, answer: r.answer, gained: s.done } : {}),
        ...(s.phase === 'final' ? { ranked: s.ranked } : {}),
      };
    },
  });

  // ?debug: tests ask the host for the answer.
  useEffect(() => {
    if (!room.isHost || !new URLSearchParams(window.location.search).has('debug')) return;
    const w = window as unknown as Record<string, unknown>;
    w.__blitz = { round: () => { const s = tools.get(); return s ? { n: s.n, phase: s.phase, ...s.rounds[s.n] } : null; } };
    return () => { delete w.__blitz; };
  });

  const phase = view?.phase;
  const n = view?.n ?? 0;
  const seconds = useCountdown(phase === 'play' || phase === 'study' ? view?.ms : undefined, `${n}${phase}`);
  const iAmDone = !!view?.done.includes(room.myId);
  const gain = view?.gained?.[room.myId];

  useEffect(() => { setTyped(''); setNope(0); if (phase === 'ready') playPop(); if (phase === 'study') playUnlock(); }, [n, phase]);
  useEffect(() => {
    if (phase !== 'answer' || isBoard) return;
    if ((gain ?? 0) > 0) playCorrect(); else if (gain === 0) playWrong();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, n]);
  useEffect(() => { if (phase === 'final' && view?.ranked) { playWin(); finish(view.ranked); } }, [phase, view?.ranked, finish]);
  // Got it: no late "wrong" buzz for the guess before.
  useEffect(() => { if (iAmDone) window.clearTimeout(wrongTimer.current); }, [iAmDone]);

  if (!view) return <PartyFrame board={isBoard} title="Brain Blitz" icon="⚡"><Waiting /></PartyFrame>;

  const info = BLITZ_GAMES[view.game];
  const locked = iAmDone || (mine?.n === n && (mine.tap !== undefined || !!mine.sent));
  const canPlay = phase === 'play' && !locked && !isBoard && !paused;

  const tap = (i: number) => {
    if (!canPlay) return;
    playClick();
    setMine({ n, tap: i });
    input({ n, tap: i });
  };
  const send = () => {
    const text = typed.trim();
    if (!canPlay || !text) return;
    playClick();
    input({ n, text });
    if (view.oneTry) { setMine({ n, sent: true }); return; }
    setTyped('');
    window.clearTimeout(wrongTimer.current);
    wrongTimer.current = window.setTimeout(() => { playWrong(); setNope(x => x + 1); }, 600);
  };
  const key = (k: string) => { if (canPlay) setTyped(t => (k === ' ' && (!t || t.endsWith(' ')) ? t : (t + k).slice(0, view.type === 'digits' ? 9 : MAX_TYPED))); };
  const back = () => { if (canPlay) setTyped(t => t.slice(0, -1)); };

  const big = isBoard;
  const box = 'rounded-3xl bg-white/10 border border-white/15 px-4 py-6 mb-4 flex flex-col items-center justify-center text-center min-h-[9rem]';
  return (
    <PartyFrame board={isBoard} title="Brain Blitz" icon="⚡" tint="from-indigo-950 via-blue-900 to-fuchsia-950"
      subtitle={phase === 'ready' ? undefined : <>{info.icon} {info.title}: {info.how}</>}
      right={<RoundPill round={n + 1} of={view.of} seconds={phase === 'play' || phase === 'study' ? seconds : undefined} />}>
      <PausedNote paused={paused} />
      {(phase === 'play' || phase === 'study') && <TimerBar seconds={seconds} total={view.total / 1000} />}

      {phase === 'ready' && (
        <motion.div key={n} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="text-center py-10" data-testid="blitz-next">
          <div className={big ? 'text-9xl' : 'text-8xl'}>{info.icon}</div>
          <div className={`font-fredoka ${big ? 'text-7xl' : 'text-4xl md:text-5xl'} mt-3`}>{info.title}</div>
          <div className={`font-nunito text-violet-100 ${big ? 'text-4xl' : 'text-2xl'} mt-2`}>{info.how}</div>
        </motion.div>
      )}

      {phase === 'study' && view.study && (
        <div className={box}>
          {view.study.digits && <div className="flex flex-wrap justify-center gap-2">{[...view.study.digits].map((d, i) => <Key key={i} big={big}>{d}</Key>)}</div>}
          {view.study.tray && <Tray items={view.study.tray} />}
        </div>
      )}

      {(phase === 'play' || phase === 'answer') && view.prompt && (
        <>
          <div className={box}>
            <Prompt p={view.prompt} big={big} gone={phase === 'answer' && view.right !== undefined ? view.options?.[view.right] : undefined} />
            {view.hint && <div className={`font-nunito text-violet-200 mt-3 ${big ? 'text-3xl' : 'text-lg'}`}>{view.hint}</div>}
          </div>

          {view.options && (
            <div className={`grid gap-3 mb-4 game-surface ${view.options[0].hex ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'}`}>
              {view.options.map((o, i) => <Option key={i} o={o} big={big} over={phase === 'answer'} right={view.right === i} picked={mine?.n === n && mine.tap === i} disabled={!canPlay} onTap={() => tap(i)} />)}
            </div>
          )}

          {view.type && phase === 'play' && !isBoard && (
            <div className="mb-4">
              <motion.div key={nope} animate={nope ? { x: [0, -10, 10, -6, 6, 0] } : undefined} transition={{ duration: 0.35 }} data-testid="blitz-answer"
                className={`mx-auto max-w-xl mb-3 min-h-[56px] rounded-2xl px-4 py-2 flex items-center justify-center font-fredoka text-2xl md:text-3xl border-2 ${locked ? 'bg-emerald-500/80 border-emerald-300' : 'bg-white/90 border-white/40 text-stone-800'}`}>
                {locked ? (iAmDone && !view.oneTry ? 'You got it! 🎉' : 'Locked in! ⏳') : typed ? <span className="uppercase tracking-wider">{typed}</span> : <span className="text-stone-500 text-xl font-nunito">{nope ? 'Not quite. Try again!' : 'Type your answer'}</span>}
              </motion.div>
              {view.type === 'digits'
                ? <NumberPad onKey={key} onBackspace={back} onEnter={send} disabled={!canPlay} />
                : <OnScreenKeyboard onKey={k => key(k.toLowerCase())} onBackspace={back} onEnter={send} space disabled={!canPlay} enterLabel="Go!" />}
            </div>
          )}

          {phase === 'play' && (locked || isBoard) && (
            <p className={`text-center font-fredoka mb-3 ${big ? 'text-3xl' : 'text-lg'}`} role="status">{view.done.length} finished{isBoard ? '' : '. Waiting for the others…'}</p>
          )}
          {phase === 'answer' && (
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center mb-4" role="status">
              {view.answer && <div className={`font-fredoka ${big ? 'text-6xl' : 'text-3xl'}`}>The answer: <span className="text-amber-300 uppercase">{view.answer}</span></div>}
              {!isBoard && <div className={`font-fredoka text-2xl mt-1 ${(gain ?? 0) > 0 ? 'text-emerald-300' : 'text-sky-200'}`}>{(gain ?? 0) > 0 ? `✅ +${gain}` : gain === 0 ? '💪 So close. Next one!' : "⏰ Time's up. Next one!"}</div>}
            </motion.div>
          )}
        </>
      )}

      <Scores room={room} scores={view.scores} ids={room.players.filter(p => p.id in view.scores).map(p => p.id)}
        note={id => (phase === 'play' && view.done.includes(id) ? <span aria-label="finished">✔️</span> : phase === 'answer' && view.gained?.[id] ? <span className="text-emerald-300 font-fredoka">+{view.gained[id]}</span> : null)} />

      {phase === 'final' && view.ranked && <FinalCard room={room} ranked={toRungs(view.ranked)} scores={view.scores} reward={reward} />}
    </PartyFrame>
  );
}

const Key = ({ children, big }: { children: React.ReactNode; big: boolean }) => (
  <span className={`inline-flex items-center justify-center rounded-xl bg-white/90 text-stone-800 font-fredoka uppercase shadow ${big ? 'w-20 h-24 text-6xl' : 'w-10 h-12 md:w-14 md:h-16 text-2xl md:text-4xl'}`}>{children}</span>
);

function Tray({ items, gone }: { items: (BlitzOption | null)[]; gone?: BlitzOption }) {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {items.map((it, i) => (
        <span key={i} className={`w-14 h-14 md:w-20 md:h-20 rounded-2xl flex items-center justify-center text-4xl md:text-5xl ${it ? 'bg-white/10' : 'bg-rose-500/25 border-2 border-dashed border-rose-300'}`}>
          {it ? it.emoji : gone?.emoji ?? '❓'}
        </span>
      ))}
    </div>
  );
}

function Prompt({ p, big, gone }: { p: BlitzPrompt; big: boolean; gone?: BlitzOption }) {
  if (p.kind === 'letters') return <div className="flex flex-wrap justify-center gap-1.5">{[...p.text].map((c, i) => <Key key={i} big={big}>{c}</Key>)}</div>;
  if (p.kind === 'tray') return <Tray items={p.tray} gone={gone} />;
  if (p.kind === 'ink') return <div className={`font-fredoka tracking-wider ${big ? 'text-9xl' : 'text-6xl md:text-7xl'}`} style={{ color: p.hex }}>{p.word}</div>;
  if (p.kind === 'recall') return <div className={`font-fredoka ${big ? 'text-6xl' : 'text-3xl'}`}>🤔 What was the number? <span className="text-violet-200">({p.len} digits)</span></div>;
  return <div className={`font-fredoka leading-tight ${big ? 'text-7xl' : p.text.length > 24 ? 'text-2xl md:text-4xl' : 'text-4xl md:text-6xl'}`}>{p.text}</div>;
}

function Option({ o, big, over, right, picked, disabled, onTap }: { o: BlitzOption; big: boolean; over: boolean; right: boolean; picked: boolean; disabled: boolean; onTap: () => void }) {
  const mark = over ? (right ? 'ring-4 ring-emerald-300 bg-emerald-500/70' : picked ? 'ring-4 ring-rose-400 opacity-70' : 'opacity-50') : picked ? 'ring-4 ring-amber-300 scale-[1.03]' : '';
  return (
    <button type="button" disabled={disabled} aria-label={o.label}
      onPointerDown={e => { e.preventDefault(); onTap(); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') onTap(); }}
      className={`rounded-3xl border-2 border-white/20 p-3 flex flex-col items-center justify-center gap-1 transition-transform font-fredoka ${o.hex ? 'min-h-[84px] text-xl' : `min-h-[96px] bg-white/10 ${big ? 'text-4xl' : 'text-lg md:text-xl'}`} ${mark}`}
      style={o.hex ? { background: o.hex } : undefined}>
      {o.hex ? (over ? <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,.8)]">{o.label}</span> : null) : <>{o.emoji && <span className="text-5xl md:text-6xl">{o.emoji}</span>}<span>{o.label}</span></>}
    </button>
  );
}
