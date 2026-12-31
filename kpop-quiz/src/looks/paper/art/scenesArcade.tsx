// Pictures of the Arcade, Quiz and Create games. Every picture is a 240 × 150 sheet that may lose a little at its edges.
import type { ReactNode } from 'react';
import Bop from './Bop';
import { At, Cut, Face, Pen, Strip } from './kit';
import { INK, P, arch, bowl, box, dot, heart, star } from './shapes';

const bg = (f: string) => <path d="M0 0h240v150H0z" fill={f} />;
const apple = (x: number, y: number, r: number, f: string) => <><Cut d={dot(x, y, r)} f={f} /><Pen d={`M${x - r * 0.45} ${y - r * 0.3}q${r * 0.2}-${r * 0.35} ${r * 0.5}-${r * 0.35}`} f="#fff" w={2.6} o={0.7} /></>;

export const arcade: Record<string, ReactNode> = {
  paper_clash: <>
    {bg(P.fog)}
    <path d="M30 0v150M60 0v150M90 0v150M120 0v150M150 0v150M180 0v150M210 0v150M0 25h240M0 55h240M0 85h240M0 115h240" stroke="#d3dee6" strokeWidth="2" />
    <Cut d="M-6 46q34-34 74-16t30 46q2 42-46 56-38 8-58 4z" f={P.orange} z={5} />
    <Cut d="M246 12q-68-10-82 30t28 48q30 10 54 0z" f={P.blue} z={5} />
    <Cut d="M116 156q-2-42 34-44t64 44z" f={P.green} z={5} />
    <Pen d="M88 84h40V54" f={P.orange} w={15} o={0.5} />
    <Pen d="M196 70v34h-26" f={P.blue} w={13} o={0.45} />
    <Cut d={box(114, 26, 30, 30, 8)} f={P.rust} z={5} /><Face x={129} y={39} s={0.72} />
    <Cut d={box(150, 92, 25, 25, 7)} f="#235cab" z={4} /><Face x={162.500} y={102} s={0.6} f="#fff" />
    <Cut d={star(40, 82, 12, 0.55)} f={P.honey} /><Cut d={star(214, 44, 10, 0.55)} f="#8db8f2" />
  </>,
  snake_arena: <>
    {bg('#20795f')}
    <path d="M20 20h.1M70 40h.1M120 14h.1M176 30h.1M222 70h.1M30 78h.1M150 66h.1M96 132h.1M210 126h.1M14 134h.1" stroke="#2f9273" strokeWidth="13" strokeLinecap="round" />
    <Strip d="M252 128q-34 22-54-2t-40-2" f={P.violet} w={19} z={4} /><Pen d="M240 134l-3 5M222 139l-1 6M206 134l-5 4M191 122l-4 4" f={P.lilac} w={5} />
    <Cut d={dot(156, 122, 13)} f={P.violet} z={3} /><Face x={154} y={118} s={0.5} f="#fff" />
    <Strip d="M-10 104q30-54 62-28t50 20 30-44 44-18" f={P.mustard} w={27} z={5} />
    <path d="M8 82l13 12M36 62l3 19M66 84l-14 12M88 104l2-20M116 92l-17-10M128 62l-18-8M146 34l-8-14" stroke={P.orange} strokeWidth="8" strokeLinecap="round" />
    <Cut d={dot(180, 36, 20, 18)} f={P.mustard} z={4} /><Face x={182} y={32} s={0.78} />
    <Pen d="M200 40l13 3 5-4M213 43l4 5" f={P.red} w={3} />
    {apple(222, 58, 10, P.red)}{apple(196, 82, 7, P.pink)}{apple(40, 28, 8, '#fff')}{apple(84, 34, 6, P.pink)}{apple(62, 126, 8, P.red)}
  </>,
  kpop_rush: <>
    {bg(P.peach)}
    <Cut d={dot(150, 62, 38)} f={P.cream} z={2} />
    <Cut d="M0 160V52h22v-20h26v30h18V44h26v40h60V50h22V28h26v28h18V40h30v120z" f="#f3a37c" z={2} />
    <Cut d="M0 160V74h30V56h22v44h24v60zM240 160V60h-28v18h-20V50h-30v48h-14v62z" f="#dd6f5e" />
    <path d="M8 84h7v8H8zM19 84h7v8h-7zM36 66h7v8h-7zM36 82h7v8h-7zM168 60h7v8h-7zM180 60h7v8h-7zM168 76h7v8h-7zM220 72h7v8h-7zM220 88h7v8h-7z" fill="#ffe3b0" />
    <Cut d="M-10 156 98 84h44l108 72z" f={P.road} />
    <path d="M118 90h5l2 10h-8zM116 108h9l3 14h-14zM112 130h17l4 22h-24z" fill={P.sand} />
    <Cut d="M180 140l4-26 9-16h30l11 16 3 26z" f={P.pool} z={4} /><path d="M192 114l6-11h20l6 11z" fill={P.ice} /><Cut d={dot(190, 141, 7)} f={INK} z={1} /><Cut d={dot(228, 141, 7)} f={INK} z={1} />
    {[[34, 118, 8], [54, 96, 7], [72, 82, 6]].map(([x, y, r]) => <g key={x}><Cut d={dot(x, y, r)} f={P.gold} z={2} /><path d={dot(x, y, r * 0.62)} fill={P.mustard} /></g>)}
    <At x={78} y={18} s={0.39}><Bop pose="run" /></At>
  </>,
  ninja_slice: <>
    {bg('#2d4a72')}
    <Cut d="M-4 150V108q30-26 62-8t64-6 60 8 62-10v62z" f="#223a5c" z={-2} />
    <Cut d={dot(30, 34, 18)} f={P.cream} z={2} />
    <At x={92} y={78} r={-26}><Cut d={bowl(0, 0, 44)} f={P.leaf} z={5} /><path d={bowl(0, 0, 38)} fill="#e9f7d4" /><path d={bowl(0, 0, 33)} fill={P.rose} /><Pen d="M-17 9v5M-4 16v5M10 9v5M20 17l-1 4M-13 22l1 3" w={4} /></At>
    <At x={122} y={52} r={154}><Cut d={bowl(0, 0, 44)} f={P.leaf} z={-5} /><path d={bowl(0, 0, 38)} fill="#e9f7d4" /><path d={bowl(0, 0, 33)} fill={P.rose} /><Pen d="M-17 11v5M-2 16v5M13 10v5" w={4} /></At>
    <path d="M10 122Q96 92 232 6q-84 76-212 122z" fill="#fff" opacity=".95" />
    <At x={196} y={102} r={12}><Cut d={dot(0, 0, 20)} f={P.orange} z={4} /><path d={dot(0, 0, 16)} fill="#ffd08a" /><path d="M0 0V-15M0 0l14-5M0 0l9 12M0 0l-9 12M0 0l-14-5" stroke={P.orange} strokeWidth="2.6" /></At>
    <At x={46} y={76}><Cut d={dot(0, 0, 13, 14)} f={P.red} /><Pen d="M0-13q0-8 7-10" f={P.leaf} w={4} /></At>
    <path d={`${dot(150, 104, 5)}${dot(140, 118, 3)}${dot(74, 40, 4)}${dot(164, 74, 3.5)}${dot(60, 54, 3)}`} fill={P.rose} />
  </>,
  tower_defense: <>
    {bg(P.sky)}
    <Cut d="M20 44q4-14 18-10 8-10 20-2 14-2 14 12z" f="#fff" z={2} />
    <Cut d="M-6 156V86q50-28 104-8t148-14v92z" f={P.lime} z={-2} />
    <Cut d="M-6 156v-42q70-22 130-4t122-10v56z" f={P.green} z={-2} />
    <path d="M-6 136q48-26 92-10t74-4 40-30" fill="none" stroke={P.sand} strokeWidth="19" strokeLinecap="round" /><Pen d="M-6 136q48-26 92-10t74-4 40-30" f="#e3c48f" w={2.5} dash="2 9" />
    <Strip d="M206 40V16" f={P.bark} w={4} /><Cut d="M207 12l26 7-26 9z" f={P.red} />
    <Cut d="M180 40h11v8h10v-8h11v8h10v-8h12v22l-5 6v52h-44V68l-5-6z" f="#b9c3dd" z={5} /><Cut d={arch(196, 90, 22, 30)} f={P.plum} z={-1} /><path d="M192 72h9v10h-9zM213 72h9v10h-9z" fill={P.navy} />
    <At x={64} y={88}><Cut d="M-26 26q-4-10 6-10h42q12-2 12-22 6-6 10 0 2 30-18 32z" f="#ffe3b8" /><Cut d={dot(-1, 4, 20)} f={P.coral} z={4} /><Pen d="M10 8A11 11 0 1 1-1-7 7 7 0 0 1 5 5" f="#fff" w={4} /><Pen d="M37-8l-3-9M42-8l4-8" w={2.6} /><Pen d="M38 1v3M43 1v3" w={2.8} /></At>
    <At x={16} y={104} s={0.62}><Cut d="M-26 26q-4-10 6-10h42q12-2 12-22 6-6 10 0 2 30-18 32z" f="#ffe3b8" /><Cut d={dot(-1, 4, 20)} f={P.violet} z={4} /><Pen d="M10 8A11 11 0 1 1-1-7 7 7 0 0 1 5 5" f="#fff" w={4} /><Pen d="M38 1v3M43 1v3" w={3.4} /></At>
    <Cut d={dot(136, 74, 6)} f={INK} z={3} /><Pen d="M148 66l10-7M140 62l5-9" f={P.white} w={3} />
  </>,
  stack_lab: <>
    {bg('#ffe2a0')}
    <Cut d="M0 118q60-18 120-6t124-8v50H0z" f="#fbd07a" z={-2} />
    <Cut d="M16 10h200v13H16z" f={P.red} z={4} /><path d="M24 22l12-11 12 11 12-11 12 11 12-11 12 11 12-11 12 11 12-11 12 11 12-11 12 11 12-11 12 11" stroke="#fff" strokeWidth="2.4" fill="none" opacity=".75" />
    <Cut d="M196 4h18v150h-18z" f={P.brick} z={4} />
    <path d="M92 23v16" stroke={INK} strokeWidth="3" /><Pen d="M92 38q8 0 8 6t-8 6" w={4} />
    <At x={92} y={66} r={-7}><Cut d={box(-16, -14, 32, 32, 6)} f={P.violet} z={6} /><Face x={0} y={0} s={0.72} f="#fff" mood="oh" /></At>
    <Cut d={box(62, 136, 88, 9, 3)} f={P.bark} /><path d="M76 146v10M136 146v10" stroke={P.bark} strokeWidth="7" />
    <Cut d={box(70, 122, 72, 13, 4)} f={P.pool} />
    <At x={122} y={108} r={4}><Cut d={box(-13, -14, 28, 27, 5)} f={P.coral} /><Face x={1} y={-3} s={0.62} /></At>
    <At x={88} y={108} r={-2}><Cut d={box(-14, -13, 28, 27, 5)} f={P.green} /><Face x={0} y={-2} s={0.62} /></At>
    <At x={106} y={88} r={3}><Cut d={box(-30, -5, 62, 11, 4)} f={P.mustard} /></At>
    <Pen d="M164 146V78M158 78h12M158 112h12M160 95h8M160 129h8" w={2.6} o={0.55} />
    <Cut d="M24 154q0-30 16-30t16 30z" f={P.leaf} z={2} /><Cut d={star(40, 116, 9)} f="#fff" z={2} />
  </>,
  billiards: <>
    {bg(P.wood)}
    <Cut d={box(14, 12, 212, 126, 14)} f={P.blue} z={-4} />
    {([[18, 16], [120, 12], [222, 16], [18, 134], [120, 138], [222, 134]] as const).map(([x, y]) => <path key={`${x}/${y}`} d={dot(x, y, 14)} fill={INK} />)}
    <Strip d="M-6 146 78 96" f={P.sand} w={8} />
    <Cut d={dot(96, 84, 15)} f="#fff" z={5} /><path d={dot(92, 80, 3)} fill={P.red} />
    <Cut d={dot(150, 56, 15)} f={P.mustard} z={4} /><path d={dot(150, 56, 7)} fill="#fff" /><Pen d="M150 52v8" f={INK} w={3} />
    <Cut d={dot(176, 84, 15)} f={INK} z={4} /><path d={dot(176, 84, 7)} fill="#fff" /><Pen d="M176 81v.1M176 87v.1" f={INK} w={4} />
    <Cut d={dot(142, 104, 15)} f={P.red} z={4} /><path d={dot(142, 104, 7)} fill="#fff" /><Pen d="M139 101l6 6" f={INK} w={3} />
    <Pen d="M112 76 132 64" f="#fff" w={3.4} dash="1 9" />
  </>,
  pocket_golf: <>
    {bg(P.lime)}
    <Cut d="M-6 156V104q60-26 124-8t128-16v76z" f={P.green} z={-2} />
    <Cut d="M26 128q-16-34 10-60 30-26 64-14 30 12 56 2 40-14 58 16 12 32-20 48-40 14-84 14-66 4-84-6z" f={P.wood} z={5} /><path d="M36 122q-12-28 8-48 24-20 54-10 34 14 62 2 32-10 46 12 8 24-18 36-36 12-78 12-60 4-74-4z" fill="#bdec8f" />
    <Cut d="M92 78q18-8 30 2 4 14-14 18-20 2-22-8 0-8 6-12z" f={P.sand} z={-1} />
    <path d={dot(178, 88, 13, 8)} fill={INK} /><Strip d="M178 88V26" f="#fff" w={5} /><Cut d="M180 26l38 13-38 13z" f={P.red} z={4} />
    <Pen d="M70 106q36-10 58 0t38-14" f="#fff" w={3.4} dash="1 11" />
    <Cut d={dot(58, 106, 14)} f="#fff" z={5} /><Face x={58} y={103} s={0.5} />
    <Cut d={arch(8, 34, 30, 34)} f={P.sand} /><Cut d="M-4 42Q2 14 23 14t27 28z" f={P.red} z={4} /><path d={`${dot(14, 30, 4)}${dot(30, 26, 4.5)}${dot(24, 37, 3)}`} fill="#fff" />
  </>,
  cloud_cafe: <>
    {bg(P.sky)}
    <Cut d="M160 44q4-14 18-10 8-10 20-2 14-2 14 12z" f="#fff" z={2} />
    <Cut d="M-6 156v-40h252v40z" f={P.wood} z={5} /><path d="M-6 116h252v8H-6z" fill={P.peach} />
    {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <Cut key={i} d={`M${i * 32 - 8} -4h32v20a16 16 0 0 1-32 0z`} f={i % 2 ? '#fff' : P.pink} z={3} />)}
    <At x={142} y={82}><Cut d="M-26-36h52l-7 74h-38z" f="#fff" z={5} /><path d="M-23-16h46l-5 50h-36z" fill={P.rose} /><path d="M-24.500-20h49l-2 14q-22 10-45 0z" fill={P.mustard} /><path d={[[-12, 26], [-3, 28], [7, 27], [14, 24], [-7, 18], [3, 19], [11, 17]].map(([x, y]) => dot(x, y, 4)).join('')} fill={P.bark} /><Cut d={box(-31, -43, 62, 10, 5)} f={P.ice} z={2} /><Cut d="M-20-42q-2-14 10-14 2-14 14-12 12 0 12 13 10 2 6 13z" f="#fff" z={3} /><Strip d="M12-48 24-72" f={P.violet} w={7} /></At>
    <At x={62} y={86}><Cut d="M-34 34q-16-6-10-24 2-12 14-12-2-20 12-24l-2-16 14 8h12l14-8-2 16q14 6 12 24 12 0 14 12 4 18-10 24z" f="#fff" z={5} /><Face x={0} y={-6} s={0.86} cheeks={P.blush} /><Cut d="M-14 14h28l4 20h-36z" f={P.pink} z={2} /><path d={heart(0, 23, 5)} fill="#fff" /></At>
    <Cut d={dot(212, 92, 20)} f={P.orange} z={5} /><Cut d="M196 82l-2-20 14 10zM228 82l2-20-14 10z" f={P.orange} z={2} /><Face x={212} y={90} s={0.62} mood="open" />
  </>,
};

export const quiz: Record<string, ReactNode> = {
  quiz_arena: <>
    {bg(P.plum)}
    <path d="M120-30 40 150h160z" fill="#7450ac" /><path d="M120-30 76 150h88z" fill="#8d68c6" />
    <Cut d="M0 0h44q-2 60-30 100-4 6-14 8z" f={P.red} z={4} /><Cut d="M240 0h-44q2 60 30 100 4 6 14 8z" f={P.red} z={4} /><Pen d="M14 2q0 46-10 80M30 2q-2 46-16 78M226 2q0 46 10 80M210 2q2 46 16 78" f={P.brick} w={3} />
    <Cut d="M-4 124h248v30H-4z" f={P.navy} z={-3} />
    <Strip d="M96 50q0-30 26-30t26 28q0 17-17 24-9 4-9 17" f={P.mustard} w={20} z={5} /><Cut d={dot(122, 113, 12)} f={P.mustard} z={5} />
    <At x={42} y={122}><Cut d={dot(0, 4, 19, 8)} f={P.steel} /><Cut d="M-14 2a14 13 0 0 1 28 0z" f={P.rose} /></At>
    <At x={86} y={134}><Cut d={dot(0, 4, 19, 8)} f={P.steel} /><Cut d="M-14 2a14 13 0 0 1 28 0z" f={P.lime} /></At>
    <At x={160} y={134}><Cut d={dot(0, 4, 19, 8)} f={P.steel} /><Cut d="M-14 2a14 13 0 0 1 28 0z" f={P.sky} /></At>
    <At x={204} y={122}><Cut d={dot(0, 4, 19, 8)} f={P.steel} /><Cut d="M-14 2a14 13 0 0 1 28 0z" f={P.honey} /></At>
    <path d={`${star(70, 44, 6)}${star(172, 66, 7)}${star(66, 84, 4)}${star(184, 26, 5)}`} fill={P.honey} />
  </>,
  quiz_maker: <>
    {bg('#ffcdb4')}
    <Cut d="M0 150V96q80-26 240 6v48z" f="#fbb091" z={-2} />
    <At x={104} y={76} r={-5}><Cut d={box(-52, -58, 108, 122, 5)} f="#fff" z={6} /><path d="M-52-38h108" stroke={P.sky} strokeWidth="3" />
      <Strip d="M-32-49h64" f={P.violet} w={7} z={0} />
      {[[-18, P.red], [10, P.green], [38, P.blue]].map(([y, f]) => <g key={y}><Cut d={dot(-34, y as number, 10)} f={f as string} z={2} /><Pen d={`M-14 ${y}q6-5 12 0t12 0 12 0 12 0`} f="#b8c6d2" w={4.5} /></g>)}
      <Pen d="M-39 10l4 5 8-11" f="#fff" w={4} /></At>
    <At x={184} y={82} r={24}><Cut d="M-9-62h18v96H-9z" f={P.mustard} z={6} /><path d="M-3-62h6v96h-6z" fill={P.honey} /><Cut d="M-9 34h18L0 56z" f={P.sand} z={4} /><path d="M-4 46h8l-4 10z" fill={INK} /><Cut d={box(-10, -72, 20, 13, 5)} f={P.pink} z={2} /></At>
    <At x={36} y={34} r={-10}><Cut d={star(0, 0, 15)} f={P.mustard} z={4} /></At><At x={30} y={116} r={-14} s={0.9}><Cut d={heart(0, 0, 14)} f={P.red} /></At>
  </>,
  real_or_fake: <>
    {bg('#f2826a')}<path d="M112 0h128v150H128z" fill="#48b277" />
    <At x={120} y={78} r={-4}><Cut d={box(-48, -58, 96, 112, 8)} f="#fff" z={7} /><path d={box(-41, -51, 82, 98, 5)} fill={P.sky} />
      <Cut d="M-18-6q-34-26-20-32 6-6 14 4 0-14 10-10 10 8 8 28zM18-6q34-26 20-32-6-6-14 4 0-14-10-10-10 8-8 28z" f="#fff" z={2} />
      <Cut d="M-24-16l2-16 14 8zM24-16l-2-16-14 8z" f={P.rose} z={2} /><Cut d={dot(0, 4, 29, 26)} f={P.pink} z={4} /><Face x={0} y={-3} s={0.8} mood="flat" /><Cut d={dot(0, 12, 11, 8)} f={P.rose} z={2} /><Pen d="M-4 11v2M4 11v2" w={3.6} />
      <Pen d="M-14 36q14 8 28 0" f="#fff" w={4} /></At>
    <At x={32} y={78}><Cut d={dot(0, 0, 24)} f="#fff" z={5} /><Pen d="M-9-9 9 9M9-9-9 9" f="#cf3d28" w={8} /></At>
    <At x={208} y={78}><Cut d={dot(0, 0, 24)} f="#fff" z={5} /><Pen d="M-11 1l7 9 14-18" f={P.leaf} w={8} /></At>
  </>,
  emoji_guess: <>
    {bg('#ffd56b')}<Cut d="M-4 156V112q60-20 124-8t124-10v62z" f="#fbc13a" z={-2} />
    <At x={56} y={76}><Cut d={star(0, 0, 46, 0.86, 13)} f={P.rust} z={5} /><Cut d={dot(-21, -21, 9)} f={P.orange} z={1} /><Cut d={dot(21, -21, 9)} f={P.orange} z={1} /><Cut d={dot(0, 2, 28, 26)} f={P.mustard} /><Cut d={dot(-7, 14, 9, 8)} f={P.cream} z={1} /><Cut d={dot(7, 14, 9, 8)} f={P.cream} z={0} /><path d="M-6 5H6L0 12z" fill={INK} /><Pen d="M0 12v3M0 15q-4 5-8 1M0 15q4 5 8 1M-20 11l-12-3M-20 16l-12 2M20 11l12-3M20 16l12 2" w={2.400} /><Pen d="M-11-9v7M11-9v7" w={5} /></At>
    <Pen d="M115 74h14M122 67v14" w={6} />
    <At x={164} y={72} r={6}><Cut d="M-27 18-32-20l16 14L0-26l16 20 16-14-5 38z" f="#fff" z={5} /><path d="M-22 14-26-10l12 10L0-17l14 17 12-10-4 24z" fill={P.gold} /><path d={`${dot(-13, 8, 3.6)}${dot(0, 6, 4.4)}${dot(13, 8, 3.6)}`} fill={P.red} /></At>
    <At x={206} y={106} r={-8}><Strip d="M9 9l17 17" f={P.bark} w={9} z={4} /><Cut d={dot(0, 0, 21)} f={INK} z={5} /><path d={dot(0, 0, 15)} fill={P.ice} /><Pen d="M-5-4q0-6 6-6t5 6q0 4-5 5v2M1 8v.5" f={P.plum} w={3.6} /></At>
  </>,
};

export const create: Record<string, ReactNode> = {
  beat_maker: <>
    {bg('#3a2a63')}
    <Cut d={box(14, 34, 158, 102, 10)} f="#271b49" z={5} /><path d="M66 38h27v94H66z" fill="#54418a" />
    {[0, 1, 2, 3].map(r => [0, 1, 2, 3, 4].map(c => {
      const on = ['10010', '01101', '10100', '01011'][r][c] === '1', f = [P.red, P.mustard, P.mint, P.pink][r];
      return <Cut key={`${r}${c}`} d={box(23 + c * 29, 42 + r * 23, 23, 17, 5)} f={on ? f : '#43347a'} z={on ? 3 : 1} />;
    }))}
    <At x={200} y={104}><Cut d="M-26-6h52v26q-26 16-52 0z" f={P.coral} z={5} /><path d="M-26 4l13 16 13-14 13 14 13-16" stroke="#fff" strokeWidth="3" fill="none" /><Cut d={dot(0, -6, 26, 9)} f="#fff" z={2} /><Strip d="M-20-32-2-10M26-34 8-10" f={P.sand} w={5} /></At>
    <At x={196} y={42} r={-6}><Cut d={dot(-12, 14, 8, 6.500)} f={P.mustard} /><Cut d={dot(14, 9, 8, 6.500)} f={P.mustard} /><Strip d="M-6 13V-14l26-5V8" f={P.mustard} w={5} /></At>
    <At x={122} y={18} r={8} s={0.72}><Cut d={dot(-6, 12, 8, 6.500)} f={P.mint} /><Strip d="M0 11V-14q10 2 12 12" f={P.mint} w={5} /></At><path d={`${star(34, 18, 6)}${star(66, 20, 4)}`} fill={P.lilac} />
  </>,
  idol_diary: <>
    {bg('#bfe0f0')}
    <Cut d="M26 34q3-12 16-8 8-10 20-2 12 0 12 10z" f="#fff" z={2} /><Cut d={dot(204, 26, 14)} f={P.mustard} z={2} />
    <Cut d="M44 104 86 32l18 28 14-18 38 62z" f="#6d7fb8" z={3} /><path d="M86 32l-12 21 8-3 6 6 7-9zM118 42l-6 8 6 3 5-4 4 6 1-1z" fill="#fff" />
    <Cut d="M136 106V72h10v-10h9v10h12v-10h9v10h10v34z" f={P.pink} z={4} /><Cut d={arch(154, 84, 14, 22)} f={P.plum} z={-1} /><Cut d="M160 60V40l20 6-19 7z" f={P.red} z={2} />
    <Cut d="M56 108l13-34 13 34zM76 110l9-25 9 25z" f={P.leaf} z={3} />
    <Cut d="M120 104Q70 86 14 106v36q56-20 106-2 50-18 106 2v-36q-56-20-106-2z" f={P.red} z={5} />
    <Cut d="M120 100Q72 84 22 102v32q50-16 98 0 48-16 98 0v-32q-50-18-98-2z" f="#fff" z={2} /><path d="M120 100v34" stroke={P.mist} strokeWidth="5" />
    <Pen d="M36 118q18-10 32 0t30-4 24 4 26-4 26 2" f={P.coral} w={4} dash="1 8" /><Pen d="M192 108l10 10M202 108l-10 10" f={P.coral} w={4.5} />
  </>,
  tiny_town: <>
    {bg(P.sky)}
    <Cut d="M22 40q4-14 18-10 8-10 20-2 14-2 14 12zM184 30q4-10 14-8 6-8 16-2 10 0 10 10z" f="#fff" z={2} />
    <Cut d="M26 98h188l-34 30-22-4-16 28-26-18-24 14-20-26-28 2z" f={P.wood} z={5} /><Cut d="M14 98l50-26h118l46 26-46 16H60z" f={P.green} z={4} /><path d="M34 98l38-19h104l34 19-36 10H66z" fill={P.lime} />
    <Pen d="M52 102q48 8 74-6t66-6" f={P.sand} w={10} />
    <At x={82} y={70}><Cut d={box(-15, -8, 30, 32, 2)} f={P.cream} z={4} /><Cut d="M-21-6 0-26 21-6z" f={P.red} z={3} /><path d="M-9 8h8v16h-8zM4 2h8v8H4z" fill={P.pool} /></At>
    <At x={126} y={54}><Cut d={box(-16, -20, 32, 56, 2)} f={P.mist} z={4} /><Cut d="M-22-18 0-40l22 22z" f={P.blue} z={3} /><path d="M-10-10h8v9h-8zM3-10h8v9H3zM-10 6h8v9h-8zM3 6h8v9H3z" fill={P.honey} /><path d="M-5 22H5v14H-5z" fill={P.plum} /></At>
    <At x={168} y={72}><Cut d={box(-14, -6, 28, 28, 2)} f="#fff" z={4} /><Cut d="M-20-4 0-22 20-4z" f={P.violet} z={3} /><path d="M-6 6H4v16H-6z" fill={P.orange} /></At>
    <At x={48} y={92} s={0.7}><Cut d="M-4-16h8V6h-8z" f={P.bark} /><Cut d={dot(0, -30, 20)} f={P.leaf} z={4} /></At><At x={200} y={90} s={0.62}><Cut d="M-4-16h8V6h-8z" f={P.bark} /><Cut d={dot(0, -30, 20)} f={P.leaf} z={4} /></At>
    <At x={106} y={100}><Cut d={dot(0, -4, 10)} f={P.orange} z={3} /><Face x={0} y={-6} s={0.36} /></At>
    <At x={214} y={44}><Cut d="M-14-4a14 16 0 1 1 28 0q-2 12-10 18h-8q-8-6-10-18z" f={P.coral} z={3} /><path d="M-4-19q-6 14 0 32h8q6-18 0-32z" fill="#fff" /><Cut d={box(-5, 18, 10, 8, 2)} f={P.bark} z={2} /></At>
  </>,
};
