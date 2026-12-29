// Main Street: one house for every room. 170 × 230, standing on y = 224. `snow` goes on the roofs in winter.
import type { ReactNode } from 'react';
import type { Category } from '../../../components/home/tiles';
import { At, Cut, Face, Pen, Strip } from './kit';
import { INK, P, arch, box, dot, star } from './shapes';

const lit = (x: number, y: number, w = 20, h = 24) => <><path d={box(x, y, w, h, 3)} fill="#ffe59b" /><path d={`M${x + w / 2} ${y + 1}v${h - 2}M${x + 1} ${y + h / 2}h${w - 2}`} stroke={P.gold} strokeWidth="2.400" /></>;
const awning = (x: number, y: number, n: number, w: number, f: string) => <><Cut d={`M${x} ${y}h${n * w}v16${`a${w / 2} ${w / 2} 0 0 1 ${-w} 0`.repeat(n)}z`} f="#fff" z={4} />{Array.from({ length: Math.ceil(n / 2) }, (_, i) => <path key={i} d={`M${x + i * 2 * w} ${y}h${w}v16a${w / 2} ${w / 2} 0 0 1 ${-w} 0z`} fill={f} />)}</>;
const Snow = ({ d }: { d: string }) => <Cut d={d} f="#fff" z={2} />;

const HOUSES: Partial<Record<Category, (snow: boolean) => ReactNode>> = {
  arcade: snow => <>
    <Strip d="M85 62 90 30" f={INK} w={9} z={3} /><Cut d={dot(92, 20, 17)} f={P.red} z={4} /><Pen d="M82 14q4-7 11-7" f="#ffb3a3" w={4.500} />
    <Cut d="M36 74h98l-8-20H44z" f={P.deep} z={3} />
    <Cut d="M14 72h142v152H14z" f={P.coral} z={6} />
    <Cut d={box(28, 84, 114, 46, 8)} f={P.navy} z={2} /><Face x={85} y={100} s={1.15} f={P.mint} />
    <path d={[24, 41, 58, 75, 95, 112, 129, 146].map(x => dot(x, 78, 3.200)).join('')} fill={P.honey} />
    {awning(17, 138, 8, 17, P.pool)}
    <Cut d={arch(58, 160, 54, 64)} f={P.plum} z={-3} /><path d="M85 162v62" stroke={P.violet} strokeWidth="3" /><path d={`${dot(78, 196, 3.500)}${dot(92, 196, 3.500)}`} fill={P.mustard} />
    <Cut d={box(24, 178, 24, 32, 3)} f={P.mustard} z={2} /><Cut d={box(122, 178, 24, 32, 3)} f={P.green} z={2} /><path d={`${star(36, 194, 8)}${star(134, 194, 8)}`} fill="#fff" />
    {snow && <Snow d="M4 74q6-12 20-8 8-8 20-2 10-6 20 0 10-6 18 0 10-6 20 0 12-6 22 2 12-6 22 0 16-4 20 8-6 9-18 4-10 8-22 2-12 8-24 0-12 8-24 1-12 6-24-1-18 8-30-6z" />}
  </>,
  puzzle: snow => <>
    <Cut d="M20 224V92h42q-8-28 23-28t23 28h42v44q26-6 26 18t-26 18v52z" f={P.violet} z={6} />
    <Cut d="M120 32h18v36l-18-14z" f={P.lilac} z={2} /><path d="M22 96 85 46l62 50z" fill={P.violet} /><Cut d="M6 96 85 30l79 66-10 11-69-55-69 55z" f={P.plum} z={5} />
    <Cut d={dot(85, 88, 15)} f="#ffe59b" z={-1} /><path d="M85 74v28M71 88h28" stroke={P.gold} strokeWidth="2.600" />
    {lit(32, 122, 26, 28)}{lit(112, 122, 26, 28)}
    <Cut d={arch(62, 152, 46, 72)} f={P.mustard} z={2} /><Face x={85} y={180} s={0.85} /><path d={dot(99, 200, 3)} fill={INK} />
    <Cut d="M34 172h12q-3-10 5-10t5 10h8v14q9-3 9 5t-9 5v12H34z" f={P.pink} t="translate(-10 6) scale(.9)" />
    {snow && <Snow d="M2 100 85 26l83 74q-8 10-16 2-10 4-14-6-12 2-15-8-12 1-14-9-12 0-15-9-7-4-9-6-3 4-9 7-4 9-15 8-3 9-15 9-3 9-14 7-5 10-15 5-7 6-15 0z" />}
  </>,
  quiz: snow => <>
    <Strip d="M85 40V12" f={P.bark} w={5} /><Cut d="M87 10h30l-8 8 8 8H87z" f={P.red} z={2} />
    <Cut d="M50 80V56l35-26 35 26v24z" f={P.gold} z={4} />
    <Cut d="M12 78h146v146H12z" f={P.mustard} z={6} /><Cut d="M4 86 85 54l81 32v10H4z" f={P.rust} z={4} />
    <Cut d={dot(85, 120, 27)} f="#fff" z={4} /><Strip d="M76 113q0-10 9-10t9 9q0 6-6 9-3 2-3 5" f={P.violet} w={7} z={1} /><path d={dot(85, 137, 4)} fill={P.violet} />
    {lit(24, 112, 24, 30)}{lit(122, 112, 24, 30)}
    <Cut d="M50 160h70v64H50z" f={P.cream} z={2} /><Cut d={arch(66, 168, 38, 56)} f={P.teal} z={-2} /><path d="M85 170v54" stroke={P.pool} strokeWidth="2.600" /><path d={`${dot(79, 200, 2.600)}${dot(91, 200, 2.600)}`} fill={P.mustard} />
    <Cut d="M22 224v-40h20v40zM128 224v-40h20v40z" f={P.honey} z={2} /><path d="M24 192h16M24 204h16M130 192h16M130 204h16" stroke={P.gold} strokeWidth="3" />
    {snow && <Snow d="M-2 92 85 48l87 44q-6 10-16 4-10 8-20 0-12 6-20-4-14 4-31-10-17 14-31 10-8 10-20 4-10 8-20 0-10 6-16-4z" />}
  </>,
  party: snow => <>
    <Strip d="M85 40V10" f={P.bark} w={5} /><Cut d="M87 8l28 8-28 9z" f={P.mustard} z={2} />
    <Cut d="M85 34q38 40 76 54v136H9V88q38-14 76-54z" f="#fff" z={6} />
    <path d="M85 34q14 18 22 58l10 132H53L63 92q8-40 22-58zM85 34Q46 78 34 90l-9 134H9V88q38-14 76-54zM85 34q39 44 51 56l9 134h16V88Q123 74 85 34z" fill={P.pool} />
    <Cut d={`M4 88h162v10${'a13.500 12 0 0 1-27 0'.repeat(6)}z`} f={P.red} z={4} /><path d={`M31 88h27v10a13.500 12 0 0 1-27 0zM85 88h27v10a13.500 12 0 0 1-27 0zM139 88h27v10a13.500 12 0 0 1-27 0z`} fill={P.honey} />
    <Cut d="M85 128q-30 40-32 96h64q-2-56-32-96z" f={P.plum} z={-3} /><Cut d="M85 128q-20 60-42 72l8 24q34-30 34-96zM85 128q20 60 42 72l-8 24q-34-30-34-96z" f={P.red} />
    <Face x={85} y={196} s={0.8} f={P.honey} />
    <At x={26} y={140}><Pen d="M0 22q-4 20 2 60" w={2} /><Cut d={dot(0, 0, 16, 20)} f={P.mustard} z={3} /></At><At x={148} y={150}><Pen d="M0 20q4 20-2 54" w={2} /><Cut d={dot(0, 0, 14, 18)} f={P.pink} z={3} /></At>
    {snow && <Snow d="M85 28q16 24 32 34-8 8-16 0-8 10-16 0-8 10-16 0-8 8-16 0 16-10 32-34z" />}
  </>,
  create: snow => <>
    <At x={130} y={92} r={9}><Cut d="M-13-52h26v96h-26z" f={P.mustard} z={5} /><path d="M-4-52h8v96h-8z" fill={P.honey} /><Cut d="M-13-52H13L0-82z" f={P.sand} z={0} /><path d="M-5.500-70h11L0-82z" fill={INK} /></At>
    <Cut d="M14 96 56 58v38l42-38v38l58-22v150H14z" f={P.teal} z={6} />
    <path d="M22 96 50 70v26zM64 96l28-26v26z" fill={P.sky} />
    <Cut d={box(28, 112, 74, 44, 5)} f="#ffe59b" z={-1} /><path d="M65 113v42" stroke={P.gold} strokeWidth="2.600" /><Strip d="M38 142q10-26 20-6t18-12 16 6" f={P.coral} w={6} z={1} />
    <Cut d={arch(108, 146, 40, 78)} f={P.coral} z={2} /><path d={dot(140, 190, 3)} fill={INK} /><Face x={128} y={170} s={0.72} />
    <At x={56} y={194}><Cut d="M-30 0q0-24 30-24t32 22q0 12-14 10-10-2-10 6 0 12-14 12Q-30 26-30 0z" f={P.sand} z={3} /><path d={dot(-14, -6, 5.500)} fill={P.red} /><path d={dot(2, -13, 5.500)} fill={P.mustard} /><path d={dot(17, -7, 5.500)} fill={P.blue} /><path d={dot(-17, 9, 5.500)} fill={P.green} /></At>
    {snow && <Snow d="M8 98 56 52l3 40 41-40 3 38 57-20q4 12-6 14-8 10-18 6-12 10-22 4-10 8-20 0-12 10-22 0-8 8-18 2-10 10-20 2-14 8-26 0z" />}
  </>,
};

export default function House({ id, snow }: { id: Category; snow: boolean }) {
  return <svg viewBox="-6 0 186 230" aria-hidden="true" focusable="false" className="pt-house">{HOUSES[id]?.(snow)}</svg>;
}
