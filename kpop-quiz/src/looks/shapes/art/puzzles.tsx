// The fifteen puzzles. No letters or numbers in the pictures: tiles, and pips like on a dice.
import type { ReactNode } from 'react';
import { C, C2, D, K, L, M, O, O2, P, P2, S, T, V, W, Y, box, dot, face, line, pips, spark } from './bits';

const tile = (x: number, y: number, fill: string, size = 50) => <rect key={`${x},${y}`} x={x} y={y} width={size} height={size} rx={size * .2} fill={fill} />;
/** A picture made of squares; `.` is an empty one. */
const pixels = (rows: string[], x: number, y: number, size: number, colours: Record<string, string>) => rows.flatMap((row, j) => [...row].map((c, i) => <rect key={`${i},${j}`} x={x + i * size} y={y + j * size} width={size - 3} height={size - 3} rx={size * .16} fill={colours[c]} />));

export const PUZZLES: Record<string, ReactNode> = {
  // Row by row the tiles turn the right colour; the last row has got it.
  word_guess: <>
    {[D, Y, D, L].map((c, i) => tile(-8 + i * 58, 20, c))}
    {[L, D, L, Y].map((c, i) => tile(-8 + i * 58, 78, c))}
    <g className="k-hop">{[L, L, L, L].map((c, i) => tile(-8 + i * 58, 136, c))}{face(75, 156, .75)}{face(133, 156, .75)}{face(17, 156, .75)}{face(191, 156, .75)}</g>
  </>,
  game_2048: <>
    <g className="k-right">{box(-2, 122, 70, 70, 16, W)}{pips(2, 33, 157, 15, 8)}</g>
    <g className="k-down">{box(118, -14, 70, 70, 16, P)}{pips(2, 153, 21, 15, 8)}</g>
    <g className="k-squash">{box(80, 68, 142, 142, 30, Y)}{pips(4, 146, 134, 30, 15)}</g>
  </>,
  // One piece short of a full row.
  block_blast: <>
    {[Y, Y, '', P, P].map((c, i) => c && tile(-12 + i * 50, 122, c, 47))}
    {[O, P, P, Y, O].map((c, i) => tile(-12 + i * 50, 172, c, 47))}
    <g className="k-down">{[[38, -14], [88, -14], [138, -14], [88, 36]].map(([x, y]) => tile(x, y, L, 47))}{face(111, 4, .72)}</g>
  </>,
  mini_sudoku: <g transform="rotate(-8 110 110)">
    {[[1, W], [4, W], [2, W], [3, W], [0, Y], [6, W], [5, W], [2, W], [1, W]].map(([n, c], i) => {
      const x = 14 + (i % 3) * 66, y = 22 + Math.floor(i / 3) * 66;
      return <g key={i}>{tile(x, y, i === 4 ? O : c as string, 60)}{n ? pips(n as number, x + 30, y + 30, 14, 6.500, i % 4 === 2 ? V : K) : null}</g>;
    })}
    <g className="k-hop">{tile(82, 84, V, 60)}{pips(5, 112, 114, 14, 6.500, W)}</g>
  </g>,
  // One path through every square.
  zip_game: <>
    {[0, 1, 2, 3].flatMap(j => [0, 1, 2, 3].map(i => <rect key={`${i}${j}`} x={4 + i * 52} y={12 + j * 52} width="46" height="46" rx="11" fill="#ffb9d9" />))}
    {line('M27 35H183V87H79V139H27V87', C, 24)}{line('M27 139v52H131V139H183v52', C, 24)}
    <g className="k-hop">{dot(27, 35, 20, K)}{dot(79, 139, 14, Y)}{dot(183, 87, 14, Y)}</g>
    <g className="k-hop">{dot(183, 191, 22, K)}</g>
  </>,
  picture_puzzle: <g transform="translate(200 200) scale(.86) translate(-200 -200)">
    {line('M26 6h12M52 6h12M78 6h12M104 6h12M130 6h12M156 6h12M182 6h12M6 32v10M6 58v10M6 84v10M6 110v10M6 136v10M6 162v10', K, 7)}
    {pixels(['X.....X', 'XX...XX', 'XXXXXXX', 'XeXXXeX', 'XXXpXXX', 'XXXXXXX', '.XXXXX.'], 20, 24, 27, { X: V, e: W, p: O, '.': '#ffe25c' })}
  </g>,
  bridges: <>
    {line('M46 42H160M46 60H160', W, 9)}{line('M46 50V158', W, 9)}{line('M158 50V158M176 50V158', W, 9)}{line('M46 160H166', W, 9)}
    {dot(44, 50, 34, O)}{pips(3, 44, 50, 13, 6.500)}
    {dot(166, 48, 30, Y)}{pips(4, 166, 48, 10, 6)}
    {dot(48, 160, 29, P)}{pips(2, 48, 160, 10, 6.500)}
    <g className="k-squash">{dot(168, 162, 42, K)}{face(168, 154, .95, W)}</g>
  </>,
  light_up: <>
    <path d="M-60 88H80V-40h62V88h120v62H142v120H80V150H-60z" fill="#5b4c00" />
    {box(10, 18, 54, 54, 12, V)}{box(158, 14, 54, 54, 12, C)}{box(8, 168, 54, 54, 12, P)}
    <g className="k-squash">{box(90, 158, 42, 34, 9, M)}{line('M92 172h38', S, 6)}<path d="M111 48a57 57 0 0 1 34 102c-4 4-6 8-6 12H83c0-4-2-8-6-12a57 57 0 0 1 34-102z" fill={Y} />{face(111, 100, 1.300)}</g>
  </>,
  untangle: <>
    {line('M34 46 172 150 172 38 42 160 110 96', W, 8)}{line('M34 46 42 160', W, 8)}
    {dot(34, 46, 24, Y)}{dot(172, 38, 20, P)}{dot(42, 160, 21, O)}{dot(110, 97, 15, L)}
    <g className="k-hop">{dot(170, 150, 36, L)}{face(170, 144, .85)}</g>
  </>,
  chess_academy: <>
    {[0, 1, 2, 3].map(i => <rect key={i} x={-20 + i * 60} y="160" width="60" height="60" fill={i % 2 ? S : C2} />)}
    <g className="k-lean">
      <path d="M78 214c-2-36 16-44 14-62-12 8-26 12-38 8-14-4-18-18-10-30l34-52c0-22 6-38 20-54l14 24c44 8 76 50 76 110v56z" fill={W} />
      <path d="M112 48c44 8 76 50 76 110v56h-22c6-70-10-130-54-166z" fill={P} />
      {dot(98, 84, 7.500, K)}{dot(56, 138, 4.500, K)}
    </g>
    <g className="k-hop"><path d="M-34 232c0-26 14-30 14-52h32c0 22 14 26 14 52z" fill={K} />{dot(-4, 162, 28, K)}{face(-4, 157, .75, W)}</g>
  </>,
  // Blocks of code, and the robot that runs them.
  robo_quest: <>
    <g className="k-right"><path d="M-30 118h34l7 9h16l7-9h22a9 9 0 0 1 9 9v30a9 9 0 0 1-9 9H34l-7 9H11l-7-9h-34z" fill={Y} /><path d="M-30 170h34l7 9h16l7-9h34a9 9 0 0 1 9 9v50h-107z" fill={V} /></g>
    <g className="k-lean">
      {line('M126 38V12', K, 7)}{dot(126, 8, 12, Y)}
      {line('M176 156l24-26', T, 16)}{line('M84 158 74 186', T, 16)}
      {box(86, 126, 82, 96, 22, W)}<path d="M128 142l-16 26h13l-5 22 20-28h-14z" fill={O} />
      {box(68, 34, 118, 90, 30, T)}{box(82, 52, 90, 54, 22, K)}
      <g className="k-face"><g className="k-blink">{dot(108, 74, 9, L)}{dot(146, 74, 9, L)}</g>{line('M118 90q9 7 18 0', L, 5)}</g>
    </g>
  </>,
  flight_compass: <>
    {dot(112, 142, 98, C)}
    <path d="M44 84q32-34 68-16-2 32-30 34-12 34-42 18-8-18 4-36zM128 116q36-28 68 10l14 30q-20 40-54 26-8-26-26-24-14-22-2-42zM58 168q24-10 36 14t-8 46q-34-18-28-60z" fill={W} />
    {line('M14 128Q46 30 142 22', K, 7, '1 15')}
    <g className="k-fly"><path d="M206-2 134 8l20 14 2 26 16-16 24 14z" fill={O} /><path d="M206-2 154 22l2 26 16-16z" fill="#c93a08" /></g>
  </>,
  // Every rung changes one tile.
  word_ladder: <g transform="rotate(12 110 110)">
    {line('M46-20V240M168-20V240', W, 15)}
    {([[C, C, C], [C, Y, C], [C, Y, O], [L, Y, O]] as string[][]).map((r, j) => <g key={j} className={j === 0 ? 'k-hop' : undefined}>{[...r].map((c, i) => tile(52 + i * 38, 14 + (3 - j) * 54, c, 34))}</g>)}
  </g>,
  crossword_mini: <>
    {['XXXX.', 'XX.XX', 'X.XgX', 'XXXg.', '.XXXX'].flatMap((row, j) => [...row].map((c, i) => <rect key={`${i}${j}`} x={-14 + i * 46} y={6 + j * 46} width="43" height="43" rx="8" fill={c === '.' ? K : c === 'g' ? L : W} />))}
    <g transform="rotate(40 150 130)"><g className="k-lean"><path d="M130-10h40v128h-40z" fill={O} /><path d="M130-10h13v128h-13z" fill={O2} /><path d="M130 118h40l-20 36z" fill="#ffe0c2" /><path d="M142 139h16l-8 15z" fill={K} /><path d="M130-10h40v-16h-40z" fill={P} /></g></g>
  </>,
  sparkle_match: <>
    <g className="k-lean"><path d="M34 34h72l34 36-70 78L0 70z" fill={P} /><path d="M34 34h72L70 148z" fill={P2} /></g>
    <g className="k-hop"><path d="M150 72l54 31v62l-54 31-54-31v-62z" fill={Y} />{face(150, 126, 1.100)}</g>
    <g className="k-hop"><path d="M22 150h44l22 22-22 44H22L0 172z" fill={T} /></g>
    <path d="M148-14l34 58h-68z" fill={L} />
    {spark(186, 58, 13, W)}{spark(90, 20, 9, W)}
  </>,
};
