// The welcome screen of Big Shapes: the name in huge letters, and everybody waiting for her under it.
// The name box, the secrets and DJ mode come from useWelcome().
import './skin.css';
import './shapes.css';
import { Suspense, lazy, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import ConfettiBurst from '../../components/ConfettiBurst';
import { useWelcome } from '../../components/home/useWelcome';
import type { Letter } from '../../components/home/useWelcome';
import { playNote } from '../../utils/sounds';
import { Bop, CloudCat, Pumpkin, Snowman } from './art/friends';
import { C, K, L, P, V, W, Y, box, dot, face, spark } from './art/bits';
import { screenClass, seasonNow, useScreen, useWatch } from './hooks';
// The live count loads separately (it brings the realtime client).
const OnlineCount = lazy(() => import('../../components/ui/OnlineCount'));

/** The facts and messages start with an emoji for the classic look; this look draws its own pictures. */
const words = (text: string) => text.replace(/^[^\p{L}\p{N}]+/u, '');

/** Somebody in the crowd: a tap makes them hop and sing their note. */
function Friend({ name, note, children }: { name: string; note: number; children: ReactNode }) {
  const [hops, setHops] = useState(0);
  return (
    <div className={`shp-friend is-${name} k-watch`} aria-hidden="true" onPointerDown={() => { playNote(note, .3); setHops(n => n + 1); }}>
      <div key={hops} className={hops ? 'is-hopping' : undefined}>{children}</div>
    </div>
  );
}
const shape = (children: ReactNode) => <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMax meet">{children}</svg>;

export default function ShapesWelcome() {
  const w = useWelcome();
  const screen = useScreen();
  const page = useRef<HTMLDivElement>(null);
  useWatch(page);
  const season = seasonNow();

  const letter = (l: Letter, onTap: () => void) => (
    <button type="button" aria-label={l} className={`shp-letter ${w.opening === l ? 'is-opening' : ''}`} onClick={onTap}>
      {l}
      {w.hint === l && <svg className="shp-hint" viewBox="0 0 100 100" aria-hidden="true">{spark(50, 50, 48, '#ff5a1f')}</svg>}
    </button>
  );

  return (
    <motion.div ref={page} className={`shapes-page shp-welcome ${screenClass(screen)} ${w.dj ? 'is-dj' : ''}`} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
      {w.huntrx && <ConfettiBurst count={50} durationMs={3000} />}
      <div className="shp-toasts" role="status">{w.toast && <p key={w.toast} className="shp-toast b-lime">{words(w.toast)}</p>}</div>

      <div className="shp-sheet">
        <section className="shp-title b-yellow" aria-label="Welcome">
          <h1>
            <span className="shp-word">{letter('F', () => w.openLetter('F'))}un </span>
            <span className="shp-word">{letter('Q', w.tapQ)}uest </span>
            <span className="shp-word">{letter('A', () => w.openLetter('A'))}rcade</span>
          </h1>
          <div className="shp-count"><Suspense fallback={null}><OnlineCount className="shp-online" /></Suspense></div>
          <div role="status">{w.fact && <p key={w.fact} className="shp-fact b-ink">{words(w.fact)}</p>}</div>

          <div className="shp-crowd">
            <Friend name="guest" note={392}>{season === 'winter' ? <Snowman /> : season === 'halloween' ? <Pumpkin /> : shape(<>{box(0, 20, 200, 230, 40, V)}{face(108, 88, 2, W)}</>)}</Friend>
            <Friend name="pill" note={440}>{shape(<>{box(30, 0, 140, 260, 70, P)}{face(100, 70, 1.500)}</>)}</Friend>
            <Friend name="peak" note={587}>{shape(<><path d="M100-20 200 220H0z" fill={L} />{face(100, 110, 1.250)}</>)}</Friend>
            <Friend name="cat" note={659}><CloudCat mood={w.dj ? 'happy' : 'awake'} /></Friend>
            <button type="button" className={`shp-joystick k-watch ${w.taps ? 'is-hopping' : ''}`} aria-label="Joystick" onClick={w.tapJoystick}><span key={w.taps}><Bop dj={w.dj} smile={w.taps > 0} /></span></button>
          </div>
          <div className="shp-dj" role="status">
            {w.dj ? <p className="b-ink">DJ mode is on!</p> : w.taps > 0 && w.taps < 5 ? <p className="b-ink">{5 - w.taps} more…</p> : null}
          </div>
        </section>

        <form className={`shp-form ${w.huntrx ? 'b-pink' : 'b-cobalt'}`} onSubmit={w.submit}>
          <label htmlFor="player-name">{w.huntrx ? 'Superstar mode unlocked!' : 'What’s your name?'}</label>
          <input id="player-name" type="text" value={w.name} onChange={e => w.setName(e.target.value)} placeholder="Type it here" autoComplete="off" autoCapitalize="words" enterKeyHint="go" required />
          <button type="submit" className={`shp-go ${w.huntrx ? 'b-ink' : 'b-yellow'}`}>{w.huntrx ? 'Enter Superstar Mode!' : 'Let’s play!'}</button>
        </form>

        <button type="button" className="shp-block shp-secret b-ink k-watch" onClick={w.secretHQ}>
          <strong>Secret HQ</strong>
          <span>Shh! Agents only.</span>
          <svg className="shp-art" viewBox="0 0 200 200" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
            <g className="k-up"><path d="M22 96h156l-22-62q-6-16-22-12l-34 10-34-10q-16-4-22 12z" fill={C} />{box(-6, 88, 212, 26, 13, C)}<path d="M40 66h120l8 24H32z" fill={Y} /></g>
            <g className="k-blink">{dot(66, 148, 25, W)}{dot(134, 148, 25, W)}<g className="k-eyes">{dot(66, 148, 12, K)}{dot(134, 148, 12, K)}</g></g>
          </svg>
        </button>
      </div>
    </motion.div>
  );
}
