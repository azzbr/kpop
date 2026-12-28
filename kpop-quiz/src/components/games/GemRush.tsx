// ⏱️ Gem Match, 60 seconds (gameId sparkle_match): as many points as you can; the clock waits while
// gems are falling. The board and its rules: gems/GemBoard.tsx, gemMatchLogic.ts.
import { useCallback, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { createRng } from '../../games/engine/rng';
import { playTick } from '../../utils/sounds';
import { GAME_SECONDS, createBoard, play } from './gemMatchLogic';
import type { Pos, Step } from './gemMatchLogic';
import GemBoard from './gems/GemBoard';
import type { GemBoardApi } from './gems/GemBoard';

const SEED = new URLSearchParams(window.location.search).get('seed');
const fresh = () => createBoard(createRng(SEED ? Number(SEED) : Math.floor(Math.random() * 1e9)));

export default function GemRush({ modes, help }: { modes: ReactNode; help: ReactNode }) {
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState({ score: 0, left: GAME_SECONDS });
  const board = useRef(fresh());
  const api = useRef<GemBoardApi>(null);
  const game = useRef({ score: 0, ticks: GAME_SECONDS * 60, chain: 0, best: 0, blasts: 0 });
  const [over, setOver] = useState({ score: 0, chain: 0, blasts: 0 });
  const show = useCallback(() => setHud({ score: game.current.score, left: Math.ceil(game.current.ticks / 60) }), []);

  const start = () => {
    board.current = fresh();
    game.current = { score: 0, ticks: GAME_SECONDS * 60, chain: 0, best: 0, blasts: 0 };
    api.current?.deal();
    show();
    setRound(r => r + 1);
    setStatus('playing');
  };
  const onStep = (s: Step) => {
    if (s.type !== 'clear') return;
    const g = game.current;
    g.score += s.points; g.best = Math.max(g.best, s.chain); g.blasts += s.blasts.length;
    show();
  };
  const end = () => { const g = game.current; setOver({ score: g.score, chain: g.best, blasts: g.blasts }); setStatus('over'); };
  const onTick = (still: boolean) => {
    const g = game.current;
    if (!still || g.ticks <= 0) return;
    g.ticks--;
    if (g.ticks % 60 === 0) { show(); if (g.ticks <= 300 && g.ticks > 0) playTick(); }
    if (g.ticks === 0) end();
  };

  return (
    <GameShell
      swipeGame
      gameId="sparkle_match" title="Gem Match" icon="💎" xpScale={8}
      status={status} score={over.score} round={round} overTitle="Time's up!"
      overStats={[{ label: 'Longest chain', value: `${over.chain}` }, { label: 'Power gems used', value: `${over.blasts}` }]}
      startLabel="▶ Start the clock!"
      onStart={start} onPause={() => setStatus('paused')} onResume={() => setStatus('playing')}
      readyContent={<>{modes}<p className="font-nunito text-lg text-violet-100 mb-2">Score as much as you can in {GAME_SECONDS} seconds. The clock waits while gems are falling.</p>{help}</>}
    >
      <GemBoard api={api} board={board} playing={status === 'playing'} world={0}
        onSwap={(a: Pos, b: Pos) => (game.current.ticks > 0 ? play(board.current, a, b) : null)}
        onStep={onStep} onSettled={() => {}} onTick={onTick} onHidden={() => setStatus('paused')}>
        <div className="flex landscape:flex-col items-stretch gap-3 font-fredoka">
          <div className="flex-1 rounded-2xl bg-indigo-950/70 px-4 py-2"><div className="font-nunito text-base text-violet-200 leading-tight">Points</div><div className="text-4xl tabular-nums" data-testid="gem-score">{hud.score.toLocaleString()}</div></div>
          <div className={`rounded-2xl px-5 py-2 text-center ${hud.left <= 10 ? 'bg-rose-600' : 'bg-indigo-950/70'}`} role="timer" aria-label={`${hud.left} seconds left`}><div className="font-nunito text-base text-violet-100 leading-tight">Seconds</div><div className="text-4xl tabular-nums">{hud.left}</div></div>
        </div>
        <div className="mt-3 h-3 rounded-full bg-indigo-950/70 overflow-hidden"><div className={`h-full rounded-full ${hud.left <= 10 ? 'bg-rose-400' : 'bg-emerald-400'}`} style={{ width: `${(hud.left / GAME_SECONDS) * 100}%` }} /></div>
      </GemBoard>
    </GameShell>
  );
}
