// Her pet: all six kinds, from egg, basket or ball of wool to a grown one with a crown. Each looks out
// over the bottom edge of its block. Stages as in utils/petLogic.ts (0–4).
import type { ReactNode } from 'react';
import { C, K, L, L2, O, P, P2, R, T, V, W, Y, Y2, box, dot, line } from './bits';

const TAN = '#f4b76e', BROWN = '#a8571c', DARK = '#c93a08';
const eyes = (y: number, gap = 28, r = 9) => <g className="k-blink">{dot(100 - gap, y, r, K)}{dot(100 + gap, y, r, K)}{dot(103 - gap, y - 3, r * .33, W)}{dot(103 + gap, y - 3, r * .33, W)}</g>;
const cheeks = (y: number, gap = 50, c = P) => <>{dot(100 - gap, y, 10, c)}{dot(100 + gap, y, 10, c)}</>;
const crown = (y: number) => <g className="k-hop"><path d={`M62 ${y}l-6-44 24 20 20-30 20 30 24-20-6 44z`} fill={Y} />{dot(100, y - 14, 6, R)}{dot(78, y - 11, 4.500, T)}{dot(122, y - 11, 4.500, T)}</g>;

/** What it hatches from: only the eyes look out. */
const egg = (spots: string[]) => <>
  <path d="M100 40c42 0 70 60 70 102 0 50-30 78-70 78s-70-28-70-78c0-42 28-102 70-102z" fill={W} />
  {dot(62, 168, 15, spots[0])}{dot(146, 158, 18, spots[1])}{dot(108, 196, 15, spots[2])}{dot(104, 60, 9, spots[1])}
  <path d="M30 118l20-16 18 14 18-16 16 16 18-16 18 14 18-14 14 16q0 12-2 18H32q-2-8-2-16z" fill={K} />
  <g className="k-face">{dot(78, 124, 7, W)}{dot(122, 124, 7, W)}</g>
</>;
const basket = (ears: ReactNode) => <>
  {ears}
  <g className="k-face">{dot(78, 104, 7.500, K)}{dot(122, 104, 7.500, K)}</g>
  <path d="M10 122h180l-22 98H32z" fill="#d18a45" />{box(0, 112, 200, 26, 13, BROWN)}
  {line('M42 160h24M88 160h24M134 160h24M58 186h24M106 186h24', BROWN, 9)}
</>;

const HATCH: Record<string, ReactNode> = {
  chick: egg([Y, O, Y]),
  dragon: egg([L, T, L]),
  unicorn: egg([P, V, T]),
  bunny: basket(<><g className="k-up"><rect x="58" y="10" width="30" height="96" rx="15" fill={P} /><rect x="112" y="24" width="30" height="86" rx="15" fill={P} transform="rotate(16 127 100)" /><rect x="67" y="24" width="12" height="60" rx="6" fill={P2} /></g>{dot(100, 112, 50, P)}</>),
  puppy: basket(<>{dot(100, 112, 52, TAN)}<g className="k-up"><rect x="30" y="66" width="34" height="66" rx="17" fill={BROWN} transform="rotate(18 47 70)" /><rect x="136" y="66" width="34" height="66" rx="17" fill={BROWN} transform="rotate(-18 153 70)" /></g></>),
  kitty: <>
    <g className="k-up"><path d="M52 90 46 36l44 26zM148 90l6-54-44 26z" fill={O} /></g>
    {dot(100, 136, 78, P)}{line('M34 108q60-34 124 6M26 142q66-40 146 6M40 180q50-34 118-2M70 66q-30 70 4 140M126 64q34 60 8 146', P2, 7)}
    <path d="M44 122q56-34 112 0-8 30-56 30t-56-30z" fill={K} /><g className="k-face">{dot(78, 124, 8, W)}{dot(122, 124, 8, W)}</g>
    {line('M172 170q34 4 40 40', P2, 7)}
  </>,
};

/** From stage 1 on. `s` is the stage: more of it grows each time. */
const GROWN: Record<string, (s: number) => ReactNode> = {
  chick: s => <>
    <g className="k-up">{s < 3 ? line('M100 62V34M88 62 76 40M112 62l12-22', Y2, 9) : <>{dot(78, 52, 15, R)}{dot(100, 42, 18, R)}{dot(122, 52, 15, R)}</>}</g>
    {dot(100, 142, 86, Y)}
    <g className="k-lean"><path d="M16 132q-34 34-8 78 30-10 34-54z" fill={Y2} /><path d="M184 132q34 34 8 78-30-10-34-54z" fill={Y2} /></g>
    <g className="k-face">{eyes(118, 34, 10)}{cheeks(142, 58, O)}<path d="M78 134h44l-22 28z" fill={O} /></g>
  </>,
  dragon: s => <>
    {s > 2 && <g className="k-up"><path d="M34 150-34 84q-6 60 16 96zM166 150l68-66q6 60-16 96z" fill={V} /></g>}
    <path d="M78 66l22-40 22 40z" fill={O} />{s > 1 && <path d="M52 76l10-34 26 24zM148 76l-10-34-26 24z" fill={O} />}
    <g className="k-up"><path d="M36 92 24 42l40 28zM164 92l12-50-40 28z" fill={Y} /></g>
    <path d="M22 134a78 78 0 0 1 156 0v96H22z" fill={L} />
    <path d="M36 172a42 42 0 0 1 42-42h44a42 42 0 0 1 42 42v60H36z" fill={CREAM} />
    <g className="k-face">{eyes(108, 40, 11)}{dot(84, 146, 5, L2)}{dot(116, 146, 5, L2)}{line('M70 168q30 22 60 0', K, 7)}<path d="M80 174l8 14 8-9zM120 174l-8 14-8-9z" fill={W} /></g>
  </>,
  bunny: s => <>
    <g className="k-up"><rect x="42" y={s > 1 ? -22 : 14} width="42" height="130" rx="21" fill={P} /><rect x="54" y={s > 1 ? 0 : 34} width="18" height="84" rx="9" fill={P2} /></g>
    <g className="k-lean">{s === 2
      ? <><rect x="116" y="14" width="42" height="80" rx="21" fill={P} /><rect x="116" y="14" width="86" height="42" rx="21" fill={P} /><rect x="146" y="26" width="42" height="17" rx="8" fill={P2} /></>
      : <><rect x="116" y={s > 1 ? -22 : 14} width="42" height="130" rx="21" fill={P} transform="rotate(10 137 90)" /><rect x="128" y={s > 1 ? 0 : 34} width="18" height="84" rx="9" fill={P2} transform="rotate(10 137 90)" /></>}</g>
    {dot(100, 144, 82, P)}
    <g className="k-face">{eyes(120, 40, 10)}{box(86, 166, 28, 26, 6, W)}{line('M100 168v22', P2, 3)}{dot(80, 156, 24, W)}{dot(120, 156, 24, W)}<path d="M86 136h28l-14 15z" fill={R} />{cheeks(148, 62, P2)}</g>
  </>,
  kitty: s => <>
    <g className="k-up"><path d="M24 116 20 32l64 40z" fill={O} /><path d="M37 92 35 54l30 20z" fill={P} /></g>
    <g className="k-up"><path d="M176 116l4-84-64 40z" fill={O} /><path d="M163 92l2-38-30 20z" fill={P} /></g>
    {s > 2 && line('M186 220q40-30 20-80', O, 24)}
    {dot(100, 142, 84, O)}
    {line('M100 66v26M76 72l5 20M124 72l-5 20', DARK, 9)}{s > 1 && line('M18 128h16M182 128h-16M20 152h14M180 152h-14', DARK, 8)}
    <g className="k-face">{eyes(126, 38, 11)}{dot(82, 160, 21, W)}{dot(118, 160, 21, W)}<path d="M88 142h24l-12 13z" fill={P2} />{line('M100 154v6q-8 12-18 6M100 160q8 12 18 6', K, 5)}{line('M52 158l-30-4M52 168l-28 6M148 158l30-4M148 168l28 6', K, 4)}</g>
  </>,
  puppy: s => <>
    {dot(100, 138, 82, TAN)}
    <path d="M124 60a82 82 0 0 1 58 78q-22 14-48 2-24-34-10-80z" fill={BROWN} />
    <g className="k-lean"><rect x="-4" y="64" width="52" height={s > 1 ? 116 : 84} rx="26" fill={BROWN} transform="rotate(12 22 70)" /><rect x="152" y="64" width="52" height={s > 1 ? 116 : 84} rx="26" fill={BROWN} transform="rotate(-12 178 70)" /></g>
    <g className="k-face">{eyes(116, 36, 11)}<ellipse cx="100" cy="164" rx="48" ry="36" fill={W} />{s > 1 && <path d="M86 176h28v22a14 14 0 0 1-28 0z" fill={R} />}<path d="M80 136h40q4 0 2 5-8 16-22 16t-22-16q-2-5 2-5z" fill={K} />{line('M100 156v12q-10 12-22 4M100 168q10 12 22 4', K, 5)}</g>
  </>,
  unicorn: s => <>
    <g className="k-up"><path d={s > 1 ? 'M82 70 100-24l18 94z' : 'M84 70 100 14l16 56z'} fill={Y} />{line(s > 1 ? 'M92 28l20-8M88 50l26-10' : 'M91 46l18-7', Y2, 7)}</g>
    <path d="M36 94 34 44l40 26zM164 94l2-50-40 26z" fill={W} /><path d="M46 80l-1-20 17 12zM154 80l1-20-17 12z" fill={P} />
    {dot(28, 98, 30, P)}{dot(14, 144, 32, V)}{dot(26, 192, 34, T)}{s > 2 && <>{dot(172, 98, 30, P)}{dot(186, 144, 32, V)}{dot(174, 192, 34, T)}</>}
    <path d="M30 128a70 70 0 0 1 140 0v104H30z" fill={W} />
    {dot(84, 74, 19, P)}{dot(110, 68, 17, V)}{dot(66, 88, 15, T)}
    <g className="k-face">{eyes(124, 36, 10)}<path d="M44 176a34 34 0 0 1 34-34h44a34 34 0 0 1 34 34v56H44z" fill="#ffc9e1" />{dot(86, 162, 5, P2)}{dot(114, 162, 5, P2)}{line('M82 182q18 14 36 0', K, 6)}</g>
  </>,
};
const CREAM = '#e6ffb0';

/** How large it is drawn at each stage, and where its crown sits. */
const SIZE = [.92, .74, .88, 1, 1];
const CROWN: Record<string, number> = { chick: 64, dragon: 62, bunny: 78, kitty: 74, puppy: 66, unicorn: 78 };

export const petArt = (species: string, stage: number): ReactNode => {
  const kind = species in GROWN ? species : 'chick', s = Math.max(0, Math.min(4, stage));
  return <g transform={`translate(100 200) scale(${SIZE[s]}) translate(-100 -200)`}>{s ? GROWN[kind](s) : HATCH[kind]}{s === 4 && crown(CROWN[kind])}</g>;
};
export const PET_KINDS = Object.keys(GROWN);
/** The floor of the pet's block. */
export const petFloor = line('M-60 214H300', C, 30);
