// Pictures of the puzzle games (240 × 150, see scenesArcade.tsx). No letters or numbers in them: tiles have dots.
import type { ReactNode } from 'react';
import { At, Cut, Face, Pen, Strip } from './kit';
import { INK, P, arch, box, dot, star } from './shapes';

const Bg = (f: string) => <path d="M0 0h240v150H0z" fill={f} />;
const pencil = (x: number, y: number, r: number, f: string = P.mustard, s = 1) => (
  <At x={x} y={y} r={r} s={s}><Cut d="M-7-56H7v78H-7z" f={f} z={5} /><path d="M-2-56h4v78h-4z" fill="#fff" opacity=".35" /><Cut d="M-7 22H7L0 40z" f={P.sand} z={4} /><path d="M-3.200 32h6.400L0 40z" fill={INK} /><Cut d={box(-8, -65, 16, 11, 4)} f={P.pink} z={2} /></At>
);
/** Dots like on a dice, n = 1–8, on a tile centred on 0,0. */
const PIPS: Record<number, number[][]> = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  8: [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
};
const pips = (n: number, gap: number, r: number, f = INK) => <path d={PIPS[n].map(([x, y]) => dot(x * gap, y * gap, r)).join('')} fill={f} />;
const cells = (list: string[], x: number, y: number, s: number, paint: Record<string, string>, z = 2, gap = 2) =>
  list.flatMap((row, r) => [...row].map((c, i) => (paint[c] ? <Cut key={`${r}-${i}`} d={box(x + i * s, y + r * s, s - gap, s - gap, Math.min(5, s / 5), 0.5)} f={paint[c]} z={z} /> : null)));
const gridLines = (x: number, y: number, s: number, cols: number, rows: number) =>
  Array.from({ length: cols + 1 }, (_, i) => `M${x + i * s} ${y}v${rows * s}`).join('') + Array.from({ length: rows + 1 }, (_, i) => `M${x} ${y + i * s}h${cols * s}`).join('');

const GEM_RED = <><Cut d="M-26-20h36l14 16-32 38-32-38z" f={P.pink} z={5} /><path d="M-26-20h36L-8 34z" fill={P.red} /><path d="M-26-20h20l-24 16h-10z" fill="#ffc6cf" /></>;
const GEM_GOLD = <><Cut d="M0-32 27-16v32L0 32l-27-16v-32z" f={P.mustard} z={5} /><path d="M0-17l14 9v17l-14 8-14-8V-8z" fill="#ffe59b" /><path d="M0-32 27-16 14-8 0-17z" fill={P.honey} /></>;
const GEM_GREEN = <><Cut d="M-18-25h36l12 12v26L18 25h-36l-12-12v-26z" f="#22a884" z={5} /><path d="M-11-14h22v28h-22z" fill={P.mint} /><path d="M-18-25h36l-7 11h-22z" fill="#4cc9a5" /></>;

export const puzzle: Record<string, ReactNode> = {
  word_guess: <>
    {Bg('#cdeadd')}<Cut d="M-4 156v-40q70-26 130-8t120-12v60z" f="#a9dcc6" z={-2} />
    {[0, 1, 2].map(r => [0, 1, 2, 3, 4].map(c => {
      const k = ['nynng', 'gnyng', 'ggggg'][r][c], f = { n: '#fff', y: P.mustard, g: P.green }[k]!;
      const x = 34 + c * 35, y = 14 + r * 41;
      return <g key={`${r}${c}`}><Cut d={box(x, y, 31, 35, 6)} f={f} z={r === 2 ? 5 : 3} />{r === 2 ? <Face x={x + 15.500} y={y + 14} s={0.62} mood={c === 2 ? 'open' : 'smile'} /> : k === 'n' ? <Pen d={`M${x + 10} ${y + 19}h11`} f={P.steel} w={4} /> : k === 'y' ? <path d={dot(x + 15.500, y + 18, 5)} fill="#fff" /> : <Pen d={`M${x + 9} ${y + 18}l5 6 9-12`} f="#fff" w={4.5} />}</g>;
    }))}
  </>,
  game_2048: <>
    {Bg('#f3d9b1')}<Cut d={box(12, 12, 216, 126, 12)} f="#dcb98a" z={-3} />
    <At x={46} y={104} r={-3}><Cut d={box(-22, -22, 44, 44, 8)} f="#fff4dd" z={4} />{pips(1, 0, 6)}</At>
    <At x={96} y={98} r={2}><Cut d={box(-24, -24, 48, 48, 8)} f="#ffd796" z={5} />{pips(2, 9, 5.500)}</At>
    <At x={151} y={87} r={-2}><Cut d={box(-28, -28, 56, 56, 9)} f={P.orange} z={6} />{pips(4, 11, 6, '#fff')}</At>
    <Cut d="M196 34l24 24h-13v66h-22V58h-13z" f="#fff" z={3} t="rotate(8 196 80)" />
    <At x={66} y={38}><Cut d={box(-26, -15, 24, 24, 5)} f="#ffd796" z={3} />{<g transform="translate(-14 -3)">{pips(2, 4.500, 3)}</g>}<Pen d="M8-3h16M18-9l7 6-7 6" w={4} /><g transform="translate(42 -4)"><Cut d={box(-13, -13, 27, 27, 5)} f={P.orange} z={3} />{pips(4, 5, 3, '#fff')}</g></At>
  </>,
  block_blast: <>
    {Bg('#23407a')}<Cut d={box(20, 10, 134, 130, 8)} f="#19305f" z={4} />
    {cells(['......', '......', 'v....g', 'vv.ggg', 'rrrrrr', 'mmbbpp'], 25, 15, 21, { '.': '#294a88', v: P.violet, g: P.green, r: P.rose, m: P.mustard, b: P.pool, p: P.orange }, 2)}
    <path d="M22 98h130v21H22z" fill="#fff" opacity=".28" /><path d={`${star(30, 94, 6)}${star(146, 96, 7)}${star(92, 124, 4)}`} fill="#fff" />
    <At x={128} y={46} r={-9}><Cut d="M0-30h26v26h26v26h26v26H26V22H0z" f={P.mustard} z={9} /><path d="M26-30v26H0M52-4v26H26M26 22v26M52 22v26" stroke={P.gold} strokeWidth="2.600" fill="none" /><Face x={13} y={-19} s={0.55} /></At>
  </>,
  mini_sudoku: <>
    {Bg('#bfe6dc')}<Cut d="M-4 156V96q80 30 248-10v70z" f="#9dd6c8" z={-2} />
    <At x={110} y={75} r={-4}><Cut d={box(-60, -62, 120, 122, 4)} f="#fff" z={6} />
      <path d={gridLines(-54, -55, 18, 6, 6)} stroke="#c6d3dd" strokeWidth="1.800" /><path d="M-54-55h108V53H-54zM0-55V53M-54-19H54M-54 17H54" stroke={INK} strokeWidth="3" fill="none" strokeLinejoin="round" />
      {['rb..my', 'm..rb.', '.yr..m', 'b.m.y.', 'y..mr.', '.mb..r'].flatMap((row, r) => [...row].map((c, i) => (c === '.' ? null : <Cut key={`${r}${i}`} d={dot(-45 + i * 18, -46 + r * 18, 6)} f={{ r: P.red, b: P.blue, m: P.green, y: P.mustard }[c]!} z={1.500} />)))}
      <path d="M36-1h18v18H36z" fill={P.honey} opacity=".7" /></At>
    {pencil(196, 72, 34)}
  </>,
  zip_game: <>
    {Bg('#cfe9f7')}<At x={120} y={76} r={3}><Cut d={box(-72, -58, 144, 118, 9)} f="#fff" z={6} />
      <path d={gridLines(-65, -52, 26, 5, 4)} stroke="#d4e0ea" strokeWidth="2" />
      <Strip d="M-52-39h52v26h-52v26h26v26h52v-26h26v-52h0" f={P.pool} w={16} z={2} />
      <Pen d="M-52-39h52v26h-52v26h26v26h52v-26h26v-52" f="#7fd3d6" w={3} dash="1 8" />
      {[[-52, -39, P.coral, 1], [-52, 13, P.mustard, 2], [26, 13, P.mustard, 3], [52, -39, P.green, 4]].map(([x, y, f, n]) => <g key={`${x}${y}`} transform={`translate(${x} ${y})`}><Cut d={dot(0, 0, 13)} f={f as string} z={3} />{pips(n as number, 4, 2.700)}</g>)}</At>
  </>,
  picture_puzzle: <>
    {Bg('#ffd3da')}<Cut d="M-4 156V104q90-34 248 0v52z" f="#ffb9c5" z={-2} />
    <At x={112} y={78} r={-3}><Cut d={box(-72, -66, 144, 134, 5)} f="#fff" z={6} />
      <path d={gridLines(-42, -38, 13, 8, 7)} stroke="#cfd9e2" strokeWidth="1.600" />
      {cells(['.hh..hh.', 'hhhhhhhh', 'hhhhhhhh', 'hhhhhhhh', '.hhhhhh.', '..hhoo..', '...oo...'], -42, -38, 13, { h: P.red, o: '#ffc9c2' }, 1.500, 1.500)}
      <path d="M-29-44v-8M-29-56v-2M-16-44v-10M-3-44v-12M10-44v-12M23-44v-10M36-44v-8M49-44v-5M-49-32h-9M-49-19h-12M-49-6h-12M-49 7h-12M-49 20h-9M-49 33h-6" stroke={P.steel} strokeWidth="4" strokeLinecap="round" /></At>
    {pencil(198, 74, 30, P.pool)}
  </>,
  bridges: <>
    {Bg('#4fb0cc')}<Pen d="M10 26q8-7 16 0t16 0M190 74q8-7 16 0t16 0M76 134q8-7 16 0t16 0M112 14q7-6 14 0" f="#8fd3e2" w={4} />
    {[['M54 44h122', 1], ['M44 52v62', 0], ['M54 110h70', 1], ['M190 40v64', 1], ['M130 108h52', 0]].map(([d, two]) => <g key={d as string}>{two ? <><Strip d={d as string} f={P.wood} w={6} z={4} t={(d as string).includes('h') ? 'translate(0 -5)' : 'translate(-5 0)'} cap="butt" /><Strip d={d as string} f={P.wood} w={6} z={4} t={(d as string).includes('h') ? 'translate(0 6)' : 'translate(6 0)'} cap="butt" /></> : <Strip d={d as string} f={P.wood} w={8} z={4} cap="butt" />}</g>)}
    {[[44, 42, 3], [190, 36, 4], [44, 112, 3], [128, 108, 4], [194, 110, 3]].map(([x, y, n]) => <g key={`${x}${y}`} transform={`translate(${x} ${y})`}><Cut d={dot(0, 2, 25, 22)} f={P.sand} z={4} /><Cut d={dot(0, -1, 19, 16)} f={P.lime} z={2} />{pips(n, 6, 3.400)}</g>)}
    <At x={106} y={76}><Cut d="M-15 0h30l-7 11H-8z" f={P.red} /><Cut d="M-1-22v18h-13zM2-18v14h11z" f="#fff" z={2} /></At>
    <At x={206} y={18}><Strip d="M0 6q4-14 0-22" f={P.bark} w={5} /><Cut d="M0-16q-16-6-20 6 10-4 20-4zM0-16q16-8 20 4-10-2-20-2zM0-17q-4-12 8-14-2 8-4 14z" f={P.leaf} /></At>
  </>,
  light_up: <>
    {Bg('#1d2c52')}<Cut d={box(37, 6, 166, 139, 8)} f="#141f3e" z={3} />
    {cells(['dydddd', 'yYyyyk', 'dykdyd', 'kydyYy', 'dyddyd'], 43, 12, 26.500, { d: '#33477c', y: '#ffe08f', Y: '#fff2c9', k: '#0b1228' }, 1.500, 2.500)}
    {[[43 + 26.500 + 12, 12 + 26.500 + 11], [43 + 26.500 * 4 + 12, 12 + 26.500 * 3 + 11]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><Pen d="M-19-17l-6-5M19-17l6-5M0-24v-7M-23 2h-6M23 2h6" f={P.mustard} w={3.600} /><Cut d="M-8 14v-6q-9-6-9-15a17 17 0 0 1 34 0q0 9-9 15v6z" f={P.mustard} z={4} /><Cut d={box(-8, 13, 16, 8, 3)} f={P.steel} z={2} /><Face x={0} y={-8} s={0.6} /></g>)}
  </>,
  untangle: <>
    {Bg('#e3b57e')}<path d="M20 30l3 2M60 14l2 3M120 20l3-2M200 24l2 3M226 90l-3 2M30 110l3-1M90 138l2-3M170 136l3 1M12 70l2 2M140 78l3 2" stroke="#c9945a" strokeWidth="4" strokeLinecap="round" />
    <Strip d="M44 44 110 24 186 40 204 106 122 124 40 110zM44 44l78 80M110 24l12 100M186 40l-64 84" f={P.plum} w={4} z={4} />
    <Strip d="M40 110 186 40" f={P.red} w={4} z={5} />
    {[[44, 44, P.coral], [110, 24, P.pool], [204, 106, P.green], [122, 124, P.violet], [40, 110, P.blue]].map(([x, y, f]) => <g key={`${x}`} transform={`translate(${x} ${y})`}><Cut d={dot(0, 0, 14)} f={f as string} z={5} /><path d={dot(-4, -5, 4)} fill="#fff" opacity=".6" /></g>)}
    <At x={186} y={40}><Cut d={dot(0, 0, 18)} f={P.mustard} z={8} /><Face x={0} y={-3} s={0.62} mood="oh" /></At>
    <Pen d="M212 28l10-7M214 42l12 1M204 18l4-11" w={3} o={0.6} />
  </>,
  chess_academy: <>
    {Bg('#cbd7ec')}
    <Cut d="M-10 156 20 94h200l30 62z" f="#fff" z={-3} />
    <path d="M20 94h28.600l-8.600 20H10zM77 94h28.600l-3 20H71.500zM134 94h28.600l4 20h-31zM191 94h29l10 20h-32zM39.800 114h31.700l-6 24H27zM102.600 114h32l1 24h-33zM166.600 114h31.400l10 24h-37zM-2 138h29l-8 18h-30zM65.500 138H102.600l-2 18H60zM135.600 138h36l5 18h-40zM208 138h34l9 18h-36z" fill="#7089bd" />
    <At x={104} y={70}><Cut d="M-34 56q2-12 12-16 2-28 14-40-18 2-28 16l-14-9q6-40 40-52l3-17 17 14q34 14 32 58l-2 30q10 4 12 16z" f="#fff" z={6} /><Pen d="M22-32q18 20 14 60" f={P.mist} w={6} /><Pen d="M-13-20v6" w={6} /><Pen d="M-32 8l5 3" w={4} /><path d="M-34 56h86v7h-86z" fill={P.mist} /></At>
    <At x={186} y={92}><Cut d="M-24 40q0-14 14-17 5-14 4-24a15 15 0 1 1 14 0q-2 12 4 24 14 3 14 17z" f={P.navy} z={5} /><Face x={1} y={-15} s={0.55} f="#fff" /></At>
    <At x={36} y={96} s={0.82}><Cut d="M-24 40q0-14 14-17 5-14 4-24a15 15 0 1 1 14 0q-2 12 4 24 14 3 14 17z" f={P.navy} z={5} /><Face x={1} y={-15} s={0.55} f="#fff" /></At>
  </>,
  robo_quest: <>
    {Bg('#a6dcea')}<Cut d="M-4 156v-36h248v36z" f="#7fc4d6" z={-2} /><path d="M30 122l-8 30M80 122l-4 30M130 122v30M180 122l6 30M226 122l10 30M0 136h240" stroke="#9ad4e2" strokeWidth="3" />
    <At x={14} y={26}><Cut d="M0 6Q0 0 6 0h12l5 6h12l5-6h32q6 0 6 6v18q0 6-6 6H40l-5 6H23l-5-6H6q-6 0-6-6z" f={P.mustard} z={4} /><Cut d="M0 36q0-6 6-6h12l5 6h12l5-6h22q6 0 6 6v18q0 6-6 6H40l-5 6H23l-5-6H6q-6 0-6-6z" f={P.green} z={4} /><Cut d="M0 66q0-6 6-6h12l5 6h12l5-6h42q6 0 6 6v18q0 6-6 6H6q-6 0-6-6z" f={P.violet} z={4} />
      <Pen d="M52 15h13M60 9l6 6-6 6" w={4} /><Pen d="M47 51q0-8 8-8M52 38l5 5-5 5" w={4} /><Pen d="M52 75h16M61 69l7 6-7 6" f="#fff" w={4} /></At>
    <At x={148} y={80}><Strip d="M-22 40v14M22 40v14" f={P.road} w={11} /><Strip d="M-34 12-50 28M34 12 48-6" f={P.steel} w={9} /><Cut d={box(-32, -2, 64, 46, 10)} f="#fff" z={5} /><Cut d={dot(0, 22, 10)} f={P.red} z={1} /><Strip d="M0-46v-12" f={INK} w={5} /><Cut d={dot(0, -60, 7)} f={P.coral} /><Cut d={box(-36, -48, 72, 44, 12)} f={P.pool} z={5} /><path d={box(-27, -40, 54, 28, 8)} fill={P.navy} /><Face x={0} y={-29} s={0.85} f={P.mint} /></At>
    <At x={216} y={100}><Cut d={box(-13, -22, 26, 42, 5)} f={P.leaf} z={4} /><Cut d={box(-6, -29, 12, 8, 2)} f={P.steel} z={1} /><path d="M3-15-7 3h6l-3 12L8-4H2z" fill={P.mustard} /></At>
  </>,
  flight_compass: <>
    {Bg('#8fd0de')}<Cut d="M176 104q4-13 17-9 9-11 22-3 14-2 15 12z" f="#fff" z={2} /><Cut d="M6 40q3-11 14-8 8-9 18-2 12-1 12 10z" f="#fff" z={2} />
    <Cut d={dot(112, 146, 92)} f={P.sea} z={6} /><path d="M44 96q34-26 58-10 6 18-20 24-6 24-34 12-14-8-4-26zM126 116q26-18 54 2 12 20 10 32h-60q-16-20-4-34zM122 62q20-6 34 6-6 10-20 8t-14-14z" fill={P.lime} />
    <Pen d="M24 104Q82-34 196 48" f="#fff" w={5} dash="1 12" /><Cut d={dot(26, 104, 8)} f={P.mustard} />
    <At x={200} y={46} r={24}><Cut d="M-26-20 34 2-26 22l8-20z" f={P.red} z={6} /><path d="M-18 2 34 2-26 22z" fill={P.brick} /></At>
    <At x={112} y={112}><Cut d={dot(0, 0, 27)} f="#fff" z={5} /><path d="M0-20v5M0 20v-5M20 0h-5M-20 0h5" stroke={P.steel} strokeWidth="3" strokeLinecap="round" /><At r={52}><path d="M0-19 6 0H-6z" fill={P.red} /><path d="M0 19 6 0H-6z" fill={INK} /></At></At>
  </>,
  word_ladder: <>
    {Bg('#bcdcfb')}<Cut d="M-4 156v-26q70-20 130-6t120-10v42z" f={P.lime} z={-2} /><Cut d="M132 46q-2-22 22-20 10-20 34-8 26-6 30 16 18 4 14 18-2 6-12 6h-74q-14 0-14-12z" f="#fff" z={4} />
    <Strip d="M66 142 130 32M122 148 178 40" f={P.wood} w={9} z={5} />
    {[[P.coral, 98, 130], [P.mustard, 113, 102], [P.green, 128, 76], [P.violet, 143, 50]].map(([f, x, y], i) => <At key={i} x={x as number} y={y as number} r={4}><Cut d={box(-34, -10, 21, 21, 4)} f={f as string} z={4} /><Cut d={box(-11, -9, 21, 21, 4)} f={f as string} z={4} /><Cut d={box(12, -8, 21, 21, 4)} f={i % 2 ? f as string : '#fff'} z={4} /></At>)}
    <At x={186} y={22}><Cut d={star(0, -2, 17)} f={P.mustard} z={4} /><Face x={0} y={-5} s={0.45} /></At>
    <At x={40} y={106} s={0.8}><Cut d={arch(-22, -24, 44, 56)} f={P.pool} z={4} /><Face x={3} y={-4} s={0.8} mood="open" /><Strip d="M18 8 34-8" f={P.deep} w={8} /></At>
  </>,
  crossword_mini: <>
    {Bg('#ddd0f3')}<Cut d="M-4 156V92q100 34 248-6v70z" f="#cab7ea" z={-2} />
    <At x={104} y={75} r={4}><Cut d={box(-75, -58, 150, 116, 5)} f={INK} z={6} />{cells(['wwwwkww', 'wkwkwkw', 'mmmmmmm', 'wkwkwkw', 'wwkwwww'], -71, -54, 21, { w: '#fff', m: P.honey }, 0, 2)}
      <Pen d="M-68-49q3-5 6 0M-26-49h5M-68-7h5M37-49v5M-5 35l5 0" f={P.steel} w={2.400} /></At>
    {pencil(202, 76, 26, P.red)}
  </>,
  sparkle_match: <>
    {Bg(P.plum)}<path d="M0 0h80v75H0zM160 0h80v75h-80zM80 75h80v75H80z" fill="#66449c" />
    <At x={62} y={70} r={-5}>{GEM_RED}</At><At x={122} y={76}>{GEM_GOLD}</At><At x={182} y={72} r={4}>{GEM_GREEN}</At>
    <path d={`${star(92, 28, 9, 0.35, 4)}${star(152, 122, 8, 0.35, 4)}${star(214, 30, 6, 0.35, 4)}${star(28, 118, 6, 0.35, 4)}`} fill="#fff" />
    <At x={24} y={16} s={0.4} r={14}>{GEM_GREEN}</At><At x={218} y={126} s={0.42} r={-12}>{GEM_RED}</At><At x={90} y={134} s={0.36}>{GEM_GOLD}</At>
  </>,
};
export const GEMS = { red: GEM_RED, gold: GEM_GOLD, green: GEM_GREEN };
