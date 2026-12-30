// Pictures of the Party games, My things and the teacher's tools (240 × 150, see scenesArcade.tsx).
import type { ReactNode } from 'react';
import { At, Cut, Face, Pen, Strip } from './kit';
import { INK, P, arch, box, dot, heart, star } from './shapes';

const bg = (f: string) => <path d="M0 0h240v150H0z" fill={f} />;
type Mood = 'smile' | 'open' | 'oh' | 'cross' | 'flat' | 'sleep';
const friend = (x: number, y: number, w: number, h: number, f: string, mood: Mood = 'smile', dx = 0, ink = INK) => (
  <><Cut d={arch(x, y, w, h)} f={f} z={5} /><Face x={x + w / 2 + dx} y={y + w * 0.5} s={w / 56} mood={mood} f={ink} /></>
);
const bubble = (x: number, y: number, f: string, inside: ReactNode, flip = 1) => (
  <At x={x} y={y}><Cut d={`M-20-15h40q6 0 6 6v18q0 6-6 6H${flip > 0 ? 4 : 10}l${flip > 0 ? '-8 9-1-9' : '-1 9-8-9'}H-20q-6 0-6-6V-9q0-6 6-6z`} f={f} z={3} />{inside}</At>
);
const wheel = (n: number, r: number, paint: string[]) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, p = (t: number) => `${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`;
  return <path key={i} d={`M0 0L${p(a)}A${r} ${r} 0 0 1 ${p(b)}z`} fill={paint[i % paint.length]} />;
});
const bunting = <><Pen d="M-4 8q124 34 248 0" f="#fff" w={2.600} />{[[14, P.red], [46, P.mustard], [78, P.pool], [112, P.violet], [146, P.green], [180, P.red], [212, P.mustard]].map(([x, f]) => { const u = ((x as number) - 120) / 124, y = 25 - 17 * u * u; return <Cut key={x} d={`M${x} ${y}h20l-10 18z`} f={f as string} z={2} />; })}</>;
const hand = (f: string) => <Cut d="M-10 40V6q-12-6-10-16 6-6 12 4v-20q0-8 7-8t7 8v12q12-2 14 8v46z" f={f} z={5} />;

export const party: Record<string, ReactNode> = {
  online_hub: <>
    {bg('#7fd0c6')}<Cut d="M-4 156v-34q60-22 124-10t124-8v52z" f="#55b8ad" z={-2} />
    {friend(26, 72, 58, 80, P.coral, 'smile', 2)}{friend(156, 72, 58, 80, P.violet, 'smile', -2)}{friend(86, 56, 68, 96, P.mustard, 'open')}
    <At x={56} y={136} r={-6}><Cut d={box(-20, -14, 40, 28, 5)} f={INK} z={4} /><path d={box(-16, -10, 32, 20, 3)} fill={P.sky} /></At>
    <At x={120} y={134}><Cut d={box(-24, -16, 48, 32, 5)} f={INK} z={4} /><path d={box(-19, -12, 38, 24, 3)} fill={P.pink} /></At>
    <At x={184} y={136} r={6}><Cut d={box(-20, -14, 40, 28, 5)} f={INK} z={4} /><path d={box(-16, -10, 32, 20, 3)} fill={P.honey} /></At>
    {bubble(46, 38, '#fff', <path d={heart(0, 0, 9)} fill={P.red} />)}{bubble(120, 24, '#fff', <path d={star(0, 0, 11)} fill={P.gold} />)}{bubble(194, 38, '#fff', <Face x={0} y={-4} s={0.62} />, -1)}
    <Pen d="M76 30q8-6 14-6M150 24q10 1 14 7" f="#fff" w={4} dash="1 8" />
  </>,
  ludo: <>
    {bg('#b98a5a')}<path d="M0 34h240M0 78h240M0 122h240" stroke="#a5774a" strokeWidth="3" />
    <At x={104} y={78} r={-4}><Cut d={box(-66, -66, 132, 132, 12)} f={P.cream} z={6} /><Cut d={box(-58, -58, 46, 46, 8)} f={P.blue} z={2} /><Cut d={box(12, -58, 46, 46, 8)} f={P.mustard} z={2} /><Cut d={box(-58, 12, 46, 46, 8)} f={P.green} z={2} /><Cut d={box(12, 12, 46, 46, 8)} f={P.red} z={2} />
      <path d={[-46, -24].flatMap(x => [-46, -24].flatMap(y => [dot(x, y, 7), dot(x + 70, y, 7), dot(x, y + 70, 7), dot(x + 70, y + 70, 7)])).join('')} fill="#fff" /><path d={`M-8-52v104M8-52v104M-52-8h104M-52 8h104`} stroke={P.sand} strokeWidth="2" /><Cut d={star(0, 0, 13)} f={P.gold} z={2} /></At>
    <At x={196} y={48} r={14}><Cut d={box(-27, -27, 54, 54, 12)} f="#fff" z={7} /><path d={[[-13, -13], [13, -13], [0, 0], [-13, 13], [13, 13]].map(([x, y]) => dot(x, y, 5)).join('')} fill={INK} /></At>
    {friend(172, 88, 48, 66, P.violet, 'open', 0, '#fff')}{friend(8, 96, 40, 58, P.pool, 'smile')}
  </>,
  duels: <>
    {bg('#ee7a5f')}<path d="M136 0h104v150H100z" fill="#4f8fe0" />
    {friend(18, 48, 78, 110, P.red, 'cross', 8)}{friend(146, 48, 78, 110, P.blue, 'cross', -8, '#fff')}
    <Cut d="M130-4 96 72h20l-16 84 50-96h-22l24-64z" f={P.mustard} z={6} />
    <path d={`${star(26, 24, 8)}${star(214, 24, 8)}${star(70, 22, 5)}${star(180, 26, 5)}`} fill="#fff" />
  </>,
  heads_up: <>
    {bg('#ffc9dd')}<Cut d="M-4 156v-28q60-18 124-8t124-6v42z" f="#ffa9c8" z={-2} />
    {friend(34, 64, 76, 92, P.pool, 'oh')}
    <Strip d="M38 118Q18 96 34 58M106 118q20-22 4-60" f={P.teal} w={13} z={4} />
    <At x={72} y={46} r={-3}><Cut d={box(-44, -31, 88, 56, 8)} f={INK} z={6} /><path d={box(-37, -25, 74, 44, 4)} fill={P.honey} /><Cut d="M-20-10q12 24 38 10 2-6-2-8-16 6-28-8-8 0-8 6z" f="#fff3b0" z={2} /><Pen d="M-15-4q10 14 28 8" f={P.gold} w={2.400} /></At>
    {friend(152, 80, 60, 76, P.mustard, 'open', -3)}<Strip d="M156 124 132 92M208 124l22-30" f={P.gold} w={11} z={4} />
    <Pen d="M126 70l-6-8M138 62l-2-10M224 72l6-8" w={3.600} />
  </>,
  would_you_rather: <>
    {bg('#c7e8f2')}<Cut d="M-4 156v-28q60-22 124-10t124-8v46z" f={P.lime} z={-2} />
    <path d="M104 156q4-26-40-34l-70-4M136 156q-4-26 40-34l70-4" fill="none" stroke={P.sand} strokeWidth="15" />
    <Strip d="M120 146V22" f={P.bark} w={11} z={5} />
    <At x={98} y={42} r={-4}><Cut d="M34-15v30h-70L-52 0l16-15z" f={P.coral} z={5} /></At><At x={142} y={78} r={4}><Cut d="M-34-15v30h70L52 0 36-15z" f={P.violet} z={5} /></At>
    <At x={42} y={92}><Cut d="M-17-4h34L0 40z" f={P.wood} z={4} /><Pen d="M-9 6 5 26M9 6-5 26" f={P.bark} w={2.400} /><Cut d={dot(-10, -12, 13)} f={P.pink} /><Cut d={dot(10, -12, 13)} f={P.cream} /><Cut d={dot(0, -26, 14)} f={P.mint} /><Cut d={dot(2, -42, 5)} f={P.red} z={2} /></At>
    <At x={198} y={42} r={10}><Cut d="M-28-18Q0-34 28-18L0 40z" f={P.mustard} z={5} /><Cut d="M-28-18Q0-34 28-18l-5 9Q0-20-23-9z" f={P.wood} z={2} /><path d={`${dot(-7, 1, 6)}${dot(9, -1, 6)}${dot(1, 18, 5)}`} fill={P.red} /></At>
  </>,
  truth_or_dare: <>
    {bg('#ffb27a')}<Cut d="M-4 156v-26q60-20 124-8t124-8v42z" f="#f7925a" z={-2} />
    <Strip d="M96 150 120 78l24 72" f={P.bark} w={11} z={4} />
    <At x={120} y={74}><Cut d={dot(0, 0, 60)} f="#fff" z={6} />{wheel(8, 53, [P.red, P.mustard, P.pool, P.violet, P.green, P.pink, P.blue, P.orange])}<Cut d={dot(0, 0, 17)} f="#fff" z={3} /><Face x={0} y={-3} s={0.62} mood="open" /></At>
    <Cut d="M108 2h24l-12 24z" f={INK} z={4} />
    <At x={34} y={64} r={-12}><Cut d={box(-15, -21, 30, 42, 5)} f="#fff" z={4} /><path d={heart(0, 0, 9)} fill={P.red} /></At><At x={208} y={64} r={12}><Cut d={box(-15, -21, 30, 42, 5)} f="#fff" z={4} /><path d={star(0, 0, 12)} fill={P.gold} /></At>
    <path d={`${dot(62, 24, 4)}${dot(184, 22, 4)}`} fill="#fff" />
  </>,
  tug_of_war: <>
    {bg('#c9ecb4')}<Cut d="M96 30q3-11 14-8 8-9 18-2 12-1 12 10z" f="#fff" z={2} /><Cut d="M-4 156v-34h248v34z" f="#8fcf6a" z={-2} /><path d="M116 122h8l3 34h-14z" fill="#fff" />
    <Strip d="M40 128 24 146M68 128l10 18" f={P.brick} w={10} z={2} /><Strip d="M172 128l-10 18M200 128l16 18" f="#235cab" w={10} z={2} />
    <At x={52} y={96} r={-13}>{friend(-30, -60, 60, 94, P.red, 'open', 5)}</At><At x={188} y={96} r={13}>{friend(-30, -60, 60, 94, P.blue, 'cross', -5, '#fff')}</At>
    <Strip d="M6 104q114 14 228 0" f={P.sand} w={10} z={5} /><path d="M14 101l5 7M34 103l5 7M96 107l5 7M140 107l5 7M200 103l5 7M220 101l5 7" stroke={P.wood} strokeWidth="2.600" />
    <Cut d={dot(68, 107, 9)} f={P.brick} z={3} /><Cut d={dot(86, 108, 9)} f={P.brick} z={3} /><Cut d={dot(156, 108, 9)} f="#235cab" z={3} /><Cut d={dot(174, 107, 9)} f="#235cab" z={3} />
    <Cut d="M113 106h14v26l-7-7-7 7z" f={P.mustard} z={3} />
    <Pen d="M98 60l8 6M142 60l-8 6M120 50v10" w={4} />
  </>,
  reaction_duel: <>
    {bg('#ff9f8a')}<path d="M120 0h120v150H120z" fill="#8bbcf5" />
    <Cut d={dot(120, 92, 52, 34)} f={P.navy} z={6} /><Cut d={dot(120, 84, 44, 28)} f={P.leaf} z={0} /><Cut d={dot(120, 74, 44, 28)} f={P.green} z={-1} /><Pen d="M92 62q14-10 30-9" f="#fff" w={5} o={0.7} />
    <At x={42} y={44} r={112} s={1.15}>{hand('#ffd9b0')}</At><At x={198} y={44} r={-112} s={1.15}>{hand('#b9774a')}</At>
    <Pen d="M120 30V16M96 34 88 22M144 34l8-12" f="#fff" w={5} />
  </>,
  trivia_battle: <>
    {bg('#ffd873')}<Cut d="M-4 156v-34h248v34z" f={P.coral} z={-2} />
    <At x={120} y={74}><Strip d="M0-44v-8" f={P.bark} w={7} /><Cut d="M-44 34q8-14 8-34a36 40 0 0 1 72 0q0 20 8 34z" f={P.gold} z={6} /><path d="M-26 0a26 32 0 0 1 14-28" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".7" /><Cut d={box(-52, 32, 104, 12, 6)} f={P.rust} z={4} /><Cut d={dot(0, 50, 8)} f={INK} z={2} /><Face x={4} y={2} s={0.95} mood="open" /></At>
    <Pen d="M60 40q-12 12-12 30M46 30Q30 48 30 74M180 40q12 12 12 30M194 30q16 18 16 44" f="#fff" w={6} />
    <At x={34} y={122}><Cut d={dot(0, 8, 26, 11)} f={P.steel} /><Cut d="M-19 6a19 16 0 0 1 38 0z" f={P.red} /></At><At x={206} y={122}><Cut d={dot(0, 8, 26, 11)} f={P.steel} /><Cut d="M-19 6a19 16 0 0 1 38 0z" f={P.blue} /></At>
  </>,
};

export const me: Record<string, ReactNode> = {
  pet_pal: <>
    {bg('#ffe0b5')}<Cut d="M-4 156v-34q60-14 124-6t124-6v46z" f={P.lime} z={-2} />
    <Cut d="M92 142V74h96v68z" f={P.coral} z={5} /><Cut d={arch(114, 84, 52, 58)} f={P.plum} z={-3} />
    <Cut d="M130 142v-26q-12-10-6-24 0-10 16-10t16 10q6 14-6 24v26z" f="#fff" z={2} /><Cut d="M126 90l-4-14 12 6zM154 90l4-14-12 6z" f="#fff" z={1} /><Face x={140} y={100} s={0.62} cheeks={P.blush} />
    <Cut d="M80 80 140 26l60 54-10 10-50-44-50 44z" f={P.teal} z={6} />
    <Cut d={heart(140, 60, 9)} f={P.mustard} z={2} />
    <At x={48} y={128}><Cut d="M-22-10a22 14 0 0 1 44 0z" f={P.wood} z={2} /><Cut d="M-30-10h60l-7 22h-46z" f={P.blue} z={4} /><path d={`${dot(0, 3, 4)}${dot(-6, -3, 2.200)}${dot(0, -5, 2.200)}${dot(6, -3, 2.200)}`} fill="#fff" /></At>
    <path d={`${dot(44, 58, 9, 8)}${dot(32, 46, 4)}${dot(40, 39, 4)}${dot(50, 39, 4)}${dot(57, 47, 4)}`} fill="#eebd7f" /><path d={`${dot(216, 44, 7, 6)}${dot(207, 35, 3)}${dot(213, 30, 3)}${dot(220, 30, 3)}${dot(226, 36, 3)}`} fill="#eebd7f" />
  </>,
  quest_map: <>
    {bg('#8fd6cf')}
    <Cut d="M22 26 88 14l64 14 66-14v110l-66 14-64-14-66 12z" f={P.sand} z={7} /><path d="M88 14l64 14v110l-64-14z" fill="#e9cb9a" /><path d="M22 26 88 14v110l-66 12z" fill="#fbeace" />
    <Cut d="M34 104q14-20 26-6t20-2v24l-46 8z" f={P.lime} z={2} /><Cut d="M160 48l14-22 10 14 8-10 16 24z" f={P.violet} z={2} /><path d="M174 26l-6 9 6 2 4-4zM192 30l-4 5 4 3 3-3z" fill="#fff" /><path d="M96 36q14-8 26 0t24-2" stroke="#6fb7d6" strokeWidth="7" fill="none" strokeLinecap="round" />
    <Pen d="M44 92q16-32 42-22t38 18 30-10 28 12" f={P.red} w={5} dash="1 11" />
    <At x={42} y={92}><Cut d={dot(0, 0, 8)} f={P.mustard} /></At><At x={102} y={76}><Cut d={dot(0, 0, 7)} f={P.mustard} /></At>
    <Pen d="M190 88l14 14M204 88l-14 14" f={P.red} w={7} /><Strip d="M154 84V52" f={P.bark} w={4} /><Cut d="M155 50l24 7-24 10z" f={P.red} />
  </>,
  my_projects: <>
    {bg(P.navy)}<path d={[[24, 24], [70, 14], [112, 34], [206, 20], [226, 62], [14, 70], [150, 16]].map(([x, y]) => dot(x, y, 2.2)).join('')} fill="#fff" />
    <Cut d="M-6 156v-22q60-22 124-10t128-6v40z" f={P.violet} z={-2} />
    <At x={190} y={52}><Cut d={dot(0, 0, 26)} f={P.mustard} z={4} /><path d="M-22-13a26 26 0 0 0 0 26q22 6 44 0a26 26 0 0 0 0-26q-22 6-44 0z" fill={P.orange} /><Face x={0} y={-3} s={0.8} /><Pen d="M-32 12q-10 8 0 9 34-2 62-26 8-8-4-8" f="#fff" w={4.500} /></At>
    <Pen d="M44 122q10-60 92-66" f="#fff" w={3.500} dash="1 10" o={0.8} />
    <At x={104} y={86} r={38}><Cut d="M-17 26l-15 20 17-3zM17 26l15 20-17-3z" f={P.red} z={4} /><Cut d="M0-52q24 22 18 64l-7 20h-22l-7-20q-6-42 18-64z" f="#fff" z={5} /><path d="M0-52q12 11 17 27h-34q5-16 17-27z" fill={P.red} /><Cut d={dot(0, -6, 10)} f={P.pool} z={1} /><path d="M-9 34H9q0 14-9 26-9-12-9-26z" fill={P.orange} /><path d="M-5 34H5q0 8-5 15-5-7-5-15z" fill={P.mustard} /></At>
    <At x={40} y={110} r={-8}><Cut d={box(-26, -22, 52, 46, 5)} f={P.cream} z={5} /><Pen d="M-16-10l4 4 7-8M-16 8l4 4 7-8" f={P.green} w={4} /><Pen d="M2-8h15M2 10h15" f={P.steel} w={4} /></At>
  </>,
  locker: <>
    {bg('#ffe08a')}<Cut d="M-4 156v-26h248v26z" f={P.mustard} z={-2} />
    <Cut d={box(66, 8, 108, 134, 6)} f={P.pool} z={6} /><path d={box(76, 18, 88, 114, 4)} fill={P.deep} />
    <Cut d="M66 10 34 22v118l32 2z" f="#3fbabd" z={4} /><Pen d="M42 40l14-4M42 50l14-4M42 60l14-4" f={P.teal} w={4} /><Cut d={dot(58, 88, 4)} f={P.mustard} z={1} />
    <path d="M78 32h84" stroke={P.steel} strokeWidth="4" /><Pen d="M102 32v8M140 32v8" f={P.steel} w={4} />
    <Cut d="M88 96 98 42q4-4 8 0l12 54q-14 10-30 0z" f={P.red} z={4} /><Cut d="M126 48l14-8 14 8 6 14-8 4v24h-24V66l-8-4z" f={P.mustard} z={4} /><path d={star(140, 72, 8)} fill="#fff" />
    <path d="M78 104h84" stroke={P.teal} strokeWidth="5" /><Cut d="M84 128v-14h10q2 6 10 6t10 8zM126 128v-14h10q2 6 10 6t10 8z" f="#fff" z={3} /><path d="M84 124h30M126 124h30" stroke={P.coral} strokeWidth="4" />
    <At x={204} y={94}><Cut d="M-22 46V2q0-24 22-24T22 2v44z" f={P.violet} z={5} /><Cut d={box(-15, 14, 30, 24, 5)} f={P.lilac} z={2} /><Pen d="M-6 22h12" w={3.600} /><Pen d="M-8-20q8-14 16 0" w={5} /></At>
    <At x={18} y={40}><Cut d={star(0, 0, 11)} f="#fff" z={2} /></At>
  </>,
  achievement_showcase: <>
    {bg('#f7b267')}<path d="M120 62-30-20v60zM120 62 90-20h60zM120 62 270-20v60zM120 62-30 120v50zM120 62l150 58v50z" fill="#fbc489" />
    <Cut d="M-4 122h248v34H-4z" f={P.bark} z={-3} />
    <At x={120} y={64}><Strip d="M-28-28h-16q-4 32 26 34M28-28h16q4 32-26 34" f={P.gold} w={8} z={4} /><Cut d="M-32-40h64q2 52-24 60v14h14v14h-44V34h14V20q-26-8-24-60z" f={P.mustard} z={6} /><Cut d={box(-26, 46, 52, 13, 3)} f={INK} z={3} /><path d={star(0, -14, 15)} fill="#fff" /><path d="M-24-34q0 24 8 38" stroke={P.honey} strokeWidth="6" fill="none" strokeLinecap="round" /></At>
    <At x={44} y={88}><Cut d="M-14-34h12l6 24-10 4zM14-34H2l-6 24 10 4z" f={P.blue} z={3} /><Cut d={dot(0, 8, 19)} f="#dbe4ee" z={4} /><path d={star(0, 8, 11)} fill={P.steel} /></At>
    <At x={196} y={88}><Cut d="M-14-34h12l6 24-10 4zM14-34H2l-6 24 10 4z" f={P.red} z={3} /><Cut d={dot(0, 8, 19)} f="#e9a06c" z={4} /><path d={heart(0, 8, 9)} fill="#fff" /></At>
  </>,
};

export const teacher: Record<string, ReactNode> = {
  team_maker: <>
    {bg('#cfc3f0')}<Cut d="M-4 156v-28h248v28z" f="#b4a3e4" z={-2} />
    {friend(12, 78, 42, 78, P.red)}{friend(62, 78, 42, 78, P.red, 'open')}{friend(136, 78, 42, 78, P.pool)}{friend(186, 78, 42, 78, P.pool, 'open')}
    <Strip d="M58 70V16M182 70V16" f={P.bark} w={6} /><Cut d="M61 14h40l-9 13 9 13H61z" f={P.red} z={4} /><Cut d="M185 14h40l-9 13 9 13h-40z" f={P.pool} z={4} />
    <At x={120} y={50}><Pen d="M-16-8h26M4-15l8 7-8 7M16 10h-26M-4 3l-8 7 8 7" w={5} /></At>
  </>,
  jarvis_hq: <>
    {bg('#f6d7a7')}<Cut d={box(24, 8, 192, 96, 6)} f={P.wood} z={6} /><path d={box(33, 17, 174, 78, 3)} fill="#2c6e59" />
    <Pen d="M52 40q8-14 16 0t16 0M52 62h44" f="#cfe8dc" w={4} /><path d={star(168, 52, 20)} fill="none" stroke="#ffe08f" strokeWidth="4" strokeLinejoin="round" />
    <Cut d="M-4 118h248v38H-4z" f={P.bark} z={-3} />
    <At x={74} y={104}><Cut d="M0-16q-22-8-22 14T0 22q22-2 22-24T0-16z" f={P.red} z={4} /><Pen d="M0-16q0-10 6-13" f={P.bark} w={4} /><Cut d="M4-18q8-12 18-6-6 10-18 6z" f={P.green} z={2} /><Face x={0} y={0} s={0.7} /></At>
    <At x={164} y={116}><Cut d={box(-40, -8, 80, 16, 3)} f={P.blue} /><Cut d={box(-34, -24, 70, 16, 3)} f={P.mustard} /><Cut d={box(-38, -39, 66, 15, 3)} f={P.coral} /></At>
  </>,
  freeze_dance: <>
    {bg('#bfe3f7')}<Cut d="M-4 156v-26q60-14 124-6t124-6v38z" f="#fff" z={-2} />
    <Cut d={box(68, 14, 104, 124, 12)} f="#8fd0ee" z={6} /><path d="M78 24h30L78 78z" fill="#fff" opacity=".6" />
    <At x={120} y={80}><Strip d="M-10 26-26 48M10 26 28 40l-6 12" f={P.plum} w={11} z={2} /><Cut d={arch(-24, -40, 48, 70)} f={P.violet} /><Strip d="M-22 0-42-24M22 0l18-18-6-18" f={P.plum} w={10} z={2} /><Face x={0} y={-18} s={0.85} mood="oh" f="#fff" /></At>
    {[[34, 48, 1], [208, 40, 0.8], [30, 104, 0.6], [206, 98, 1]].map(([x, y, s]) => <At key={`${x}${y}`} x={x} y={y} s={s}><Pen d="M0-18v36M-15.500-9l31 18M-15.500 9l31-18M-5-14l5 5 5-5M-5 14l5-5 5 5" f="#fff" w={5} /></At>)}
  </>,
};
export { bunting, friend };
