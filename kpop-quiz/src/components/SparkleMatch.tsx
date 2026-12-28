// 💎 The Gem Match tile (screen sparkle_match): thirty levels with goals, or 60 seconds for points.
// The choice is remembered.
import { useState } from 'react';
import { playClick } from '../utils/sounds';
import GemQuest from './games/GemQuest';
import GemRush from './games/GemRush';
import { gemIcon } from './games/gems/gemArt';

type Mode = 'levels' | 'rush';
const MODE_KEY = 'gem_mode';
const saved = (): Mode => { try { return localStorage.getItem(MODE_KEY) === 'rush' ? 'rush' : 'levels'; } catch { return 'levels'; } };

export default function SparkleMatch() {
  const [mode, setMode] = useState<Mode>(saved);
  const pick = (m: Mode) => { playClick(); setMode(m); try { localStorage.setItem(MODE_KEY, m); } catch { /* private mode */ } };
  const modes = (
    <div className="grid grid-cols-2 gap-2 mb-3" role="group" aria-label="Way to play">
      {([['levels', '🗺️ Levels'], ['rush', '⏱️ 60 seconds']] as const).map(([m, label]) => (
        <button key={m} onClick={() => pick(m)} aria-pressed={mode === m}
          className={`min-h-[48px] rounded-xl font-fredoka text-lg ${mode === m ? 'bg-yellow-300 text-indigo-950' : 'bg-white/10'}`}>{label}</button>
      ))}
    </div>
  );
  const help = (
    <ul className="font-nunito text-base text-violet-100 text-left space-y-1">
      {([['amber', 'beam', 'Line of 4: clears a row and a column'], ['emerald', 'burst', 'Corner of 5: a big burst'], ['rainbow', null, 'Line of 5: swap it to clear a colour']] as const).map(([gem, power, text]) => (
        <li key={text} className="flex items-center gap-2">
          <span className="relative w-9 h-9 shrink-0"><img src={gemIcon(gem)} alt="" className="absolute inset-0 w-full h-full" />{power && <img src={gemIcon(power)} alt="" className="absolute inset-0 w-full h-full" />}</span>{text}
        </li>
      ))}
    </ul>
  );
  return mode === 'rush' ? <GemRush modes={modes} help={help} /> : <GemQuest modes={modes} help={help} />;
}
