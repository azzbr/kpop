// Paper lanterns on a wire. The wire sags between its ends and every lantern hangs exactly on it, at any
// width. They sway a little when the page arrives, then hang still.
import type { CSSProperties } from 'react';

const COLOURS: Record<string, [string, string, string]> = {
  coral: ['#ff8a78', '#ff6b5e', '#c93a45'], gold: ['#ffe2a0', '#ffc56b', '#e08f2e'], mint: ['#a5f5d9', '#5fe0b5', '#27a37c'], pink: ['#ffc4e1', '#ff8cc3', '#cf4f94'], blue: ['#bfe0ff', '#7cbcff', '#3a78d8'],
};
export type LanternColour = keyof typeof COLOURS;
/** Lanterns that would hang behind a sign on some screens stay away there (classes in market.css). */
type Where = 'wide' | 'land' | 'upright';

export function Lantern({ colour, shape = 'round' }: { colour: LanternColour; shape?: 'round' | 'tall' | 'cube' }) {
  const [light, main, dark] = COLOURS[colour];
  const body = shape === 'tall' ? 'M16 16h20q8 0 8 10v22q0 10-8 10H16q-8 0-8-10V26q0-10 8-10z' : shape === 'cube' ? 'M10 16h32l4 4v32l-4 4H10l-4-4V20z' : 'M18 16h16q14 6 14 20T34 56H18Q4 50 4 36t14-20z';
  return (
    <svg aria-hidden viewBox="0 0 52 82" className="nm-lantern-art">
      <path d="M26 0v12" stroke="#0a0b26" strokeWidth="3" />
      <path d={body} fill={main} />
      <path d={shape === 'round' ? 'M20 16h12q7 6 7 20t-7 20H20q-7-6-7-20t7-20z' : 'M17 16h18v40H17z'} fill={light} opacity=".75" />
      <ellipse cx="26" cy="36" rx="8" ry="13" fill="#fff" opacity=".5" />
      <path d={shape === 'round' ? 'M5 28h42M4 36h44M5 45h42' : 'M8 28h36M8 40h36'} stroke={dark} strokeWidth="1.600" opacity=".5" />
      <path d="M17 11h18v6H17zM17 55h18v6H17z" fill="#3a1840" />
      <path d="M26 61v8M22 69h8l-1 11h-6z" stroke={dark} strokeWidth="2" fill={dark} />
    </svg>
  );
}

/** `at` is where along the wire (0–1); `sag` how deep it hangs, as a part of the height. */
export function LanternString({ lanterns, from = 0.1, to = 0.05, sag = 0.5, className = '' }: { lanterns: { at: number; colour: LanternColour; shape?: 'round' | 'tall' | 'cube'; only?: Where }[]; from?: number; to?: number; sag?: number; className?: string }) {
  const mid = Math.max(from, to) + sag * 2 - 0.1;
  const y = (t: number) => (1 - t) ** 2 * from + 2 * t * (1 - t) * mid + t * t * to;
  return (
    <div className={`nm-string ${className}`} aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d={`M0 ${from * 100}Q50 ${mid * 100} 100 ${to * 100}`} vectorEffect="non-scaling-stroke" fill="none" stroke="#0a0b26" strokeWidth="4" /></svg>
      {lanterns.map((l, i) => (
        <span key={l.at} className={`nm-lantern ${l.only ? `nm-${l.only}-only` : ''}`} style={{ left: `${l.at * 100}%`, top: `${y(l.at) * 100}%`, '--i': i } as CSSProperties}><Lantern colour={l.colour} shape={l.shape} /></span>
      ))}
    </div>
  );
}
