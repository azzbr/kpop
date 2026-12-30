// Drawings for My Future Projects: a cover for every kind of project, the rocket, and the planet a finished plan becomes.
import { useId } from 'react';
import type { ReactNode } from 'react';
import { kindOf } from '../../data/projectIdeas';
import type { ProjectKind } from '../../data/projectIdeas';

const INK = '#2b1650';
const eyes = (x: number, y: number, s = 1) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="-9" cy="0" rx="3.4" ry="4.6" fill={INK} /><ellipse cx="9" cy="0" rx="3.4" ry="4.6" fill={INK} />
    <circle cx="-8" cy="-1.6" r="1.2" fill="#fff" /><circle cx="10" cy="-1.6" r="1.2" fill="#fff" />
    <path d="M-5 7q5 5 10 0" stroke={INK} strokeWidth="2.6" strokeLinecap="round" fill="none" />
  </g>
);

const THINGS: Record<ProjectKind, ReactNode> = {
  // A cardboard castle with a flag.
  build: <>
    <path d="M80 34V12" stroke="#7a4424" strokeWidth="4" strokeLinecap="round" /><path d="M82 12l24 7-24 8z" fill="#ff5470" />
    <path d="M34 106V46h12v9h10v-9h12v9h24v-9h12v9h10v-9h12v60z" fill="#e2ab6c" /><path d="M92 55h12v-9h10v9h12v51H92z" fill="#cc8f4f" />
    <path d="M62 46V34h9v6h18v-6h9v12z" fill="#e2ab6c" /><path d="M68 106V88a12 12 0 0 1 24 0v18z" fill="#7a4424" />
    <path d="M44 68h12v12H44zM104 68h12v12h-12z" fill="#fff3d6" /><path d="M36 60h10M100 98h16M40 96h16" stroke="#b9793b" strokeWidth="3" strokeLinecap="round" />
  </>,
  // A palette with a good mood, and a brush.
  art: <>
    <path d="M80 30c36 0 54 18 54 40 0 18-14 22-26 19-9-2-13 3-10 10 3 8-6 11-20 11-32 0-52-17-52-39s20-41 54-41z" fill="#fff" />
    <circle cx="50" cy="62" r="9" fill="#ff5470" /><circle cx="70" cy="46" r="9" fill="#ffc53d" /><circle cx="95" cy="46" r="9" fill="#46c878" /><circle cx="115" cy="61" r="9" fill="#4d9bff" />
    {eyes(74, 78, 1.1)}
    <path d="M112 108l26-52" stroke="#c98a4b" strokeWidth="7" strokeLinecap="round" /><path d="M134 62l8-22q9 8 3 26z" fill="#8f5bff" /><path d="M131 68l5-11 10 5-5 10z" fill="#d6def0" />
  </>,
  // A cupcake.
  kitchen: <>
    <path d="M50 72h60l-9 36H59z" fill="#ff8fb0" /><path d="M64 72l4 36M80 72v36M96 72l-4 36" stroke="#e2628a" strokeWidth="4" />
    <path d="M44 74q-6-16 11-20-2-16 15-17 10-14 24-1 17 0 14 17 17 5 9 21z" fill="#fff8ec" /><path d="M56 60q12 8 24 0t24 0" stroke="#ffe0c0" strokeWidth="5" strokeLinecap="round" fill="none" />
    <circle cx="82" cy="24" r="9" fill="#ff4d5e" /><path d="M83 16q4-9 12-9" stroke="#3c9a4c" strokeWidth="3.500" strokeLinecap="round" fill="none" />{eyes(80, 84, 0.95)}
    <path d="M62 48l6 3M98 46l-6 4M74 42l2 5" stroke="#8f7bff" strokeWidth="4" strokeLinecap="round" />
  </>,
  // An open book with something climbing out of it.
  story: <>
    <path d="M80 96Q56 82 24 90V50q32-8 56 8z" fill="#fff" /><path d="M80 96q24-14 56-6V50q-32-8-56 8z" fill="#eee9ff" /><path d="M80 100Q56 86 20 95v7q36-8 60 6 24-14 60-6v-7q-36-9-60 5z" fill="#ff7b6b" />
    <path d="M34 62q18-4 34 3M34 74q18-4 34 3M92 77q16-7 34-3" stroke="#cfc6f5" strokeWidth="4.500" strokeLinecap="round" fill="none" />
    <path d="M80 60q-22-10-16-34l10 8h12l10-8q6 24-16 34z" fill="#63cf6b" />{eyes(80, 42, 0.9)}<path d="M112 20l3 8 8 1-6 6 2 8-7-4-7 4 2-8-6-6 8-1z" fill="#ffd24a" />
  </>,
  // A flask that is pleased with itself.
  science: <>
    <path d="M68 22h24v26l26 46q6 14-10 14H52q-16 0-10-14l26-46z" fill="#eefcff" /><path d="M56 70h48l13 24q6 14-9 14H52q-15 0-9-14z" fill="#8f5bff" /><path d="M56 70q12-7 24 0t24 0l3 6q-14 6-27 0t-27 0z" fill="#b08bff" />
    <rect x="62" y="16" width="36" height="9" rx="4.500" fill="#0b6f80" />{eyes(80, 88, 1)}
    <circle cx="74" cy="56" r="5" fill="#b08bff" /><circle cx="88" cy="44" r="4" fill="#b08bff" /><circle cx="112" cy="30" r="8" fill="#fff" opacity=".85" /><circle cx="126" cy="48" r="5" fill="#fff" opacity=".7" /><circle cx="44" cy="38" r="6" fill="#fff" opacity=".75" />
  </>,
  // A sprout in a pot, with the sun.
  nature: <>
    <circle cx="126" cy="32" r="15" fill="#ffd24a" /><path d="M126 8v5M126 51v5M102 32h5M145 32h5" stroke="#ffd24a" strokeWidth="5" strokeLinecap="round" />
    <path d="M80 72Q78 50 82 36" stroke="#1f8f4d" strokeWidth="6" strokeLinecap="round" fill="none" /><path d="M80 58Q50 60 46 34q30-2 34 24z" fill="#8fe06a" /><path d="M82 46q2-28 32-26 0 28-32 26z" fill="#c4f59a" />
    <path d="M52 72h56l-7 36H59z" fill="#e8743b" /><rect x="47" y="66" width="66" height="13" rx="5" fill="#ff9159" />{eyes(80, 90, 1)}
  </>,
  // A gamepad.
  code: <>
    <path d="M44 48h72q22 0 26 28 4 28-13 30-10 1-18-16H49q-8 17-18 16-17-2-13-30 4-28 26-28z" fill="#fff" />
    <path d="M44 60h9v8h8v9h-8v8h-9v-8h-8v-9h8z" fill="#5b3a8e" /><circle cx="112" cy="64" r="6" fill="#ff5470" /><circle cx="124" cy="74" r="6" fill="#ffc53d" /><circle cx="100" cy="74" r="6" fill="#46c878" /><circle cx="112" cy="84" r="6" fill="#4d9bff" />
    {eyes(81, 70, 0.75)}<path d="M80 48V34q0-10 12-10t12-8" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
    <path d="M30 28l-9 8 9 8M46 28l9 8-9 8" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity=".8" />
  </>,
  // A microphone and its notes.
  show: <>
    <path d="M80 82v22M62 106h36" stroke="#4a2352" strokeWidth="7" strokeLinecap="round" /><path d="M54 60a26 26 0 0 0 52 0" stroke="#4a2352" strokeWidth="6" strokeLinecap="round" fill="none" />
    <rect x="61" y="18" width="38" height="58" rx="19" fill="#fff" /><path d="M61 34h38M61 34a19 19 0 0 1 38 0z" fill="#ffd24a" />{eyes(80, 52, 0.95)}
    <path d="M122 60V32l16-5v26" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" /><ellipse cx="117" cy="61" rx="7" ry="5.500" fill="#fff" /><ellipse cx="133" cy="54" rx="7" ry="5.500" fill="#fff" />
    <path d="M38 44V24" stroke="#fff" strokeWidth="5" strokeLinecap="round" /><ellipse cx="33" cy="45" rx="7" ry="5.500" fill="#fff" /><path d="M38 24q10 2 9 12" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
  </>,
};

/** The picture on a plan until she draws her own. */
export function Cover({ kind, className = '' }: { kind: ProjectKind; className?: string }) {
  const { color, deep } = kindOf(kind), id = useId();
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} /><stop offset="1" stopColor={deep} stopOpacity=".55" /></linearGradient></defs>
      <path d="M0 0h160v120H0z" fill={color} /><path d="M0 0h160v120H0z" fill={`url(#${id})`} />
      <circle cx="22" cy="18" r="34" fill="#fff" opacity=".16" /><circle cx="146" cy="104" r="40" fill="#fff" opacity=".12" /><ellipse cx="80" cy="110" rx="56" ry="7" fill={deep} opacity=".35" />
      {THINGS[kind]}
    </svg>
  );
}

/** The rocket of a plan, nose to the right. */
export function Rocket({ kind, burning = false, className = '' }: { kind: ProjectKind; burning?: boolean; className?: string }) {
  const { color, deep } = kindOf(kind);
  return (
    <svg viewBox="-1 -1 86 50" className={className} aria-hidden="true" focusable="false">
      {burning && <path d="M22 16Q2 16 0 24q2 8 22 8z" fill="#ff9f43" />}{burning && <path d="M22 19Q10 20 8 24q2 4 14 5z" fill="#ffe27a" />}
      <path d="M30 14 18 2h16l14 10zM30 34 18 46h16l14-10z" fill={deep} />
      <path d="M20 14q34-12 62 10-28 22-62 10-4-10 0-20z" fill="#fff" stroke={deep} strokeWidth="3" strokeLinejoin="round" /><path d="M62 13q12 3 20 11-8 8-20 11-5-11 0-22z" fill={color} /><path d="M20 14l8-2q-4 12 0 24l-8-2z" fill={color} />
      <circle cx="46" cy="24" r="8" fill={deep} /><circle cx="46" cy="24" r="5.400" fill="#bfeaff" />
    </svg>
  );
}

const PLANETS: Record<ProjectKind, ReactNode> = {
  build: <><path d="M14 34h72v9H14zM10 58h80v8H10z" fill="#fff" opacity=".28" /></>,
  art: <><circle cx="34" cy="32" r="8" fill="#ffc53d" /><circle cx="68" cy="26" r="6" fill="#fff" opacity=".8" /><circle cx="74" cy="72" r="8" fill="#8f7bff" /><circle cx="28" cy="70" r="6" fill="#5ad1ff" /></>,
  kitchen: <><path d="M10 40q10-12 20 0t20 0 20 0 20 0V12H10z" fill="#ff8fb0" /><path d="M34 22l5 4M58 18l-3 5M74 28l5-3" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></>,
  story: <><path d="M50 10l4 9 10 1-8 7 3 10-9-5-9 5 3-10-8-7 10-1z" fill="#ffd24a" /><path d="M16 66q34 16 68 0" stroke="#fff" strokeWidth="6" opacity=".35" fill="none" /></>,
  science: <><circle cx="30" cy="34" r="9" fill="#0b6f80" opacity=".45" /><circle cx="70" cy="28" r="6" fill="#0b6f80" opacity=".45" /><circle cx="72" cy="74" r="10" fill="#0b6f80" opacity=".45" /></>,
  nature: <><path d="M14 30q20-22 36-8t-6 24-30-2zM58 70q14-14 30-4-6 20-24 22-12-8-6-18z" fill="#1f7a35" opacity=".6" /></>,
  code: <><path d="M22 28h9v9h-9zM31 19h9v9h-9zM66 24h9v9h-9zM62 72h9v9h-9zM71 63h9v9h-9z" fill="#fff" opacity=".55" /></>,
  show: <><path d="M16 32q34-14 68 0M12 68q38 16 76 0" stroke="#ffd24a" strokeWidth="6" fill="none" opacity=".75" /></>,
};
const RINGS: Partial<Record<ProjectKind, string>> = { story: '#ffd24a', show: '#ffe9a8', build: '#ffe0b0', code: '#bfe0ff' };

/** A finished plan. */
export function Planet({ kind, className = '' }: { kind: ProjectKind; className?: string }) {
  const { color, deep } = kindOf(kind), id = useId(), ring = RINGS[kind];
  return (
    <svg viewBox="-16 -4 132 108" className={className} aria-hidden="true" focusable="false">
      <defs><radialGradient id={id} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor={color} /><stop offset=".55" stopColor={color} /><stop offset="1" stopColor={deep} /></radialGradient><clipPath id={`${id}c`}><circle cx="50" cy="50" r="40" /></clipPath></defs>
      {ring && <path d="M-6 66C-22 44 122 8 108 34" stroke={ring} strokeWidth="6" fill="none" strokeLinecap="round" opacity=".55" />}
      <circle cx="50" cy="50" r="40" fill={`url(#${id})`} /><g clipPath={`url(#${id}c)`}>{PLANETS[kind]}</g>
      {eyes(50, 50, 1.25)}
      {ring && <path d="M-6 66C2 82 118 58 108 34" stroke={ring} strokeWidth="6" fill="none" strokeLinecap="round" />}
    </svg>
  );
}
