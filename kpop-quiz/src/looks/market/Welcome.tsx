// The welcome screen: the gate of the Night Market. Behind it the street is lit; the doors swing open once
// there is a name on the ticket. Bop keeps the gate (five taps: DJ mode), and three letters of the neon
// sign are doors of their own (useWelcome.ts).
import { Suspense, lazy, useRef } from 'react';
import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './skin.css';
import './market.css';
import './welcome.css';
import ConfettiBurst from '../../components/ConfettiBurst';
import { useWelcome } from '../../components/home/useWelcome';
import type { Letter } from '../../components/home/useWelcome';
import Bop from './art/Bop';
import Defs from './art/Defs';
import { LanternString } from './art/Lantern';
import { DOOR, GATE_POSTS, GATE_STREET } from './art/gate';
import { GlassIcon, StarIcon } from './art/icons';
import { useBlink, useMoment } from './art/look';
import { cloudCat } from './art/pets';
import { PAGE_TILES } from './parts/blocks';

const OnlineCount = lazy(() => import('../../components/ui/OnlineCount'));
/** The shared texts start with an emoji; this look draws its own pictures. */
const plain = (s: string) => s.replace(/^\P{L}+/u, '');

export default function Welcome() {
  const w = useWelcome();
  const cat = useMoment(5000);
  const root = useRef<HTMLDivElement>(null);
  useBlink(root);
  const open = !!w.name.trim();

  const letter = (l: Letter, onTap: () => void) => (
    <button type="button" aria-label={l} onClick={onTap} className={`nm-letter ${w.opening === l ? 'nm-letter-on' : ''}`}>
      {l}{w.hint === l && <svg aria-hidden viewBox="-14 -14 28 28" className="nm-hint"><path d="M0-12Q1.500-1.500 12 0 1.500 1.500 0 12-1.500 1.500-12 0-1.500-1.500 0-12z" fill="#fff" /></svg>}
    </button>
  );

  return (
    // She walks in through the gate: the page zooms inside a box that cuts it off at the screen's edge.
    // (Anything that sticks out sideways, even for a moment, makes iPad Safari resize the page.)
    <motion.div className="nm-threshold" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.32 }}>
    <motion.div ref={root} className={`nm nm-welcome ${w.dj ? 'nm-dj' : ''} ${w.huntrx ? 'nm-super' : ''}`} style={PAGE_TILES}
      animate={{ scale: 1 }} exit={{ scale: 1.12 }} transition={{ duration: 0.32 }}>
      <Defs />
      <div className="nm-sky" aria-hidden />
      <div className="nm-floor" aria-hidden />
      {w.huntrx && <ConfettiBurst count={50} durationMs={3000} />}
      {w.dj && <div className="nm-disco" aria-hidden><i /><i /><i /></div>}
      <LanternString className="nm-string-gate" from={0.02} to={0.02} sag={0.4} lanterns={[
        { at: 0.07, colour: 'gold' }, { at: 0.24, colour: 'pink', shape: 'tall', only: 'land' }, { at: 0.5, colour: 'coral', only: 'land' }, { at: 0.76, colour: 'gold', shape: 'tall', only: 'land' }, { at: 0.93, colour: 'mint' },
      ]} />

      <AnimatePresence>
        {w.toast && <motion.div key="toast" role="status" className="nm-toast" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}><StarIcon />{plain(w.toast)}</motion.div>}
      </AnimatePresence>

      <div className="nm-entry">
        <div className="nm-gate">
          <div className="nm-gate-view" aria-hidden>
            <svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMax slice" dangerouslySetInnerHTML={{ __html: GATE_STREET }} />
            <div className={`nm-doors ${open ? 'nm-doors-open' : ''}`}>
              <svg viewBox="0 0 290 220" preserveAspectRatio="none" dangerouslySetInnerHTML={{ __html: DOOR }} />
              <svg viewBox="0 0 290 220" preserveAspectRatio="none" dangerouslySetInnerHTML={{ __html: DOOR }} />
            </div>
          </div>
          <svg className="nm-gate-posts" aria-hidden viewBox="0 0 720 480" preserveAspectRatio="none" dangerouslySetInnerHTML={{ __html: GATE_POSTS }} />

          <h1 className="nm-marquee" aria-label="Fun Quest Arcade">
            <span className="nm-line1">{letter('F', () => w.openLetter('F'))}<span aria-hidden>un</span><span className="nm-gap" />{letter('Q', w.tapQ)}<span aria-hidden>uest</span></span>
            <span className="nm-line2">{letter('A', () => w.openLetter('A'))}<span aria-hidden>rcade</span></span>
          </h1>

          <button type="button" className="nm-bop nm-gatekeeper" aria-label="Joystick" onClick={w.tapJoystick}>
            <span key={w.taps} className={w.taps > 0 && !w.dj ? 'nm-hop' : ''}><Bop mood={w.dj ? 'dj' : w.huntrx ? 'wow' : 'happy'} /></span>
          </button>
          <button type="button" className="nm-gate-cat" aria-label={cat.on ? 'Pat the cloud cat' : 'Wake the cloud cat up'} onClick={cat.start}>
            <svg aria-hidden viewBox="0 0 170 150" key={cat.key} className={cat.on ? 'nm-pet-hop' : ''} dangerouslySetInnerHTML={{ __html: `<g class="nm-pet-up">${cloudCat(cat.on || w.dj)}</g>` }} />
          </button>
          <AnimatePresence>
            {w.fact && <motion.p key={w.fact} role="status" className="nm-fact" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>{plain(w.fact)}</motion.p>}
            {!w.fact && w.taps > 0 && !w.dj && <motion.p key="more" className="nm-fact" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{5 - w.taps} more…</motion.p>}
            {!w.fact && w.dj && <motion.p key="dj" role="status" className="nm-fact" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>DJ mode! Everybody dance!</motion.p>}
          </AnimatePresence>
        </div>

        <form className="nm-booth" onSubmit={w.submit} style={{ '--i': 0 } as CSSProperties}>
          <span className="nm-awning" aria-hidden />
          <p className="nm-booth-lead">Games, puzzles and party fun. Every stall is a game!</p>
          <label htmlFor="player-name">{w.huntrx ? 'Superstar mode unlocked!' : 'What’s your name?'}</label>
          <input id="player-name" type="text" required value={w.name} onChange={e => w.setName(e.target.value)} placeholder="Write it on your ticket" autoComplete="off" enterKeyHint="go" />
          {w.huntrx && <p className="nm-super-line">Tap the button to unlock the HUNTR/X secret!</p>}
          <button type="submit" className="nm-play" disabled={!open}>{w.huntrx ? 'Enter superstar mode' : open ? 'Come in!' : 'Open the gate'}</button>
        </form>
      </div>

      <div className="nm-gate-foot">
        <button type="button" className="nm-hq" onClick={w.secretHQ}><GlassIcon />Secret HQ</button>
        <div className="nm-count"><Suspense fallback={null}><OnlineCount /></Suspense></div>
      </div>
    </motion.div>
    </motion.div>
  );
}
