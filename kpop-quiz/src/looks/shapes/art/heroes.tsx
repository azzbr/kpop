// The seven showpieces, drawn large for the top of the home page (home/homeLogic.ts SHOWPIECES).
// The box is 500 × 430 and everything runs over its right and bottom edge.
import type { ReactNode } from 'react';
import { C, C2, CR, G, G2, K, L, L2, O, O2, P, P2, R, S, T, V, W, Y, Y2, box, dot, face, line, spark } from './bits';

const windows = (x: number, y: number, cols: number, rows: number, fill: string) => Array.from({ length: cols * rows }, (_, i) => <rect key={i} x={x + (i % cols) * 26} y={y + Math.floor(i / cols) * 34} width="14" height="20" rx="4" fill={fill} />);

export const HEROES: Record<string, ReactNode> = {
  ninja_slice: <>
    {dot(274, 150, 330, '#ff7a3d')}
    <g transform="rotate(-18 274 200)">
      <g className="k-up"><path d="M44 176a230 230 0 0 1 460 0z" fill={G} /><path d="M86 160a188 188 0 0 1 376 0" stroke={G2} strokeWidth="22" strokeDasharray="44 30" fill="none" /></g>
      <g transform="translate(26 44)"><g className="k-down">
        <path d="M44 200a230 230 0 0 0 460 0z" fill={G} /><path d="M62 200a212 212 0 0 0 424 0z" fill={CR} /><path d="M82 200a192 192 0 0 0 384 0z" fill={R} />
        <g fill={K}>{[[164, 250], [234, 300], [314, 300], [384, 250], [274, 240]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="9" ry="15" />)}</g>
      </g></g>
    </g>
    <path className="k-right" d="M-36 318 520 88" stroke={W} strokeWidth="16" />
    <g className="k-hop" fill={R}><circle cx="44" cy="150" r="15" /><circle cx="78" cy="108" r="9" /><circle cx="14" cy="196" r="9" /><circle cx="450" cy="374" r="13" /></g>
  </>,

  kpop_rush: <>
    {dot(300, 190, 330, '#ffa6d1')}
    {box(96, 96, 92, 200, 12, C)}{windows(112, 116, 3, 3, S)}
    {box(400, -30, 130, 300, 14, V)}{windows(420, -4, 4, 6, '#c9a4ff')}
    {box(322, 60, 92, 200, 12, T)}{windows(338, 82, 3, 4, '#b5f0e6')}
    {box(176, 40, 78, 220, 12, Y)}{windows(190, 62, 2, 4, W)}
    <path d="M214 232h110l330 260H-110z" fill={K} />
    <path d="M246 252h9l-14 34h-15zM290 252h-9l14 34h15zM214 306h20l-46 104h-34zM322 306h-20l46 104h34z" fill="#5c5c72" />
    <g className="k-hop">{[[36, 318, 24], [72, 262, 18], [98, 216, 14]].map(([x, y, r]) => <g key={x}>{dot(x, y, r, Y)}{dot(x, y, r * .55, Y2)}</g>)}</g>
    <g className="k-lean">
      {line('M286 262l-18 58-54 12', C, 38)}{line('M330 262l44 30-16 74', C, 38)}
      <path d="M184 296a17 17 0 0 1 32-8l18 58a21 21 0 0 1-38 10z" fill={W} />{box(334, 350, 96, 46, 23, W)}
      {line('M250 176l-54 32-6-48', O, 29)}{line('M366 172l50-26-16-46', O, 29)}
      {box(236, 22, 138, 260, 69, O)}
      <path d="M236 92a69 69 0 0 1 5-28h128a69 69 0 0 1 5 28z" fill={C} />{line('M240 74l-44-16M240 84l-50 12', C, 17)}
      {face(308, 134, 2)}
    </g>
    <g className="k-hop">{dot(462, 388, 44, Y)}{dot(462, 388, 24, Y2)}</g>
  </>,

  sparkle_match: <>
    {dot(290, 180, 330, '#9a56f4')}
    <g className="k-hop"><path d="M30 306h84l40 40-40 90H30l-40-90z" fill={T} /><path d="M30 306h84l-20 40H50z" fill={W} opacity=".35" />{face(72, 372, 1.300)}</g>
    <g className="k-lean" ><path d="M120 34h230l92 104-207 246L28 138z" fill={P} /><path d="M160 138h150L235 384z" fill={P2} /><path d="M120 34 28 138h132zM350 34l92 104H310z" fill="#ffb3d7" /></g>
    <g className="k-hop"><path d="M400 176l118 68v136l-118 68-118-68V244z" fill={Y} />{face(400, 296, 2.500)}</g>
    <g className="k-up"><path d="M452-30l84 146H368z" fill={L} />{face(452, 62, 1.050)}</g>
    {spark(66, 70, 26, W)}{spark(480, 170, 18, W)}{spark(214, 414, 16, W)}
  </>,

  flight_compass: <>
    {dot(300, 320, 344, '#cdf56b')}
    {dot(300, 340, 262, C)}
    <path d="M104 214q74-86 170-44 4 74-66 82-22 80-96 44-44-20-8-82zM330 168q78-20 142 44 60 70 30 150-60 64-124 22-10-66-70-66-36-60 22-150zM148 350q64-20 92 40t-18 120h-60q-66-84-14-160z" fill={W} />
    {line('M24 330Q66 82 306 74', K, 13, '1 27')}
    <g className="k-hop"><path d="M60 92a26 26 0 0 1 6-51 36 36 0 0 1 68-6 30 30 0 0 1 32 57z" fill={W} /></g>
    <g className="k-fly"><path d="M508-8 262 40l66 44 8 88 54-54 82 46z" fill={O} /><path d="M508-8 328 84l8 88 54-54z" fill="#c93a08" /></g>
    {dot(24, 330, 17, K)}
    <g className="k-hop">{dot(430, 366, 62, K)}{dot(430, 366, 48, W)}<g className="k-spin"><path d="M430 328l15 38h-30z" fill={R} /><path d="M430 404l15-38h-30z" fill={K} /></g></g>
  </>,

  paper_clash: <>
    {dot(300, 200, 330, W)}
    {box(250, -60, 330, 236, 84, C)}
    {box(-104, 268, 290, 260, 76, O)}
    {box(350, 300, 240, 220, 76, L)}
    {line('M156 326h132v-92', O2, 42)}
    {line('M270 90H112v58', S, 42)}
    {line('M392 330v-88h72', L2, 42)}
    <g className="k-hop">{box(226, 124, 126, 126, 34, K)}{dot(266, 176, 13, W)}{dot(312, 176, 13, W)}<g className="k-face">{dot(269, 176, 6, K)}{dot(315, 176, 6, K)}</g>{line('M272 206q17 14 34 0', W, 8)}</g>
    <g className="k-hop">{box(62, 118, 102, 102, 28, P)}{face(113, 158, 1.350)}</g>
    <g className="k-left">{box(424, 192, 98, 98, 27, V)}{face(473, 230, 1.300, W)}</g>
    {dot(210, 392, 13, O2)}{dot(238, 416, 8, O2)}
  </>,

  stack_lab: <>
    {dot(320, 230, 330, '#ffe04a')}
    <g className="k-swing">{line('M74-40V66', K, 12)}{line('M52 70h44', K, 17)}<path d="M4 168a70 70 0 0 1 140 0z" fill={V} />{face(74, 134, 1.250, W)}</g>
    {box(120, 398, 480, 120, 28, K)}
    <g className="k-lean">
      {box(164, 350, 300, 48, 16, O)}
      <g transform="rotate(-3 270 270)">{box(200, 222, 130, 130, 22, C)}{face(265, 276, 1.800, W)}</g>
      {box(338, 248, 96, 100, 18, T)}{face(386, 290, 1.250)}
      {box(176, 176, 268, 46, 16, V)}
      <g className="k-squash">{box(232, 94, 156, 82, 38, P)}{face(310, 124, 1.500)}</g>
      <g transform="rotate(7 312 46)"><path d="M264 10h98l38 40-87 60-87-60z" fill={L} /><path d="M264 10h98l-49 100z" fill="#d9ff80" /></g>
    </g>
    <g className="k-hop">{dot(478, 372, 30, R)}{face(478, 366, .8)}</g>
  </>,

  robo_quest: <>
    {dot(310, 210, 330, '#ff7a3d')}
    <g transform="translate(52 -34)"><g className="k-right"><path d="M-52 250h66l14 18h34l14-18h74a18 18 0 0 1 18 18v66a18 18 0 0 1-18 18H76l-14 18H28l-14-18h-66a18 18 0 0 1-18-18v-66a18 18 0 0 1 18-18z" fill={Y} /><path d="M-52 360h66l14 18h34l14-18h118a18 18 0 0 1 18 18v110H-70V378a18 18 0 0 1 18-18z" fill={C2} />
      {line('M24 316h72M76 296l22 20-22 20', K, 12)}</g></g>
    <g className="k-lean">
      {line('M330 66V10', K, 14)}{dot(330, 0, 25, Y)}
      <g className="k-up">{line('M452 330l64-82', T, 34)}</g>{line('M208 326l-34 74', T, 34)}
      {box(214, 262, 236, 240, 50, W)}<path d="M340 296l-46 74h38l-14 62 58-80h-40z" fill={O} />
      {box(170, 58, 322, 218, 74, T)}{box(206, 100, 250, 134, 54, K)}
      <g className="k-face"><g className="k-blink">{dot(280, 154, 25, L)}{dot(382, 154, 25, L)}</g>{line('M306 194q25 20 50 0', L, 12)}</g>
      {box(148, 130, 30, 76, 15, Y)}{box(484, 130, 30, 76, 15, Y)}
    </g>
    <g className="k-hop">{box(62, 142, 62, 34, 10, L)}{box(124, 150, 10, 18, 4, L)}</g>
  </>,
};
