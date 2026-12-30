// The front door of the islands. Somebody new picks a hero, who drops onto the raft, and a name.
// Somebody who has been here before taps once. A friend's room (a link, a scan or four letters) is the
// same page with another button. The name box and the seven secrets come from useWelcome().
import './skin.css';
import './islands.css';
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { motion } from 'framer-motion';
import ConfettiBurst from '../../components/ConfettiBurst';
import OnScreenKeyboard from '../../components/ui/OnScreenKeyboard';
import { useWelcome } from '../../components/home/useWelcome';
import type { Letter } from '../../components/home/useWelcome';
import { asCode } from '../../online/invite';
import { useGameStore } from '../../store';
import { playClick, playNote, playPop, playUnlock } from '../../utils/sounds';
import Flat from './Flat';
import { useFrame } from './frame';
import { theWorld, useLive, useWorld } from './host';
import { Back, Dice, Friends, Hat, Play, Stick } from './icons';
import { ANIMALS, ANIMAL_NAMES, COATS, coatOf, funName, setMe, useMe } from './me';
// The live count loads separately (it brings the realtime client).
const OnlineCount = lazy(() => import('../../components/ui/OnlineCount'));

const words = (text: string) => text.replace(/^[^\p{L}\p{N}]+/u, '');
const nth = (i: number, more?: CSSProperties) => ({ '--i': i, ...more }) as CSSProperties;
const NOTES = [392, 440, 494, 587, 659, 784];

export default function IslandsWelcome() {
  const w = useWelcome(), frame = useFrame(), me = useMe(), live = useLive();
  const known = useGameStore(s => s.userName), [picking, setPicking] = useState(!known), [codeOpen, setCodeOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null), [nudge, setNudge] = useState(0);
  useWorld(frame, 'door');

  // DJ mode: everybody dances.
  useEffect(() => { if (!w.dj) return; const t = window.setInterval(() => theWorld()?.cheer(), 520); return () => window.clearInterval(t); }, [w.dj]);
  const lean = (e: PointerEvent) => theWorld()?.lean((e.clientX / frame.w) * 2 - 1, (e.clientY / frame.h) * 2 - 1);
  const enter = (code: string) => {
    w.joinRoom(code); setCodeOpen(false); playUnlock();
    // Somebody we know goes straight in; somebody new picks a name first.
    if (w.name.trim()) window.setTimeout(() => form.current?.requestSubmit(), 60); else { setPicking(true); setNudge(n => n + 1); }
  };

  let n = 0;
  const word = (first: Letter, rest: string, tap: () => void) => (
    <span className="isl-word">
      <button type="button" aria-label={first} className={`isl-l ${w.opening === first ? 'is-opening' : ''} ${w.hint === first ? 'is-hint' : ''}`} style={nth(n++)} onClick={tap}>{first}</button>
      <span aria-hidden="true">{[...rest].map((c, k) => <i key={k} className="isl-l" style={nth(n++)}>{c}</i>)}</span><span className="isl-hide">{rest} </span>
    </span>
  );

  return (
    <motion.div className={`isl-page isl-door is-${frame.shape} ${picking ? 'is-picking' : ''} ${w.dj ? 'is-dj' : ''}`} data-coat={me.coat} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} onPointerMove={lean}>
      <Flat frame={frame} where="door" live={live} />
      <div className="isl-under" inert={codeOpen}>
      {w.huntrx && <ConfettiBurst count={50} durationMs={3000} />}
      {w.dj && <div className="isl-disco" aria-hidden="true" />}
      <div className="isl-toasts" role="status">{w.toast && <p key={w.toast} className="isl-toast">{words(w.toast)}</p>}{w.dj && <p className="isl-toast">DJ mode is on!</p>}{!w.dj && w.taps > 0 && w.taps < 5 && <p className="isl-toast is-small">{5 - w.taps} more…</p>}</div>

      <header className="isl-logo">
        <h1>{word('F', 'un', () => w.openLetter('F'))} {word('Q', 'uest', w.tapQ)} {word('A', 'rcade', () => w.openLetter('A'))}</h1>
        <button type="button" className="isl-joystick" aria-label="Joystick" onClick={w.tapJoystick}><span key={w.taps} className={w.taps ? 'is-tapped' : ''}><Stick /></span></button>
      </header>

      <button type="button" className="isl-poke" aria-label="Say hello to your hero" style={{ left: frame.door.x, top: frame.door.y, width: frame.door.w, height: frame.door.h }} onClick={() => { playNote(NOTES[ANIMALS.indexOf(me.who)], 0.3); theWorld()?.cheer(); }} />
      <div className="isl-says" role="status" style={{ left: frame.door.x + frame.door.w / 2, top: frame.door.y }}>{w.fact && <p key={w.fact}>{words(w.fact)}</p>}</div>

      <form ref={form} className="isl-gate" onSubmit={w.submit}>
        {w.room && <p className="isl-ticket"><span>Room <b>{w.room}</b> is waiting for you</span><button type="button" aria-label="Don’t join this room" onClick={() => { playClick(); w.joinRoom(null); }}>×</button></p>}
        {picking && (
          <>
            <h2>Who are you today?</h2>
            <div className="isl-heroes" role="group" aria-label="Your hero">
              {ANIMALS.map((a, i) => <button key={a} type="button" aria-label={ANIMAL_NAMES[a]} aria-pressed={me.who === a} style={nth(i)} onClick={() => { playNote(NOTES[i], 0.25); setMe({ who: a }); }}><img src={`/models/ludo/faces/${a}-${coatOf(me.coat).face}.webp`} alt="" width={88} height={88} /></button>)}
            </div>
            <div className="isl-coats" role="group" aria-label="Your colour">
              {COATS.map(c => <button key={c.id} type="button" aria-label={c.name} aria-pressed={me.coat === c.id} style={{ ['--c' as string]: c.color }} onClick={() => { playPop(); setMe({ coat: c.id }); }}><i /></button>)}
            </div>
          </>
        )}
        <div key={nudge} className={`isl-name ${nudge ? 'is-nudged' : ''}`}>
          <label htmlFor="player-name">{w.huntrx ? 'Superstar mode unlocked!' : picking ? 'Your name' : 'Welcome back!'}</label>
          <span><input id="player-name" type="text" value={w.name} onChange={e => w.setName(e.target.value)} placeholder="Type your name" autoComplete="off" autoCapitalize="words" enterKeyHint="go" maxLength={24} required />
            <button type="button" className="isl-dice" aria-label="Pick a fun name for me" onClick={() => { playPop(); w.setName(funName(w.name)); }}><Dice /></button></span>
        </div>
        <button type="submit" className="isl-go">{w.huntrx ? 'Superstar mode!' : <><Play />{w.room ? `Join room ${w.room}` : 'Play'}</>}</button>
        <div className="isl-more">
          {!picking && <button type="button" className="isl-soft" onClick={() => { playClick(); setPicking(true); }}><img src={`/models/ludo/faces/${me.who}-${coatOf(me.coat).face}.webp`} alt="" width={34} height={34} />Change hero</button>}
          {!w.room && <button type="button" className="isl-soft" onClick={() => { playClick(); setCodeOpen(true); }}><Friends />Join friends</button>}
        </div>
      </form>

      <footer className="isl-low">
        <button type="button" className="isl-hq" onClick={w.secretHQ}><Hat />Secret HQ</button>
        <Suspense fallback={null}><OnlineCount className="isl-online" /></Suspense>
      </footer>
      </div>
      {codeOpen && <CodeSheet onCode={enter} onClose={() => setCodeOpen(false)} />}
    </motion.div>
  );
}

/** Four letters on the page's own keys, so the iPad's keyboard never covers them. */
export function CodeSheet({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const [text, setText] = useState(''), [bad, setBad] = useState(0);
  const type = (c: string) => {
    if (!asCode(c.repeat(4))) { setBad(b => b + 1); return; } // no I or O in room codes
    const next = (text + c).slice(0, 4); playNote(440 + next.length * 70, 0.12); setText(next); if (next.length === 4) window.setTimeout(() => onCode(next), 260);
  };
  const done = () => { const code = asCode(text); if (code) onCode(code); else setBad(b => b + 1); };
  return (
    <div className="isl-sheet is-code" role="dialog" aria-modal="true" aria-label="Join friends">
      <button type="button" className="isl-veil" aria-label="Close" tabIndex={-1} onClick={onClose} />
      <div className="isl-board">
        <button type="button" data-back className="isl-round" aria-label="Back" onClick={() => { playClick(); onClose(); }}><Back /></button>
        <h2>What’s the room code?</h2>
        <p>Your friend sees four letters in Friends Arena. Or point the camera at the square on their screen.</p>
        <div key={bad} className={`isl-slots ${bad ? 'is-wrong' : ''}`} role="status" aria-label={text ? `Code so far: ${[...text].join(' ')}` : 'No letters yet'}>{[0, 1, 2, 3].map(i => <b key={i} className={text[i] ? 'is-in' : i === text.length ? 'is-next' : ''}>{text[i] ?? ''}</b>)}</div>
        <div className="isl-keys">
          <OnScreenKeyboard onKey={type} onBackspace={() => setText(t => t.slice(0, -1))} onEnter={done} enterLabel="Go" />
        </div>
      </div>
    </div>
  );
}
