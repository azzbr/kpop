// Small cut-paper signs (32 × 32) for buttons and tags. Always next to words, so they are decoration.
import type { ReactNode } from 'react';
import { Cut, Pen } from './kit';
import { INK, P, arch, box, dot, heart, star } from './shapes';

const ICONS = {
  coin: <><Cut d={dot(16, 15, 13)} f={P.gold} z={1.500} /><path d={dot(16, 15, 9)} fill={P.mustard} /><Pen d="M12 12q1-3 4-3" f="#fff" w={2.400} /></>,
  star: <><Cut d={star(16, 16, 15, 0.52)} f={P.gold} z={1.500} /><path d={star(16, 16.300, 10.500, 0.52)} fill={P.mustard} /></>,
  flame: <><Cut d="M16 1q11 9 11 18a11 11 0 0 1-22 0q0-6 5-10 0 5 3 6 0-8 3-14z" f={P.red} z={1.500} /><path d="M16 14q6 5 6 9a6 6 0 0 1-12 0q0-3 3-5 1 2 2 2 0-3 1-6z" fill={P.mustard} /></>,
  heartFull: <Cut d={heart(16, 16, 12)} f={P.red} z={1.500} />,
  heart: <path d={heart(16, 16, 11.500)} fill="#fff" stroke={INK} strokeWidth="2.800" strokeLinejoin="round" />,
  back: <Pen d="M19 6 9 16l10 10M10 16h14" w={4.500} />,
  family: <><Cut d={arch(2, 9, 12, 20)} f={P.teal} z={1} /><Cut d={arch(18, 9, 12, 20)} f={P.violet} z={1} /><Cut d={arch(10.500, 17, 11, 12)} f={P.mustard} z={1} /><path d="M6 14v2M10 14v2M22 14v2M26 14v2M14.500 21.500v1.500M17.500 21.500v1.500" stroke={INK} strokeWidth="1.800" strokeLinecap="round" /></>,
  phone: <><Cut d={box(8, 2, 16, 28, 3, 0)} f={INK} z={1.500} /><path d={box(10.500, 5, 11, 19, 1, 0)} fill={P.sky} /><Pen d="M16 9v8M12.500 14l3.500 3.500 3.500-3.500" f={P.teal} w={2.600} /><path d={dot(16, 27, 1.300)} fill="#fff" /></>,
  apple: <><Cut d="M16 10Q4 5 4 16q0 13 12 13t12-13Q28 5 16 10z" f={P.red} z={1.500} /><Pen d="M16 10q0-5 3-7" f={P.bark} w={2.600} /><Cut d="M18 8q4-6 9-3-3 5-9 3z" f={P.green} z={0.500} /></>,
  letter: <><Cut d={box(2, 6, 28, 21, 2, 0)} f="#fff" z={1.500} /><path d="M3 7l13 11L29 7" fill="none" stroke={P.coral} strokeWidth="2.800" strokeLinejoin="round" /></>,
  tick: <><Cut d={dot(16, 15, 13.500)} f={P.leaf} z={1.500} /><Pen d="M9.500 15.500l5 5 8.500-10" f="#fff" w={4} /></>,
  spy: <><Cut d="M3 14q13 5 26 0l-3-3-2-7q-8 4-16 0l-2 7z" f={P.coral} z={1} /><Cut d={dot(10, 20, 5.500)} f={P.steel} z={0.500} /><Cut d={dot(22, 20, 5.500)} f={P.steel} z={0.500} /><path d={`${dot(10, 20, 3)}${dot(22, 20, 3)}`} fill={P.ice} /><Pen d="M15 19.500q1-1 2 0" w={2} /></>,
} satisfies Record<string, ReactNode>;
export type IconName = keyof typeof ICONS;

export default function Icon({ name, size = 30 }: { name: IconName; size?: number }) {
  return <svg className="pt-icon" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">{ICONS[name]}</svg>;
}
