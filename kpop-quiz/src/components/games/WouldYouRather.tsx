import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { createRng } from '../../games/engine/rng';
import { WOULD_YOU_RATHER, WYR_REACTIONS } from '../../data/wouldYouRather';
import type { WyrQuestion } from '../../data/wouldYouRather';
import { playClick, playCorrect, playPop, playWin } from '../../utils/sounds';
import { drawFresh } from './drawLogic';
import { PlayerChips } from './partyNames';
import { MAX_PLAYERS, MIN_PLAYERS, ROUND_SCORE, allGuessed, hotSeat, questionsFor, results } from './wouldYouRatherLogic';
import type { Answer, Pick } from './wouldYouRatherLogic';

// 🤷 Would You Rather, for 2–6 friends round one iPad: the hot seat picks in secret, the others guess.
// The online version for a whole room is Crowd Pleaser in Friends Arena.
type Phase = 'setup' | 'pass' | 'pick' | 'guess' | 'reveal';

const FACES = ['🦊', '🐼', '🦄', '🐯', '🐸', '🐙'];
const SIDE: Record<Pick, string> = { a: 'from-sky-500 to-indigo-600', b: 'from-orange-400 to-pink-600' };
const SOLID: Record<Pick, string> = { a: 'bg-sky-600', b: 'bg-pink-600' };
const BIG = 'w-full min-h-[64px] rounded-full bg-white text-slate-900 font-fredoka text-2xl shadow-lg active:scale-95 transition-transform disabled:opacity-40';

// Questions seen earlier this visit, so a new round brings new ones.
const seen = new Set<number>();
const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

export default function WouldYouRather() {
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [players, setPlayers] = useState<string[]>([]);
  const [qs, setQs] = useState<WyrQuestion[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [phase, setPhase] = useState<Phase>('setup');
  const [secret, setSecret] = useState<Pick>('a');
  const [guesses, setGuesses] = useState<(Pick | undefined)[]>([]);
  const [says, setSays] = useState('');

  const n = answers.length - (phase === 'reveal' ? 1 : 0);
  const q = qs[n];
  const hot = players.length ? hotSeat(n, players.length) : 0;
  const total = qs.length;
  const text = (p: Pick) => (p === 'a' ? q.a : q.b);
  const emoji = (p: Pick) => (p === 'a' ? q.emojiA : q.emojiB);

  const start = () => { setAnswers([]); setPhase('setup'); setRound(r => r + 1); setStatus('playing'); };
  const deal = () => {
    playClick();
    const rng = createRng(Date.now() % 1e9);
    setQs(drawFresh(WOULD_YOU_RATHER.length, questionsFor(players.length), seen, rng).map(i => WOULD_YOU_RATHER[i]));
    setPhase('pass');
  };
  const choose = (p: Pick) => { playClick(); setSecret(p); setGuesses([]); setPhase('guess'); };
  const guess = (i: number, p: Pick) => { playPop(); setGuesses(g => Array.from({ length: players.length }, (_, k) => (k === i ? p : g[k]))); };
  const reveal = () => {
    const right = guesses.filter((g, i) => i !== hot && g === secret).length;
    playCorrect();
    setSays(any(WYR_REACTIONS[right === players.length - 1 ? 'all' : right ? 'some' : 'none']));
    setAnswers(a => [...a, { hot, pick: secret, guesses }]);
    setPhase('reveal');
  };
  const next = () => {
    playClick();
    if (answers.length >= total) { playWin(); setStatus('over'); return; }
    setPhase('pass');
  };

  const end = results(players.length, answers);
  const names = (list: number[]) => list.map(i => players[i]).join(' & ');

  return (
    <GameShell
      celebrateEnd
      gameId="would_you_rather" title="Would You Rather" icon="🤷" xpScale={0.25}
      status={status} score={status === 'over' ? ROUND_SCORE : 0} round={round}
      overTitle={end.best.length ? `${names(end.best)} ${end.best.length > 1 ? 'know' : 'knows'} best!` : 'You are all full of surprises!'}
      overStats={[
        ...players.map((p, i) => ({ label: `${FACES[i]} ${p}`, value: `${end.points[i]} right` })),
        ...(end.openBook.length ? [{ label: '📖 Open book', value: names(end.openBook) }] : []),
        ...(end.mystery.length ? [{ label: '🎩 Biggest mystery', value: names(end.mystery) }] : []),
      ]}
      onStart={start}
      onPause={() => setStatus('paused')}
      onResume={() => setStatus('playing')}
      readyContent={(
        <div className="space-y-2 text-left font-nunito text-lg text-violet-100">
          <p>🤫 One player picks a silly choice <b>in secret</b>.</p>
          <p>🔮 Everyone else guesses the pick.</p>
          <p>🏅 Who knows their friends best? For 2 to 6 players round one iPad.</p>
        </div>
      )}
    >
      <div className="absolute inset-0 overflow-y-auto px-4 py-4" style={{ touchAction: 'pan-y' }}>
        <div className="mx-auto flex min-h-full max-w-4xl flex-col gap-4">
          {phase !== 'setup' && q && (
            <div className="flex items-center justify-between font-fredoka text-lg">
              <span className="rounded-full bg-white/10 px-4 py-2">Question {Math.min(n + 1, total)} of {total}</span>
              <span className="rounded-full bg-white/10 px-4 py-2">{FACES[hot]} {players[hot]} in the hot seat</span>
            </div>
          )}
          <AnimatePresence mode="wait" initial={false}>
            {phase === 'setup' && (
              <motion.div key="setup" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col gap-4">
                <h2 className="text-center font-fredoka text-4xl">Who’s playing?</h2>
                <PlayerChips players={players} onChange={setPlayers} min={MIN_PLAYERS} max={MAX_PLAYERS} />
                <button disabled={players.length < MIN_PLAYERS} onClick={deal} className={BIG}>
                  {players.length < MIN_PLAYERS ? `Add ${MIN_PLAYERS - players.length} more` : `▶ Start with ${players.length} players`}
                </button>
              </motion.div>
            )}

            {phase === 'pass' && (
              <motion.div key={`pass-${n}`} initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}
                className="flex flex-1 flex-col items-center justify-center gap-6 rounded-[36px] border-2 border-fuchsia-400/60 bg-indigo-900/80 p-8 text-center">
                <div className="text-9xl" aria-hidden>{FACES[hot]}</div>
                <h2 className="font-fredoka text-5xl">Give the iPad to {players[hot]}</h2>
                <p className="font-nunito text-2xl text-violet-200">Everyone else: eyes closed!</p>
                <button onClick={() => { playClick(); setPhase('pick'); }} className={`${BIG} max-w-md`}>I’m {players[hot]}, ready!</button>
              </motion.div>
            )}

            {phase === 'pick' && q && (
              <motion.div key={`pick-${n}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col gap-4">
                <h2 className="text-center font-fredoka text-4xl">{players[hot]}, would you rather…</h2>
                <div className="relative grid flex-1 grid-rows-2 gap-4 landscape:grid-cols-2 landscape:grid-rows-1">
                  {(['a', 'b'] as const).map(p => (
                    <motion.button key={p} onClick={() => choose(p)} whileTap={{ scale: 0.97 }}
                      className={`flex min-h-[200px] flex-col items-center justify-center gap-4 rounded-[36px] bg-gradient-to-br p-6 shadow-xl ${SIDE[p]}`}>
                      <span className="text-8xl md:text-9xl" aria-hidden>{emoji(p)}</span>
                      <span className="text-balance text-center font-fredoka text-3xl leading-tight md:text-5xl">{text(p)}</span>
                    </motion.button>
                  ))}
                  <span className="pointer-events-none absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white font-fredoka text-3xl text-slate-900 shadow-xl">or</span>
                </div>
              </motion.div>
            )}

            {phase === 'guess' && q && (
              <motion.div key={`guess-${n}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col gap-4">
                <h2 className="text-center font-fredoka text-4xl">What did {players[hot]} pick?</h2>
                <p className="text-center font-nunito text-xl text-violet-200">Put the iPad in the middle. {players[hot]}, keep a straight face!</p>
                <div className="grid grid-cols-2 gap-4">
                  {(['a', 'b'] as const).map(p => (
                    <div key={p} className={`flex flex-col items-center gap-2 rounded-3xl bg-gradient-to-br p-4 ${SIDE[p]}`}>
                      <span className="text-6xl" aria-hidden>{emoji(p)}</span>
                      <span className="text-balance text-center font-fredoka text-2xl leading-tight">{text(p)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-1 flex-col justify-evenly gap-3">
                  {players.map((name, i) => i !== hot && (
                    <div key={name} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3" role="group" aria-label={`${name}’s guess`}>
                      {(['a', 'b'] as const).map(p => (
                        <button key={p} aria-pressed={guesses[i] === p} aria-label={`${name}: ${text(p)}`} onClick={() => guess(i, p)}
                          className={`min-h-[72px] rounded-2xl text-4xl transition ${p === 'b' ? 'order-3' : ''} ${guesses[i] === p ? `${SOLID[p]} ring-4 ring-white` : 'bg-white/10'}`}>{emoji(p)}</button>
                      ))}
                      <span className="order-2 min-w-[120px] text-center font-fredoka text-2xl">{FACES[i]} {name}</span>
                    </div>
                  ))}
                </div>
                <button disabled={!allGuessed(hot, guesses, players.length)} onClick={reveal} className={BIG}>
                  {allGuessed(hot, guesses, players.length) ? 'Show the answer!' : 'Everyone guesses first'}
                </button>
              </motion.div>
            )}

            {phase === 'reveal' && q && (
              <motion.div key={`rev-${n}`} initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col gap-4">
                <div className={`flex flex-1 flex-col items-center justify-center gap-4 rounded-[36px] bg-gradient-to-br p-6 text-center ${SIDE[secret]}`}>
                  <span className="font-fredoka text-2xl">{FACES[hot]} {players[hot]} would rather…</span>
                  <motion.span className="text-9xl" aria-hidden initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.15 }}>{emoji(secret)}</motion.span>
                  <span className="text-balance font-fredoka text-4xl leading-tight md:text-5xl">{text(secret)}</span>
                </div>
                <h2 className="text-center font-fredoka text-3xl">{says}</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {players.map((name, i) => i !== hot && (
                    <div key={name} className={`rounded-2xl p-3 text-center font-fredoka text-xl ${guesses[i] === secret ? 'bg-green-600' : 'bg-white/10'}`}>
                      {FACES[i]} {name}<div className="font-nunito text-base">{guesses[i] === secret ? 'Got it! +1' : 'Not this time'} · {end.points[i]} in all</div>
                    </div>
                  ))}
                </div>
                <button onClick={next} className={BIG}>{answers.length >= total ? 'See who knows best' : 'Next question'}</button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </GameShell>
  );
}
