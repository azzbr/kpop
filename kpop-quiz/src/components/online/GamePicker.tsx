// The host's part of the Friends Arena lobby: the chosen game with its options and START on top,
// then six good games to start with, then everything else in small groups.
import { useRef } from 'react';
import { motion } from 'framer-motion';
import type { GameId } from '../../online/useRoom';
import { playClick } from '../../utils/sounds';
import { GAME_OPTIONS } from './arenaOptions';
import { ARENA_GAMES, ARENA_GROUPS, arenaGame, playersText, topPicks } from './arenaGames';
import type { ArenaGameInfo } from './arenaGames';

interface Props {
  selected: GameId;
  onSelect: (id: GameId) => void;
  options: Record<string, string>;
  onOption: (key: string, value: string) => void;
  /** Everyone in the room. */
  players: number;
  canStart: (id: GameId) => boolean;
  onStart: () => void;
}

export default function GamePicker({ selected, onSelect, options, onOption, players, canStart, onStart }: Props) {
  const top = useRef<HTMLDivElement>(null);
  const game = arenaGame(selected)!;
  const ready = canStart(selected);
  const pick = (id: GameId) => {
    onSelect(id);
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    top.current?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  };
  const picks = topPicks(players);
  const need = (g: ArenaGameInfo) => (canStart(g.id) ? null : players < g.min ? `Needs ${g.min}+` : `Up to ${g.max}`);

  return (
    <div className="mb-6">
      <div ref={top} className="rounded-3xl p-5 border-2 border-amber-400 bg-amber-400/10 mb-6 scroll-mt-4" aria-label="Next game" role="group">
        <div className="flex items-start gap-4">
          <span className="text-5xl">{game.icon}</span>
          <div className="min-w-0">
            <h2 className="font-fredoka text-2xl">{game.title}</h2>
            <p className="font-nunito text-lg text-teal-100">{game.desc}</p>
            <p className="font-nunito text-base text-amber-200">{playersText(game)}{!ready && ` · you have ${players}`}</p>
          </div>
        </div>
        {(GAME_OPTIONS[selected] ?? []).map(grp => (
          <div key={grp.key} className="mt-4">
            <div className="font-fredoka text-base text-teal-200 mb-2">⚙️ {grp.label}:</div>
            <div className="flex flex-wrap gap-2">
              {grp.choices.map(ch => {
                const on = (options[grp.key] ?? grp.choices[0].value) === ch.value;
                return (
                  <button key={ch.value} aria-pressed={on} onClick={() => { playClick(); onOption(grp.key, ch.value); }}
                    className={`px-4 min-h-[44px] rounded-full font-fredoka text-base border-2 ${on ? 'bg-amber-400/25 border-amber-400 text-amber-100' : 'bg-white/5 border-white/15 text-teal-100'}`}>
                    {ch.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <motion.button whileTap={{ scale: ready ? 0.96 : 1 }} onClick={onStart} disabled={!ready}
          className={`w-full min-h-[60px] mt-5 rounded-full font-fredoka font-bold text-xl shadow-xl ${ready ? 'bg-gradient-to-r from-amber-400 to-pink-500' : 'bg-gray-500/50 text-gray-300 cursor-not-allowed'}`}>
          ⚡ START {game.title.toUpperCase()}! ⚡
        </motion.button>
      </div>

      <h2 className="font-fredoka text-2xl mb-3">⭐ Good to start with</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-7">
        {picks.map(id => {
          const g = arenaGame(id)!;
          return (
            <button key={id} onClick={() => pick(id)} aria-pressed={selected === id}
              className={`rounded-3xl p-4 border-2 text-left min-h-[112px] ${selected === id ? 'border-amber-400 bg-amber-400/15' : 'border-white/15 bg-white/10'}`}>
              <span className="text-4xl">{g.icon}</span>
              <span className="block font-fredoka text-xl leading-tight mt-1">{g.title}</span>
              <span className="block font-nunito text-base text-teal-200">{need(g) ?? playersText(g)}</span>
            </button>
          );
        })}
      </div>

      {ARENA_GROUPS.map(grp => (
        <section key={grp.id} aria-label={grp.title} className="mb-6">
          <div className="flex items-baseline gap-3 mb-2">
            <h2 className="font-fredoka text-xl">{grp.title}</h2>
            <span className="font-nunito text-base text-teal-200">{grp.note}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ARENA_GAMES.filter(g => g.group === grp.id && !picks.includes(g.id)).map(g => (
              <button key={g.id} onClick={() => pick(g.id)} aria-pressed={selected === g.id}
                className={`rounded-2xl px-3 py-2 border-2 flex items-center gap-3 text-left min-h-[60px] ${selected === g.id ? 'border-amber-400 bg-amber-400/15' : 'border-white/10 bg-white/5'} ${need(g) ? 'opacity-60' : ''}`}>
                <span className="text-3xl">{g.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-fredoka text-lg leading-tight">{g.title}{g.isNew && <span className="ml-2 rounded-full bg-fuchsia-500 px-2 py-0.5 text-xs align-middle">NEW</span>}</span>
                  <span className="block font-nunito text-base text-teal-200">{need(g) ?? playersText(g)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
