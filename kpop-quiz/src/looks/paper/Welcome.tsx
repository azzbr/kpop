// Paper Town's welcome screen: the town at the foot of the hills, and Bop with a card for her name.
// All behaviour (the name, the seven secrets) comes from useWelcome().
import { Suspense, lazy, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './skin.css';
import './page.css';
import './welcome.css';
import ConfettiBurst from '../../components/ConfettiBurst';
import { useWelcome } from '../../components/home/useWelcome';
import type { Letter } from '../../components/home/useWelcome';
import { activeEvent } from '../../events/events';
import { localDateKey } from '../../utils/dates';
import { playPop } from '../../utils/sounds';
import Bop from './art/Bop';
import CloudCat from './art/CloudCat';
import Icon from './art/Icon';
import { Cut, Pen } from './art/kit';
import { P, dot, star } from './art/shapes';
import { WIDE, useAlive, useHop, useMedia } from './parts/alive';
import Scenery from './parts/Scenery';
import { plain } from './parts/words';

const OnlineCount = lazy(() => import('../../components/ui/OnlineCount'));
const WORDS = ['Fun', 'Quest', 'Arcade'];

export default function PaperWelcome() {
  const w = useWelcome();
  const root = useRef<HTMLElement>(null);
  useAlive(root);
  const wide = useMedia(WIDE);
  const cat = useHop(['Meow!', 'I’m a cloud. And a cat!', 'Purr…']);
  const bop = useHop(['']);
  const snow = activeEvent(localDateKey())?.themeClass === 'winter';
  const secret: Record<Letter, () => void> = { F: () => w.openLetter('F'), Q: w.tapQ, A: () => w.openLetter('A') };

  return (
    <motion.main ref={root} className={`pt pt-welcome pt-fresh${w.dj ? ' pt-dj' : ''}${w.huntrx ? ' pt-star-mode' : ''}`}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
      {w.huntrx && <ConfettiBurst count={50} durationMs={3000} />}
      <svg className="pt-big-sun" viewBox="0 0 240 240" aria-hidden="true" focusable="false"><g className="pt-pop pt-pop-1"><Cut d={star(120, 116, 112, 0.84, 16)} f={P.honey} z={6} /><Cut d={dot(120, 116, 78)} f={P.mustard} z={3} /></g></svg>
      <svg className="pt-cloud-1" viewBox="0 0 220 90" aria-hidden="true" focusable="false"><Cut d="M12 80q-10-42 42-38 18-38 62-20 46-16 54 24 38 2 36 34z" f={P.cloud} z={5} /></svg>
      <svg className="pt-cloud-2" viewBox="0 0 220 90" aria-hidden="true" focusable="false"><Cut d="M12 80q-10-42 42-38 18-38 62-20 46-16 54 24 38 2 36 34z" f={P.cloud} z={5} /></svg>
      <Scenery snow={snow} />

      <div className="pt-welcome-in">
        <h1 className="pt-letters">
          <span className="sr-only">Fun Quest Arcade</span>
          {WORDS.map(word => (
            <span key={word} className="pt-word">
              {[...word].map((l, i) => i > 0 ? <span key={i} className="pt-piece" aria-hidden="true">{l}</span> : (
                <button key={i} type="button" aria-label={l} className={`pt-piece${w.opening === l ? ' pt-opening' : ''}`} onClick={secret[l as Letter]}>
                  {l}
                  {w.hint === l && <svg className="pt-twinkle" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d={star(20, 20, 18, 0.34, 4)} fill="#fff" stroke={P.gold} strokeWidth="2.500" /></svg>}
                </button>
              ))}
            </span>
          ))}
        </h1>
        <p className="pt-slogan">Games, puzzles and silly party fun</p>

        <div className="pt-meet">
          <div className="pt-bopbox">
            <button type="button" aria-label="Joystick" className="pt-big-bop" onClick={() => { bop.hop(); w.tapJoystick(); }}>
              <svg viewBox="0 0 250 330" aria-hidden="true" focusable="false"><g className={`pt-char${bop.hopping ? ' pt-hop' : ''}${w.dj ? ' pt-dance' : ''}`}><Bop pose={w.dj ? 'cheer' : wide ? 'wave' : 'hold'} dj={w.dj} /></g></svg>
            </button>
            {w.taps > 0 && !w.dj && <p className="pt-say" role="status">{5 - w.taps} more…</p>}
            {w.dj && (
              <>
                <p className="pt-say pt-say-dj" role="status">DJ mode!</p>
                <svg className="pt-notes-air" viewBox="0 0 420 200" aria-hidden="true" focusable="false">{[[30, 120, P.violet], [372, 90, P.red], [70, 40, P.teal], [330, 160, P.gold]].map(([x, y, f], i) => <g key={i} className="pt-note-air" style={{ animationDelay: `${i * 0.18}s` }}><Cut d={dot(+x, +y, 11, 9)} f={f as string} /><Pen d={`M${+x + 9} ${y}v-38q14 3 16 16`} f={f as string} w={6} /></g>)}</svg>
              </>
            )}
          </div>

          <form className="pt-namecard" onSubmit={w.submit}>
            <label htmlFor="player-name">{w.huntrx ? 'Superstar mode!' : 'What’s your player name?'}</label>
            <input id="player-name" type="text" value={w.name} onChange={e => w.setName(e.target.value)} placeholder="Write it here" maxLength={40} autoComplete="off" required />
            {w.huntrx && <p className="pt-star-line">Tap the button to open the HUNTR/X secret.</p>}
            <button type="submit" className="pt-play" disabled={!w.name.trim()}>{w.huntrx ? 'Enter superstar mode' : 'Let’s play!'}</button>
          </form>
        </div>
        <div className="pt-count"><Suspense fallback={null}><OnlineCount /></Suspense></div>
      </div>

      <div className="pt-catbox">
        <button type="button" aria-label="The cloud cat" className="pt-big-cat" onClick={() => { playPop(); cat.hop(); }}>
          <svg viewBox="0 0 230 210" aria-hidden="true" focusable="false"><g className={`pt-char${cat.hopping ? ' pt-hop' : ''}`}><CloudCat /></g></svg>
        </button>
        {(w.fact || cat.line) && <p className="pt-say pt-say-cat" role="status" key={w.fact ?? cat.line}>{w.fact ? plain(w.fact) : cat.line}</p>}
      </div>

      <button type="button" className="pt-hatch" onClick={w.secretHQ}><Icon name="spy" size={40} />Secret HQ</button>

      <AnimatePresence>
        {w.toast && <motion.p className="pt-toast" role="status" initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{plain(w.toast)}</motion.p>}
      </AnimatePresence>
    </motion.main>
  );
}
