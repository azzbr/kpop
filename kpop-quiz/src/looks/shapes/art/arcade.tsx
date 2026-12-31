// The six arcade games.
import type { ReactNode } from 'react';
import { C, CR, G, G2, K, L, L2, O, O2, P, R, S, T, V, W, Y, Y2, box, dot, face, line } from './bits';

export const ARCADE: Record<string, ReactNode> = {
  // Two lands, two trails, two tokens racing for the same corner.
  paper_clash: <>
    {box(108, -16, 160, 108, 46, C)}
    {box(-14, 116, 110, 160, 44, O)}
    {line('M112 34H40v32', S, 20)}
    {line('M84 152h70v-34', O2, 20)}
    <g className="k-hop">{box(124, 66, 60, 60, 17, K)}{dot(143, 92, 6, W)}{dot(165, 92, 6, W)}</g>
    <g className="k-hop">{box(16, 48, 48, 48, 14, P)}{dot(32, 70, 5, K)}{dot(49, 70, 5, K)}</g>
  </>,
  snake_arena: <>
    {line('M-40 176H96a33 33 0 0 0 0-66H64a33 33 0 0 1 0-66h62', L, 40)}
    {line('M-40 176H96a33 33 0 0 0 0-66H64a33 33 0 0 1 0-66h40', L2, 13, '0 33')}
    <g className="k-lean">
      {line('M168 48h20l9-8M188 48l9 8', R, 5)}
      <ellipse cx="142" cy="44" rx="36" ry="30" fill={L} />
      {dot(138, 26, 12, W)}{dot(163, 32, 12, W)}{dot(142, 27, 6, K)}{dot(167, 33, 6, K)}
    </g>
    <g className="k-hop">{dot(170, 116, 17, O)}{dot(168, 170, 10, P)}{dot(140, 146, 7, Y)}</g>
  </>,
  // The street, the coins, and somebody in a hurry.
  kpop_rush: <>
    <path d="M78 62h50l140 170H-70z" fill={K} />
    <path d="M94 76h5l-5 24h-7zM85 114h9l-10 40H71zM112 76h-5l5 24h7zM121 114h-9l18 60h16z" fill="#5c5c72" />
    <g className="k-hop">{dot(168, 176, 20, Y)}{dot(168, 176, 11, Y2)}{dot(30, 150, 14, Y)}{dot(30, 150, 7, Y2)}</g>
    <g className="k-lean" >
      {line('M90 116l-8 30-22 6', C, 17)}{line('M116 116l18 14-6 32', C, 17)}
      <path d="M46 146a9 9 0 0 1 17-5l5 18a11 11 0 0 1-19 5z" fill={W} />{box(108, 156, 45, 21, 10.5, W)}
      {line('M76 84 52 98l-2-20', O, 13)}{line('M128 82l22-10-6-20', O, 13)}
      {box(70, 14, 64, 112, 32, O)}
      <path d="M70 46a32 32 0 0 1 2-12h60a32 32 0 0 1 2 12z" fill={C} />
      {line('M72 40 54 32M72 42 52 48', C, 8)}
      {face(104, 62, .95)}
    </g>
  </>,
  ninja_slice: <>
    <g transform="rotate(-18 110 104)">
      <g className="k-up"><path d="M8 88a100 100 0 0 1 200 0z" fill={G} /><path d="M27 82a81 81 0 0 1 162 0" stroke={G2} strokeWidth="10" strokeDasharray="19 13" fill="none" /></g>
      <g className="k-down">
        <path d="M18 116a100 100 0 0 0 200 0z" fill={G} /><path d="M26 116a92 92 0 0 0 184 0z" fill={CR} /><path d="M35 116a83 83 0 0 0 166 0z" fill={R} />
        <g fill={K}><ellipse cx="68" cy="138" rx="4.500" ry="7.500" /><ellipse cx="100" cy="162" rx="4.500" ry="7.500" /><ellipse cx="136" cy="162" rx="4.500" ry="7.500" /><ellipse cx="168" cy="138" rx="4.500" ry="7.500" /><ellipse cx="118" cy="134" rx="4.500" ry="7.500" /></g>
      </g>
    </g>
    {line('M-14 146 224 60', W, 8)}
    {dot(8, 84, 8, R)}{dot(26, 62, 5, R)}{dot(-4, 108, 5, R)}
  </>,
  // A tower with its eyes open, and what it is waiting for.
  tower_defense: <>
    <g className="k-lean">
      {line('M140 20v-46', K, 7)}<path d="M143-28 186-12 143 4z" fill={O} />
      <path d="M96 240V62H82V18h26v17h19V18h26v17h19V18h26v44h-14v178z" fill={C} />
      <path d="M118 240v-48a22 22 0 0 1 44 0v48z" fill={K} />
      {dot(122, 100, 13, W)}{dot(158, 100, 13, W)}
      <g className="k-face">{dot(117, 103, 6.500, K)}{dot(153, 103, 6.500, K)}</g>
    </g>
    <g className="k-hop">
      {line('M-20 188h80a16 16 0 0 0 16-16v-30', P, 25)}
      {line('M68 138v-22M86 138l5-22', P, 7)}{dot(68, 112, 8, W)}{dot(92, 112, 8, W)}{dot(70, 112, 4, K)}{dot(94, 112, 4, K)}
      {dot(18, 152, 38, O)}{dot(18, 152, 24, Y)}{dot(18, 152, 11, O)}
    </g>
  </>,
  stack_lab: <>
    <g className="k-swing">
      {line('M42-30v52', K, 7)}
      <path d="M8 74a34 34 0 0 1 68 0z" fill={V} />{line('M34 24h16', K, 9)}
    </g>
    {box(64, 184, 180, 60, 14, K)}
    <g className="k-lean">
      {box(74, 160, 126, 25, 9, O)}
      <g transform="rotate(-3 126 132)">{box(96, 98, 62, 62, 10, C)}{face(127, 124, .85, W)}</g>
      <g className="k-squash">{box(94, 60, 72, 39, 18, P)}</g>
      <g transform="rotate(8 134 38)"><path d="M112 18h42l16 18-37 28-37-28z" fill={T} /><path d="M112 18h42l-21 46z" fill={W} opacity=".35" /></g>
      <path d="M112-8 134 16 156-8z" fill={L} transform="rotate(188 134 4)" />
    </g>
  </>,
  // A ball that knows exactly where it wants to go.
  // Three balls, a pocket, and the cue on its way.
  billiards: <>
    {dot(196, 30, 46, K)}{line('M-30 214 92 118', S, 18)}{line('M78 129l14-11', W, 18)}
    <g className="k-hop">{dot(122, 98, 34, W)}{dot(116, 90, 6, R)}</g>
    <g className="k-lean">{dot(176, 150, 36, Y)}{dot(176, 150, 17, W)}{line('M176 142v16', K, 7)}</g>
    <g className="k-hop">{dot(56, 52, 36, K)}{dot(56, 52, 17, W)}{dot(56, 46, 4.500, K)}{dot(56, 57, 5.500, K)}</g>
  </>,
  pocket_golf: <>
    <path d="M-20 232V120Q60 74 132 100t90-10v142z" fill={G} />
    <ellipse cx="146" cy="122" rx="34" ry="17" fill={K} />
    <g className="k-lean">{line('M146 120V6', W, 10)}<path d="M150-6 214 18l-64 24z" fill={R} /></g>
    {line('M66 168q30-46 62-44', W, 7, '1 17')}
    <g className="k-hop">{dot(50, 176, 38, W)}{face(50, 170, .95)}</g>
  </>,
  // The cloud cat's bubble tea, twice as big as the cat.
  cloud_cafe: <>
    <g className="k-lean">
      {line('M150 34 172-24', V, 15)}
      <path d="M72 42h120l-18 176H90z" fill={W} /><path d="M76 82h112l-4 40q-52 20-104 0z" fill={Y} /><path d="M80 122q52 20 104 0l-10 96H90z" fill={R} />
      {[[104, 192], [128, 198], [152, 192], [116, 172], [142, 174]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={11} fill={K} />)}
      <path d="M84 40q-6-30 24-28Q112-12 138-6q26-2 26 22 24 2 18 24z" fill={W} />{box(62, 34, 140, 18, 9, K)}
    </g>
    <g className="k-hop"><path d="M-14 150l4-44 26 18h18l26-18 4 44q8 40-39 62-47-22-39-62z" fill={W} />{face(25, 154, .9)}{dot(-2, 166, 6, P)}{dot(52, 166, 6, P)}</g>
  </>,
};
