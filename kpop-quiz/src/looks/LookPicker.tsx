// "🎨 Look" in the Grown-ups corner. Only finished looks are offered; with none, there is nothing to pick.
import { playClick } from '../utils/sounds';
import { LOOKS, setLook, useLookId } from './index';
import { LOOK_IDS } from './lookRules';
import type { LookId } from './lookRules';

const CLASSIC = { name: 'Classic', tagline: 'The arcade as it was', swatch: ['#312e81', '#d946ef', '#38bdf8'] };

export default function LookPicker() {
  const now = useLookId();
  const ready = LOOK_IDS.filter(id => LOOKS[id].ready || id === now);
  if (!ready.length) return null;
  const choices: (LookId | null)[] = [null, ...ready];
  return (
    <section className="rounded-3xl bg-white/10 p-5">
      <h2 className="font-fredoka text-2xl mb-1">🎨 Look</h2>
      <p className="font-nunito text-base text-violet-200 mb-3">How the welcome screen and the home page look on this device. The games and all progress stay the same.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="group" aria-label="Look">
        {choices.map(id => {
          const l = id ? LOOKS[id] : CLASSIC;
          return (
            <button key={id ?? 'classic'} aria-pressed={now === id} onClick={() => { playClick(); setLook(id); }}
              className={`min-h-[64px] rounded-2xl p-3 text-left flex items-center gap-3 border-2 ${now === id ? 'border-amber-300 bg-white/20' : 'border-transparent bg-white/10'}`}>
              <span className="flex shrink-0" aria-hidden>{l.swatch.map((c, i) => <span key={c} className={`w-7 h-7 rounded-full border-2 border-white/70 ${i ? '-ml-3' : ''}`} style={{ background: c }} />)}</span>
              <span className="min-w-0"><span className="block font-fredoka text-lg">{l.name}</span><span className="block font-nunito text-sm text-violet-200">{l.tagline}</span></span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
