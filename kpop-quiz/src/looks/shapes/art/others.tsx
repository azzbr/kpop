// Quiz, party, create, her own things and the classroom.
import type { ReactNode } from 'react';
import { C, C2, CR, D, G, HEART, K, L, M, O, P, P2, R, S, STAR, T, T2, V, W, Y, Y2, box, dot, face, line, sign, spark } from './bits';

/** A pointing hand: a fist and one long finger, pointing left. */
const hand = (fill: string, dark: string) => <>{box(0, 8, 74, 22, 11, fill)}{box(44, 0, 66, 66, 22, fill)}{line('M52 36h20M52 52h20', dark, 5)}<rect x="104" y="6" width="70" height="54" rx="8" fill={dark} /></>;

export const OTHERS: Record<string, ReactNode> = {
  quiz_arena: <>
    <g className="k-lean">{line('M58 62a48 48 0 1 1 74 40c-20 13-26 20-26 36', C, 40)}</g>
    <g className="k-hop">{dot(106, 190, 30, O)}{face(106, 184, .75)}</g>
    {dot(24, 130, 12, P)}{dot(180, 140, 16, V)}
  </>,
  real_or_fake: <g transform="rotate(8 110 110)">
    <g className="k-right">{box(56, 10, 144, 200, 28, O)}<path d="M126 10h46a28 28 0 0 1 28 28v144a28 28 0 0 1-28 28h-46z" fill={O} />
      <path d="M126 10H48a28 28 0 0 0-28 28v144a28 28 0 0 0 28 28h78z" fill={L} /></g>
    <g className="k-face">{dot(82, 86, 13, K)}{line('M156 74l22 22M178 74l-22 22', K, 9)}</g>
    {line('M72 138q22 26 54 20', K, 11)}{line('M126 158q30-16 50-4', K, 11)}
  </g>,
  emoji_guess: <>
    <g className="k-squash">{dot(92, 92, 82, Y)}{dot(62, 78, 11, K)}{line('M50 126q32 34 74 14', K, 11)}</g>
    <g className="k-lean">{line('M158 146l50 50', O, 28)}{dot(122, 98, 58, K)}{dot(122, 98, 43, CR)}{dot(126, 92, 24, K)}{dot(118, 84, 8, W)}</g>
    {spark(24, 176, 14, P)}
  </>,
  quiz_maker: <>
    <g transform="rotate(-8 90 120)">
      {box(0, 20, 150, 210, 24, W)}{box(18, 44, 90, 16, 8, K)}
      {box(18, 82, 114, 34, 12, L)}{line('M32 99l8 8 14-15', K, 6)}
      {box(18, 126, 114, 34, 12, M)}{box(18, 170, 114, 34, 12, M)}{line('M34 136l14 14M48 136l-14 14', K, 6)}
    </g>
    <g transform="rotate(28 160 110)"><g className="k-lean"><path d="M138-26h44v150h-44z" fill={Y} /><path d="M138-26h15v150h-15z" fill={Y2} /><path d="M138 124h44l-22 40z" fill="#ffe0c2" /><path d="M151 148h18l-9 16z" fill={K} />{box(138, -44, 44, 22, 8, P)}</g></g>
  </>,

  // Friends on their own screens.
  online_hub: <>
    {line('M46 60Q110-10 164 66M46 92Q60 180 118 176', W, 7, '1 15')}
    <g className="k-hop">{box(2, 26, 84, 104, 18, W)}{box(12, 36, 64, 84, 10, P)}{face(44, 72, .95)}</g>
    <g className="k-hop">{box(116, -6, 98, 98, 18, W)}{box(126, 4, 78, 78, 10, L)}{face(165, 36, 1)}</g>
    <g className="k-hop">{box(78, 118, 142, 112, 20, W)}{box(90, 130, 118, 100, 12, O)}{face(149, 164, 1.300)}</g>
  </>,
  // The board, a big dice on it and somebody who can't wait.
  ludo: <>
    {box(4, 10, 212, 212, 26, W)}{box(14, 20, 78, 78, 16, C)}{box(128, 20, 78, 78, 16, Y)}{box(14, 134, 78, 78, 16, L)}{box(128, 134, 78, 78, 16, R)}
    {[[34, 40], [72, 40], [34, 78], [72, 78]].map(([x, y]) => <g key={`${x}${y}`}>{dot(x, y, 11, W)}{dot(x + 114, y + 114, 11, W)}</g>)}
    <g className="k-hop">{line('M150 84v-20', K, 16)}{dot(150, 40, 26, V)}<path d="M150 50 122 104h56z" fill={V} />{face(150, 38, .8)}</g>
    <g className="k-spin">{box(66, 72, 88, 88, 20, K)}{([[88, 94], [132, 94], [110, 116], [88, 138], [132, 138]] as const).map(([x, y]) => <g key={`${x}/${y}`}>{dot(x, y, 9, W)}</g>)}</g>
  </>,
  duels: <>
    <g className="k-right">{box(-30, 74, 112, 160, 34, C)}{dot(38, 116, 13, W)}{dot(68, 116, 13, W)}{dot(43, 118, 6.500, K)}{dot(73, 118, 6.500, K)}{line('M44 150h26', W, 7)}</g>
    <g className="k-left"><path d="M176 20 262 232H112z" fill={L} />{dot(152, 118, 12, W)}{dot(182, 118, 12, W)}{dot(147, 120, 6, K)}{dot(177, 120, 6, K)}{line('M150 152q14-12 26 0', K, 7)}</g>
    <g className="k-hop"><path d="M108-8 70 56h26L84 104l48-66h-26z" fill={Y} /></g>
  </>,
  heads_up: <>
    <g className="k-lean">
      {dot(110, 176, 84, P)}{line('M40 168 30 78M180 168l10-90', P, 24)}
      {box(8, 14, 204, 96, 20, K)}{box(22, 26, 176, 72, 12, Y)}{sign(STAR, 110, 62, 58, O)}
      {dot(20, 70, 22, P)}{dot(200, 70, 22, P)}
      {face(110, 146, 1.500)}
    </g>
  </>,
  // Hug a cactus, or wear an ice cream?
  would_you_rather: <>
    <g className="k-hop"><path d="M-2 118h84l-42 104z" fill={Y} />{dot(40, 92, 46, P)}{dot(40, 40, 25, W)}{dot(44, 12, 9, R)}{face(40, 86, .95)}</g>
    <g className="k-hop">{line('M116 122v-18M194 142v-34', L, 24)}{line('M116 122q0 20 30 20M194 142q0 16-30 16', L, 24)}{box(126, 50, 60, 190, 30, L)}{face(156, 92, .95)}{spark(156, 46, 18, O)}</g>
  </>,
  truth_or_dare: <>
    <g className="k-spin">{([O, Y, C, P, V, W, T, K] as string[]).map((c, i) => <path key={i} d="M112 124V22a102 102 0 0 1 72.100 29.900z" fill={c} transform={`rotate(${i * 45 + 10} 112 124)`} />)}</g>
    {dot(112, 124, 35, W)}{face(112, 118, .85)}
    <path d="M90-12h44l-22 46z" fill={K} />
  </>,
  tug_of_war: <>
    {line('M-30 112H240', Y, 15)}{line('M-26 112H240', O, 15, '1 26')}
    <g className="k-left">{dot(20, 158, 60, C)}{face(26, 146, 1.100, W)}{line('M48 112h1M74 112h1', C, 30)}</g>
    <g className="k-right">{box(150, 88, 100, 160, 34, V)}{face(188, 144, 1.050, W)}{line('M146 112h1M170 112h1', V, 30)}</g>
    {line('M110 112V34', K, 7)}<path d="M113 34 60 50l53 18z" fill={R} />
  </>,
  reaction_duel: <>
    {dot(110, 116, 74, D)}{dot(110, 110, 60, G)}<g className="k-squash">{dot(110, 100, 58, L)}{face(110, 94, 1.150)}</g>
    <g className="k-left"><g transform="translate(150 118) rotate(20)">{hand(P, P2)}</g></g>
    <g className="k-right"><g transform="translate(70 118) scale(-1 1) rotate(20)">{hand(Y, Y2)}</g></g>
    {line('M110 16V-6M56 34 44 18M164 34l12-16', L, 8)}
  </>,
  trivia_battle: <>
    {box(4, 164, 212, 70, 24, K)}{box(24, 146, 172, 30, 12, C)}
    <g className="k-squash"><path d="M36 148a74 74 0 0 1 148 0z" fill={R} />{face(110, 108, 1.150)}</g>
    {line('M110 48V22M52 72 34 52M168 72l18-20', K, 9)}
  </>,

  beat_maker: <>
    {[[Y, D, P, D], [D, L, D, O], [C, D, Y, T], [D, P, D, V]].flatMap((row, j) => row.map((c, i) => <g key={`${i}${j}`} className={c === D ? undefined : 'k-squash'}>{box(4 + i * 54, 8 + j * 54, 47, 47, 13, c)}</g>))}
    {face(27.500, 27, .7)}{face(189.500, 81, .7)}{face(81.500, 189, .7)}
    <g className="k-lean">{line('M206 10 128 118', W, 12)}{dot(128, 118, 14, W)}</g>
  </>,
  // Three houses, one island, room for more.
  tiny_town: <>
    <path d="M-20 164 100 118l130 46-46 34-30-8-24 34-34-24-34 18-26-34-40 2z" fill={K} /><path d="M-24 158 100 104l134 54-134 40z" fill={L} />
    <g className="k-hop">{box(24, 92, 52, 58, 5, W)}<path d="M12 96 50 58l38 38z" fill={R} />{box(42, 118, 17, 32, 5, K)}</g>
    <g className="k-lean">{box(88, 44, 62, 118, 5, C)}<path d="M76 48 119 4l43 44z" fill={Y} />{[[100, 62], [124, 62], [100, 88], [124, 88]].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="16" height="17" rx="4" fill={Y} />)}{box(110, 130, 20, 32, 6, K)}</g>
    <g className="k-hop">{box(160, 98, 48, 52, 5, P)}<path d="M150 102l34-34 34 34z" fill={V} />{face(184, 118, .55)}</g>
    {dot(18, 154, 16, G)}{dot(212, 160, 13, G)}
  </>,
  // A book with a whole country standing up in it.
  idol_diary: <>
    <path d="M-10 168q60-26 120 6 60-32 120-6v60H-10z" fill={K} />
    <g className="k-up"><path d="M14 158 66 58l52 104z" fill={C} /><path d="M66 58 48 93l18-8 18 10z" fill={W} /><path d="M74 164l56-126 72 122z" fill={O} /><path d="M130 38l-20 45 20-8 26 8z" fill={W} />{dot(28, 48, 22, Y)}
      {line('M130 38V-2', K, 6)}<path d="M132-4l38 11-38 13z" fill={R} /></g>
    <path d="M-10 156q60-22 120 10 60-32 120-10v52q-60-22-120 10-60-32-120-10z" fill={W} />
    {line('M22 178q22 14 40 2t42 12', K, 6, '1 14')}
    {line('M132 178q26-10 60-8M132 194q26-10 60-8', S, 7)}
  </>,

  pet_pal: <>
    <g className="k-squash">
      <path d="M112 104c38 0 68 34 68 66 0 28-22 40-68 40s-68-12-68-40c0-32 30-66 68-66z" fill={V} />
      <ellipse cx="38" cy="102" rx="21" ry="28" fill={V} transform="rotate(-24 38 102)" /><ellipse cx="84" cy="60" rx="23" ry="32" fill={V} transform="rotate(-6 84 60)" />
      <ellipse cx="142" cy="60" rx="23" ry="32" fill={V} transform="rotate(8 142 60)" /><ellipse cx="188" cy="102" rx="21" ry="28" fill={V} transform="rotate(24 188 102)" />
    </g>
    {face(112, 156, 1.350, W)}
    <g className="k-hop">{sign(HEART, 34, 30, 42, R, -14)}</g>
  </>,
  quest_map: <>
    <g className="k-lean"><path d="M-6 44 66 20v176L-6 220z" fill={Y} /><path d="M66 20l74 24v176l-74-24z" fill={Y2} /><path d="M140 44l76-24v176l-76 24z" fill={Y} />
      {line('M12 178q34-6 38-38t44-24 40 18 34-24', K, 9, '1 18')}</g>
    <g className="k-hop">{line('M176 104V30', K, 8)}<path d="M178 26l52 18-52 18z" fill={O} /></g>
    {line('M18 68l24 24M42 68 18 92', R, 11)}
    <path d="M86 88l22-34 22 40z" fill={T2} />
  </>,
  // Off to a planet of her own.
  my_projects: <>
    <g className="k-hop">{dot(168, 44, 40, Y)}<path d="M130 32q38 14 76 0v18q-38 14-76 0z" fill={O} />{face(168, 40, .9)}</g>
    <g className="k-up"><g transform="rotate(42 84 126)">
      <path d="M62 178h44q-2 34-22 56-20-22-22-56z" fill={O} /><path d="M72 178h24q-1 18-12 30-11-12-12-30z" fill={Y} />
      <path d="M54 148 18 192l40-8zM114 148l36 44-40-8z" fill={R} /><path d="M84 18q52 46 34 132l-10 30H60l-10-30Q32 64 84 18z" fill={W} /><path d="M84 18q26 23 34 56H50q8-33 34-56z" fill={R} />{dot(84, 106, 18, K)}{dot(84, 106, 11, P)}
    </g></g>
    {dot(24, 30, 5, W)}{dot(88, 22, 4, W)}{dot(186, 132, 5, W)}{dot(150, 180, 4, W)}
  </>,
  locker: <>
    {line('M76 40V22a34 34 0 0 1 68 0v18', K, 15)}
    <g className="k-lean">
      {box(2, 118, 40, 78, 18, C2)}{box(178, 118, 40, 78, 18, C2)}
      <path d="M22 108a86 78 0 0 1 176 0v124H22z" fill={C} /><path d="M22 108a86 78 0 0 1 176 0q-88 34-176 0z" fill={V} />
      {box(52, 150, 116, 90, 22, O)}{sign(STAR, 110, 190, 54, W, -8)}
      {dot(82, 78, 8, W)}{dot(138, 78, 8, W)}{line('M98 92q12 11 24 0', W, 6)}
      {box(98, 116, 24, 32, 9, Y)}
    </g>
  </>,
  achievement_showcase: <>
    {line('M52 56H18q0 60 52 64M168 56h34q0 60-52 64', Y2, 17)}
    <g className="k-hop"><path d="M42 24h136v52a68 68 0 0 1-136 0z" fill={Y} />{box(32, 10, 156, 27, 13, Y)}{sign(STAR, 110, 82, 62, O)}</g>
    <path d="M96 138h28l8 42H88z" fill={Y2} />{box(56, 174, 108, 60, 14, K)}
    {spark(22, 160, 17, W)}{spark(192, 156, 12, W)}
  </>,

  team_maker: <>
    <g className="k-left">{dot(28, 74, 48, C)}{face(30, 66, 1, W)}{box(-22, 122, 92, 110, 30, L)}{face(26, 158, 1)}</g>
    <g className="k-right">{box(118, 22, 88, 96, 28, P)}{face(162, 62, 1)}<path d="M160 104l76 128H92z" fill={Y} />{face(162, 178, 1.050)}</g>
    {line('M96 14v196', W, 9, '1 21')}
  </>,
  jarvis_hq: <>
    {box(10, 176, 210, 28, 10, C)}{box(-6, 204, 210, 28, 10, V)}
    <g className="k-lean"><path d="M108 60c30-22 84-6 84 48 0 44-32 72-56 72-12 0-18-6-28-6s-16 6-28 6c-24 0-56-28-56-72 0-54 54-70 84-48z" fill={R} />
      {line('M108 58q0-26 14-38', K, 9)}<path d="M120 34q10-32 48-26-6 36-48 26z" fill={G} />{face(108, 108, 1.350)}</g>
  </>,
  freeze_dance: <>
    <g className="k-lean">
      {box(14, 6, 192, 230, 34, S)}
      {line('M78 92 42 56M140 92l38-38M96 150l-30 48M126 150l40 34', Y, 21)}{box(72, 56, 76, 112, 36, Y)}{face(110, 92, 1.100)}
      <path d="M28 40a22 22 0 0 1 22-20h40L28 86z" fill={W} opacity=".55" /><path d="M192 150v40a30 30 0 0 1-8 18h-50z" fill={W} opacity=".3" />
    </g>
    {line('M20 156v44M1 167l38 22M1 189l38-22', W, 8)}
  </>,
};

/** The pictures on the doors to the rooms. */
export const DOORS: Record<string, ReactNode> = {
  puzzle: <>
    <g className="k-hop">{dot(150, 62, 54, Y)}{face(150, 52, 1.250)}</g>
    <g className="k-hop">{box(0, 88, 104, 160, 22, V)}{face(52, 130, 1.250, W)}</g>
    <g className="k-hop"><path d="M150 102 232 246H68z" fill={C} />{face(150, 178, 1.050, W)}</g>
  </>,
  quiz: <>
    <g className="k-lean">{line('M62 60a46 46 0 1 1 70 38c-19 12-24 19-24 34', C, 38)}</g>
    <g className="k-hop">{dot(108, 188, 29, O)}{face(108, 182, .75)}</g>
    <g className="k-hop">{box(148, 142, 70, 90, 20, P)}{face(182, 172, .75)}</g>
  </>,
  party: <>
    <g className="k-hop">{box(-60, 92, 90, 160, 45, P)}{face(-15, 136, 1.050)}</g>
    <g className="k-hop"><path d="M76 34l64 190H16z" fill={L} />{face(78, 124, .9)}</g>
    <g className="k-hop">{dot(164, 158, 66, O)}{face(164, 146, 1.250)}</g>
  </>,
  create: <>
    {line('M-20 190q44 12 66-34t80-40', W, 23)}{dot(20, 92, 20, P)}{dot(66, 58, 13, Y)}
    <g className="k-lean"><path d="M118 88 172-12l44 24-56 100-36 12z" fill={Y} /><path d="M118 88 172-12l15 8-56 98z" fill={Y2} /><path d="M118 88l42 24-36 12z" fill={K} /></g>
  </>,
  me: <>
    {line('M66 70H40q0 48 42 52M156 70h26q0 48-42 52', Y2, 14)}
    <g className="k-hop"><path d="M56 40h110v46a55 55 0 0 1-110 0z" fill={Y} />{box(48, 28, 126, 23, 11, Y)}{face(111, 78, 1.100)}</g>
    <path d="M99 134h24l7 34H92z" fill={Y2} />{box(52, 164, 118, 80, 16, K)}{sign(STAR, 111, 196, 40, W)}
    {spark(24, 158, 15, W)}{spark(190, 24, 12, W)}
  </>,
  teacher: <>
    <g className="k-lean"><path d="M110 70c28-20 78-6 78 44 0 42-30 68-52 68-11 0-17-6-26-6s-15 6-26 6c-22 0-52-26-52-68 0-50 50-64 78-44z" fill={R} />{line('M110 68q0-24 13-36', K, 9)}<path d="M121 46q9-30 45-24-6 33-45 24z" fill={G} />{face(110, 114, 1.250)}</g>
    {box(0, 178, 230, 60, 12, C)}
  </>,
};
export const EXTRA: Record<string, ReactNode> = {
  /** Today's challenge: an arrow waiting for the middle, or in it. */
  target: <>{dot(110, 100, 92, K)}{dot(110, 100, 65, W)}{dot(110, 100, 36, O)}</>,
  hit: <>{dot(110, 100, 92, K)}{dot(110, 100, 65, W)}{dot(110, 100, 36, O)}<g className="k-lean">{line('M110 100 20 176', K, 11)}<path d="M20 176l-8-28-28 22 6 30 30 4 26-24z" fill={P} /></g></>,
  /** Nobody has moved in yet. */
  egg: <><path d="M110 30c44 0 76 66 76 110 0 40-30 66-76 66s-76-26-76-66c0-44 32-110 76-110z" fill={W} />{dot(76, 98, 15, P)}{dot(148, 122, 19, L)}{dot(94, 168, 17, Y)}{dot(118, 66, 9, T)}</>,
};
