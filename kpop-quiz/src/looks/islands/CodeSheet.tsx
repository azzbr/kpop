// "I have a code": four letters on the page's own keys, so the iPad's keyboard never covers them.
import { useEffect, useRef, useState } from 'react';
import OnScreenKeyboard from '../../components/ui/OnScreenKeyboard';
import { asCode } from '../../online/invite';
import { playClick, playNote } from '../../utils/sounds';
import { Back } from './icons';

/** `busy` = the letters are being tried; `error` = why the last ones didn't work. */
export default function CodeSheet({ onCode, onClose, busy, error }: { onCode: (code: string) => void; onClose: () => void; busy?: boolean; error?: string }) {
  const [text, setText] = useState(''), [bad, setBad] = useState(0), sent = useRef(false);
  useEffect(() => { if (error) { sent.current = false; setBad(b => b + 1); setText(''); } }, [error]);
  // The fourth letter sends the code by itself; Go right after it must not send it twice.
  const go = (code: string) => { if (sent.current) return; sent.current = true; onCode(code); };
  const type = (c: string) => {
    if (busy) return;
    if (!asCode(c.repeat(4))) { setBad(b => b + 1); return; } // no I or O in room codes
    const next = (text + c).slice(0, 4); playNote(440 + next.length * 70, 0.12); setText(next); if (next.length === 4 && text.length < 4) window.setTimeout(() => go(next), 260);
  };
  const done = () => { const code = asCode(text); if (busy) return; if (code) go(code); else setBad(b => b + 1); };
  return (
    <div className="isl-sheet is-code" role="dialog" aria-modal="true" aria-label="Join friends">
      <button type="button" className="isl-veil" aria-label="Close" tabIndex={-1} onClick={onClose} />
      <div className="isl-board p">
        <button type="button" data-back className="isl-round p" aria-label="Back" onClick={() => { playClick(); onClose(); }}><Back /></button>
        <h2>What’s the room code?</h2>
        {error && !text ? <p className="isl-oops" role="alert">{error}</p> : <p>{busy ? 'Looking for the room…' : 'Your friend sees four letters in Friends Arena. You can also scan the square on their screen.'}</p>}
        <div key={bad} className={`isl-slots ${bad ? 'is-wrong' : ''} ${busy ? 'is-busy' : ''}`} role="status" aria-label={text ? `Code so far: ${[...text].join(' ')}` : 'No letters yet'}>{[0, 1, 2, 3].map(i => <b key={i} className={text[i] ? 'is-in' : i === text.length ? 'is-next' : ''}>{text[i] ?? ''}</b>)}</div>
        <div className="isl-keys">
          <OnScreenKeyboard onKey={type} onBackspace={() => { if (!busy) setText(t => t.slice(0, -1)); }} onEnter={done} enterLabel="Go" />
        </div>
      </div>
    </div>
  );
}
