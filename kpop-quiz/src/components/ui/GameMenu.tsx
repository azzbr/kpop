// One tile, several games: the menu behind Quiz Arena and Duels (Chess Academy has its own).
// Each game is still its own GameShell with its own gameId; its Back returns here.
import type { ReactNode } from 'react';
import ScreenFrame from './ScreenFrame';
import { useGameStore } from '../../store';
import { playClick } from '../../utils/sounds';
import { MASTERY, starsFor, starString } from '../../data/mastery';

export interface MenuRoom<T extends string> {
  id: T;
  icon: string;
  title: string;
  text: string;
  /** Tailwind gradient stops, e.g. "from-sky-500/40 to-indigo-600/40". */
  colour: string;
  /** Shows this score's stars and best. */
  scoreKey?: string;
  best?: (n: number) => string;
}

export default function GameMenu<T extends string>({ title, icon, intro, rooms, onPick, children }: {
  title: string; icon: string; intro: string; rooms: MenuRoom<T>[]; onPick: (id: T) => void; children?: ReactNode;
}) {
  const highScores = useGameStore(s => s.highScores);
  return (
    <ScreenFrame title={title} icon={icon}>
      <p className="font-nunito text-lg text-violet-100 text-center mb-4">{intro}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {rooms.map(r => {
          const best = r.scoreKey ? highScores[r.scoreKey] ?? 0 : 0;
          const stars = r.scoreKey && r.scoreKey in MASTERY ? starsFor(r.scoreKey, best) : null;
          return (
            <button key={r.id} onClick={() => { playClick(); onPick(r.id); }}
              className={`fq-room min-h-[132px] rounded-3xl p-5 text-left bg-gradient-to-br ${r.colour} border border-white/15 flex items-center gap-4`}>
              <span className="shrink-0 text-6xl">{r.icon}</span>
              <span className="min-w-0">
                <h2 className="font-fredoka text-2xl leading-tight">{r.title}</h2>
                <span className="block font-nunito text-base text-violet-100">{r.text}</span>
                {(stars !== null || best > 0) && (
                  <span className="block font-nunito text-sm text-yellow-200 mt-1">
                    {stars !== null && <span aria-label={`${stars} of 3 stars`}>{starString(stars)}</span>}
                    {best > 0 && <span className="ml-2">🏅 {r.best ? r.best(best) : best.toLocaleString()}</span>}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {children}
    </ScreenFrame>
  );
}
