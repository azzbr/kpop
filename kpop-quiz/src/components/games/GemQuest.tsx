// 🗺️ Gem Match's levels (gameId gem_quest): reach the goals before the moves run out. Levels:
// data/gemLevels.ts · goals and stars: gemQuestLogic.ts · board: gems/GemBoard.tsx.
import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { createRng } from '../../games/engine/rng';
import { useGameStore } from '../../store';
import { playClick } from '../../utils/sounds';
import { GEM_LEVELS, GEM_WORLDS } from '../../data/gemLevels';
import type { GemLevel } from '../../data/gemLevels';
import { countStep, helpMoves, isUnlocked, isWon, movesForStars, nextLevel, pretendMove, questMove, questScore, starsFor, startQuest } from './gemQuestLogic';
import type { Goal, Quest } from './gemQuestLogic';
import GemBoard from './gems/GemBoard';
import type { GemBoardApi } from './gems/GemBoard';
import { gemIcon } from './gems/gemArt';
import type { Step } from './gemMatchLogic';

const SEED = new URLSearchParams(window.location.search).get('seed');
const STARS_KEY = 'gem_stars', TRIES_KEY = 'gem_tries';
type Record_ = Record<string, number>;
const read = (key: string): Record_ => { try { const v = JSON.parse(localStorage.getItem(key) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
const write = (key: string, v: Record_) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } };
const firstOpen = (stars: Record_) => GEM_LEVELS.find((l, i) => isUnlocked(i, stars) && !stars[l.id]) ?? GEM_LEVELS[GEM_LEVELS.length - 1];
const make = (level: GemLevel, failed: number): Quest => startQuest(level, createRng(SEED ? Number(SEED) : Math.floor(Math.random() * 1e9)), failed);
const NAMES: Record<Goal['kind'], string> = { ruby: 'ruby gems', amber: 'amber gems', topaz: 'topaz gems', emerald: 'emerald gems', sapphire: 'sapphire gems', amethyst: 'amethyst gems', frost: 'frost', key: 'keys' };
const picture = (g: Goal) => gemIcon(g.kind === 'frost' ? 'frost2' : g.kind);

export default function GemQuest({ modes, help }: { modes: ReactNode; help: ReactNode }) {
  const [stars, setStars] = useState<Record_>(() => read(STARS_KEY));
  const [level, setLevel] = useState<GemLevel>(() => firstOpen(read(STARS_KEY)));
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const quest = useRef<Quest>(make(level, 0));
  // The goals as shown: they count up when a step is on the screen, not when it is worked out.
  const shown = useRef<Goal[]>(quest.current.goals);
  const [hud, setHud] = useState({ moves: quest.current.moves, goals: quest.current.goals.map(g => ({ ...g })) });
  const board = useRef(quest.current.board);
  const api = useRef<GemBoardApi>(null);
  const [over, setOver] = useState({ score: 0, stars: 0, left: 0 });
  const show = () => setHud({ moves: quest.current.moves, goals: shown.current.map(g => ({ ...g })) });

  const begin = (l: GemLevel) => {
    setLevel(l);
    quest.current = make(l, read(TRIES_KEY)[l.id] ?? 0);
    shown.current = quest.current.goals;
    board.current = quest.current.board;
    api.current?.deal();
    show();
    setRound(r => r + 1);
    setStatus('playing');
  };

  const onStep = (s: Step) => { countStep(shown.current, s); show(); };
  const onSettled = () => {
    const q = quest.current;
    if (status !== 'playing') return;
    if (isWon(q)) {
      const won = starsFor(q.level, q.moves), all = read(STARS_KEY), tries = read(TRIES_KEY);
      all[q.level.id] = Math.max(all[q.level.id] ?? 0, won);
      write(STARS_KEY, all); setStars(all);
      delete tries[q.level.id]; write(TRIES_KEY, tries);
      setOver({ score: questScore(q.level, won), stars: won, left: q.moves });
      setStatus('over');
    } else if (q.moves <= 0) {
      const tries = read(TRIES_KEY);
      tries[q.level.id] = (tries[q.level.id] ?? 0) + 1; write(TRIES_KEY, tries);
      setOver({ score: 0, stars: 0, left: 0 });
      setStatus('over');
    }
  };

  const won = over.stars > 0, next = nextLevel(level.id), world = GEM_WORLDS[level.world - 1];
  const more = helpMoves(read(TRIES_KEY)[level.id] ?? 0);
  const total = GEM_LEVELS.reduce((n, l) => n + (stars[l.id] ?? 0), 0);

  return (
    <GameShell
      swipeGame
      gameId="gem_quest" title="Gem Match" icon="💎" xpScale={15} celebrateEnd={won}
      status={status} score={over.score} round={round}
      overTitle={won ? `Level ${level.world}-${level.n} done! ${'⭐'.repeat(over.stars)}` : 'Out of moves. So close!'}
      overStats={won ? [{ label: 'Moves left', value: `${over.left}` }, { label: 'Level stars', value: `${over.stars} of 3` }] : undefined}
      startLabel={`▶ Play level ${level.world}-${level.n}`}
      againLabel={won ? (next ? `▶ Next level ${next.world}-${next.n}` : '🔁 Play again') : `🔁 Try again${more ? ` with ${more} more moves` : ''}`}
      overExtra={won && over.stars < 3
        ? <button onClick={() => { playClick(); begin(level); }} className="w-full min-h-[48px] rounded-full bg-amber-500 text-stone-900 font-fredoka text-lg mb-3">Try for 3 stars: finish with {movesForStars(level, 3)} moves left</button>
        : undefined}
      onStart={() => begin(status === 'over' && won && next ? next : level)}
      onBack={() => { if (status === 'ready') useGameStore.getState().setGameState('game_mode'); else setStatus('ready'); }} leaveLabel="🗺️ Level map"
      onPause={() => setStatus('paused')} onResume={() => setStatus('playing')}
      readyContent={<>{modes}<LevelMap stars={stars} total={total} selected={level.id} onPick={l => { playClick(); setLevel(l); }} />{help}</>}
    >
      <GemBoard api={api} board={board} playing={status === 'playing'} world={level.world}
        onSwap={(a, b) => { const steps = questMove(quest.current, a, b); if (steps) show(); return steps; }}
        onStep={onStep} onSettled={onSettled} onHidden={() => setStatus('paused')}
        hint={moves => pretendMove(quest.current, moves, Math.random, 60)}>
        <div className="flex landscape:flex-col items-stretch gap-3 font-fredoka">
          <div className={`rounded-2xl px-5 py-2 text-center ${hud.moves <= 3 ? 'bg-rose-600' : 'bg-indigo-950/70'}`} role="status" aria-label={`${hud.moves} moves left`}>
            <div className="font-nunito text-base text-violet-100 leading-tight">Moves</div><div className="text-4xl tabular-nums" data-testid="gem-moves">{hud.moves}</div>
          </div>
          <div className="flex-1 rounded-2xl bg-indigo-950/70 px-3 py-2 flex flex-wrap landscape:flex-col items-center landscape:items-start justify-center gap-x-4 gap-y-1">
            {hud.goals.map(g => {
              const left = g.need - g.have;
              return (
                <span key={g.kind} className={`flex items-center gap-1.5 text-2xl md:text-3xl tabular-nums ${left ? '' : 'text-emerald-300'}`} role="img" aria-label={left ? `${left} ${NAMES[g.kind]} to go` : `${NAMES[g.kind]}: done`} data-goal={g.kind}>
                  <img src={picture(g)} alt="" width={96} height={96} className="w-11 h-11 md:w-12 md:h-12" draggable={false} />{left || '✓'}
                </span>
              );
            })}
          </div>
        </div>
        <div className="mt-2 text-center landscape:text-left font-nunito text-lg text-white/90 drop-shadow">{world.name} · Level {level.world}-{level.n}</div>
      </GemBoard>
    </GameShell>
  );
}

function LevelMap({ stars, total, selected, onPick }: { stars: Record_; total: number; selected: string; onPick: (l: GemLevel) => void }) {
  // Open the map where she is, not at the first cave.
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current, at = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && at) el.scrollTop += at.getBoundingClientRect().top - el.getBoundingClientRect().top - el.clientHeight / 2;
  }, []);
  return (
    <div ref={box} className="text-left space-y-3 max-h-[32vh] sm:max-h-[46vh] landscape:max-h-[34vh] overflow-y-auto pr-1 mb-2">
      <p className="font-nunito text-lg text-violet-100 text-center">⭐ {total} of {GEM_LEVELS.length * 3}</p>
      {GEM_WORLDS.map(w => (
        <div key={w.world} className="rounded-2xl bg-white/5 p-2">
          <div className="font-fredoka text-lg mb-1 flex items-center gap-2">
            <img src={gemIcon(w.world === 1 ? 'amethyst' : w.world === 2 ? 'frost2' : 'key')} alt="" className="w-7 h-7" />{w.name} <span className="font-nunito text-base text-violet-200">{w.intro}</span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {GEM_LEVELS.filter(l => l.world === w.world).map(l => {
              const open = isUnlocked(GEM_LEVELS.indexOf(l), stars), got = stars[l.id] ?? 0;
              return (
                <button key={l.id} disabled={!open} onClick={() => onPick(l)} aria-pressed={l.id === selected}
                  aria-label={`Level ${l.world}-${l.n}${open ? `, ${got} of 3 stars` : ' (locked)'}`}
                  className={`min-h-[52px] rounded-xl font-fredoka text-lg leading-tight disabled:opacity-40 ${l.id === selected ? 'bg-fuchsia-500' : 'bg-white/10'}`}>
                  <span className="block">{open ? l.n : '🔒'}</span>
                  {open && <span className="block text-xs leading-none">{'★'.repeat(got)}<span className="opacity-40">{'★'.repeat(3 - got)}</span></span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
