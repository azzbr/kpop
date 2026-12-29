// The pieces every Paper Town picture is made of. A shadow is drawn as a second, darker shape under the
// paper (no SVG filters: they are slow and blurry in Safari).
import type { ReactNode } from 'react';
import { INK } from './shapes';

/** A piece of paper lying on the picture. `z` is how high it lies: a bigger number, a longer shadow. */
export function Cut({ d, f, z = 3, t, c }: { d: string; f: string; z?: number; t?: string; c?: string }) {
  return (
    <g transform={t} className={c}>
      <path d={d} transform={`translate(${z * 0.2} ${z})`} fill={INK} fillOpacity=".2" stroke={INK} strokeOpacity=".07" strokeWidth={z * 1.8} strokeLinejoin="round" />
      <path d={d} fill={f} />
    </g>
  );
}

/** A strip of paper: a line with a width. */
export function Strip({ d, f, w, z = 2.5, t, c, cap = 'round' }: { d: string; f: string; w: number; z?: number; t?: string; c?: string; cap?: 'round' | 'butt' }) {
  return (
    <g transform={t} className={c} fill="none" strokeLinecap={cap} strokeLinejoin="round">
      <path d={d} transform={`translate(${z * 0.2} ${z})`} stroke={INK} strokeOpacity=".18" strokeWidth={w + 1.5} />
      <path d={d} stroke={f} strokeWidth={w} />
    </g>
  );
}

/** A felt-tip line, straight on the paper. */
export function Pen({ d, f = INK, w = 4, dash, o }: { d: string; f?: string; w?: number; dash?: string; o?: number }) {
  return <path d={d} fill="none" stroke={f} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} opacity={o} />;
}

/** Two eyes and a smile: everybody in Paper Town has this face. `s` = 1 is 20 between the eyes. */
export function Face({ x, y, s = 1, mood = 'smile', f = INK, cheeks }: { x: number; y: number; s?: number; mood?: 'smile' | 'open' | 'flat' | 'oh' | 'sleep' | 'cross'; f?: string; cheeks?: string }) {
  return (
    <g transform={`translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}`} fill="none" stroke={f} strokeLinecap="round" strokeLinejoin="round">
      {cheeks && <><ellipse cx="-18" cy="9" rx="5" ry="3.4" fill={cheeks} stroke="none" /><ellipse cx="18" cy="9" rx="5" ry="3.4" fill={cheeks} stroke="none" /></>}
      <g className="pt-eyes" strokeWidth="5.4">
        {mood === 'sleep' ? <path d="M-15 0q5 5 10 0M5 0q5 5 10 0" strokeWidth="3.6" /> : mood === 'cross' ? <path d="M-10-3v6M10-3v6M-16-11l9 4M16-11l-9 4" strokeWidth="5" /> : <path d="M-10-4v7M10-4v7" />}
      </g>
      {mood === 'open' ? <path d="M-7 10q7 12 14 0z" fill={f} strokeWidth="2.6" /> : mood === 'oh' ? <circle cx="0" cy="14" r="3.6" fill={f} stroke="none" /> : mood === 'flat' ? <path d="M-6 13h12" strokeWidth="3.6" /> : <path d="M-7 11q7 7 14 0" strokeWidth="3.6" />}
    </g>
  );
}

/** Moves, turns and sizes a group. */
export function At({ x = 0, y = 0, s = 1, r = 0, c, children }: { x?: number; y?: number; s?: number; r?: number; c?: string; children: ReactNode }) {
  return <g className={c} transform={`translate(${x} ${y})${r ? ` rotate(${r})` : ''}${s === 1 ? '' : ` scale(${s})`}`}>{children}</g>;
}
