// Something for the fingers while the host picks a game: hit the light before it moves on. It gets faster
// with every hit. Nothing is saved or scored.
import { useEffect, useRef, useState } from 'react';
import { playNote } from '../../../utils/sounds';

const PADS = 15;
/** How long a light stays, after so many hits in a row. */
const stay = (row: number) => Math.max(520, 1700 - row * 55);
let best = 0;
export default function Lights() {
  const [at, setAt] = useState(7), [row, setRow] = useState(0), [hit, setHit] = useState(-1), going = useRef(false);
  const next = (not: number) => { let n = not; while (n === not) n = Math.floor(Math.random() * PADS); setAt(n); };
  // The first light waits for her; after that they move on by themselves.
  useEffect(() => { if (!going.current) return; const t = window.setTimeout(() => { setRow(0); going.current = false; }, stay(row)); return () => window.clearTimeout(t); }, [at, row]);
  const tap = (i: number) => {
    if (i !== at) { setRow(0); going.current = false; return; }
    going.current = true; const r = row + 1; best = Math.max(best, r); playNote(330 * 2 ** ((r % 15) / 12), 0.09); setRow(r); setHit(i); next(i);
  };
  return (
    <div className="ar-lights p" role="group" aria-label="Hit the lights while you wait">
      <div className="ar-lights-top"><h3>Hit the light</h3><p><b>{row}</b> in a row{best > 0 && <small>Best {best}</small>}</p></div>
      <div className="ar-pads game-surface">{Array.from({ length: PADS }, (_, i) => <button key={i} type="button" tabIndex={-1} aria-label={i === at ? 'The light' : 'Dark'} className={i === at ? 'is-on' : i === hit ? 'is-hit' : ''} onPointerDown={e => { e.preventDefault(); tap(i); }} />)}</div>
    </div>
  );
}
