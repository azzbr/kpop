// Her pet, all six kinds, at every stage: 0 asleep in its egg, basket or ball of wool, 1 baby … 4 super (a cape and a crown).
// Drawn on a 230 × 230 sheet, sitting at the bottom.
import type { ReactNode } from 'react';
import { At, Cut, Pen, Strip } from './kit';
import { INK, P, dot, star } from './shapes';

const SIZE = [0.94, 0.72, 0.84, 0.96, 0.96];
const EGG = 'M115 62c44 0 66 60 66 94 0 36-28 56-66 56s-66-20-66-56c0-34 22-94 66-94z';

/** Closed eyes, a small smile: sleeping. */
const Zzz = ({ y }: { y: number }) => <><Pen d={`M88 ${y}q9 8 18 0M124 ${y}q9 8 18 0`} w={6} /><Pen d={`M108 ${y + 20}q7 6 14 0`} w={4.5} /><ellipse cx="80" cy={y + 14} rx="9" ry="6" fill={P.blush} /><ellipse cx="150" cy={y + 14} rx="9" ry="6" fill={P.blush} /></>;
const Awake = ({ y, gap = 22, beak }: { y: number; gap?: number; beak?: boolean }) => (
  <g className="pt-gaze">
    <g className="pt-eyes"><path d={`M${115 - gap} ${y - 6}v13M${115 + gap} ${y - 6}v13`} stroke={INK} strokeWidth="10" strokeLinecap="round" /></g>
    {beak ? <Cut d={`M98 ${y + 10}q17-12 34 0L115 ${y + 28}z`} f={P.orange} /> : null}
  </g>
);
const cheeks = (y: number, x = 45) => <><ellipse cx={115 - x} cy={y} rx="10" ry="6.500" fill={P.blush} /><ellipse cx={115 + x} cy={y} rx="10" ry="6.500" fill={P.blush} /></>;

type Draw = (stage: number) => ReactNode;
const PETS: Record<string, { nest: ReactNode; draw: Draw; crown: [number, number] }> = {
  chick: {
    crown: [115, 62],
    nest: <><Cut d={EGG} f={P.cream} z={6} /><path d={`${dot(82, 112, 8)}${dot(146, 100, 10)}${dot(116, 84, 6)}${dot(70, 178, 7)}${dot(156, 184, 9)}`} fill={P.honey} /><Zzz y={142} /></>,
    draw: s => <>
      {s >= 3 && <Cut d="M168 150q42-10 42-52-20 0-28 16-2-14-14-18-10 30 0 54z" f={P.gold} z={4} />}
      <Strip d="M94 196v14l-12 4M136 196v14l12 4" f={P.orange} w={9} />
      {s >= 3 ? <Cut d="M92 66q-6-26 10-24 4-18 16-8 16-8 16 10 14 2 4 22z" f={P.red} /> : <Strip d="M115 64q-10-18 2-26M121 64q6-14 18-14" f={P.gold} w={7} />}
      <Cut d="M115 58q66 0 70 76 2 68-70 68t-70-68q4-76 70-76z" f={P.mustard} z={6} /><Cut d={dot(115, 164, 40, 32)} f={P.cream} z={0} />
      <g className="pt-tail"><Cut d="M50 124q-32 12-24 48 24 0 34-22z" f={P.honey} z={4} /></g><Cut d="M180 124q32 12 24 48-24 0-34-22z" f={P.honey} z={4} />
      <Awake y={104} beak />{cheeks(124, 50)}
      {s === 1 && <Cut d="M40 160l16 12 14-14 16 14 15-14 14 14 15-14 14 14 15-14 14 14 17-12q0 54-75 54t-75-54z" f="#fff" z={5} />}
    </>,
  },
  dragon: {
    crown: [115, 60],
    nest: <><Cut d={EGG} f="#bfe8b4" z={6} /><path d="M64 120l14-12 14 12-14 12zM138 96l12-10 12 10-12 10zM100 82l10-9 10 9-10 9zM70 186l12-10 12 10-12 10zM140 188l12-10 12 10-12 10z" fill={P.green} /><Zzz y={142} /></>,
    draw: s => <>
      <g className="pt-tail"><Cut d="M160 176q54 12 52-44l14-4-20-26-16 28 11 3q0 22-34 10z" f="#48b277" z={4} /></g>
      {s >= 2 && <><Cut d={s >= 3 ? 'M54 128Q22 116 6 66q20 4 26 14 2-14 14-24 14 26 20 56z' : 'M54 134q-26-6-36-40 14 2 20 10 2-10 10-16 10 18 14 36z'} f={P.coral} z={4} /><Cut d={s >= 3 ? 'M176 128q32-12 48-62-20 4-26 14-2-14-14-24-14 26-20 56z' : 'M176 134q26-6 36-40-14 2-20 10-2-10-10-16-10 18-14 36z'} f={P.coral} z={4} /></>}
      <Cut d="M78 72 66 40l30 18zM152 72l12-32-30 18z" f={P.mustard} /><Cut d="M103 56l12-20 12 20z" f={P.leaf} />
      <Cut d="M115 52q58 0 60 58-2 18-10 26 14 20 14 40 0 34-64 34t-64-34q0-20 14-40-8-8-10-26 2-58 60-58z" f="#48b277" z={6} /><Cut d="M115 142q38 0 40 34 0 32-40 32t-40-32q2-34 40-34z" f="#d9f2b8" z={0} /><Pen d="M84 164h62M82 182h66" f="#a9d98c" w={4} />
      <Cut d={dot(115, 122, 34, 18)} f="#7fd09a" z={2} /><Pen d="M105 118v2M125 118v2M100 129q15 9 30 0" w={5} /><Awake y={94} gap={28} />{cheeks(120, 48)}
      <Strip d="M70 204h22M138 204h22" f="#48b277" w={15} z={3} />
    </>,
  },
  bunny: {
    crown: [115, 74],
    nest: <><Cut d="M78 116Q64 60 82 44q18 18 18 66zM152 116q14-56-4-72-18 18-18 66z" f="#fbd0e2" z={4} /><path d="M82 106q-6-32 2-46 9 16 8 44zM148 106q6-32-2-46-9 16-8 44z" fill={P.pink} /><Cut d={dot(115, 140, 58, 44)} f="#fbd0e2" /><Zzz y={132} /><Cut d="M36 156h158l-16 56H52z" f={P.wood} z={6} /><path d="M42 172h146M47 190h136M74 158l6 54M115 158v54M156 158l-6 54" stroke={P.bark} strokeWidth="4" /><Strip d="M36 158h158" f="#d79a66" w={12} /></>,
    draw: s => <>
      <Cut d={s === 1 ? 'M80 86Q62 56 78 36q22 12 24 44z' : 'M80 86Q52 30 74 6q28 18 28 74z'} f="#fbd0e2" z={4} /><Cut d={s === 1 ? 'M150 86q18-30 2-50-22 12-24 44z' : 'M150 86q28-56 6-80-28 18-28 74z'} f="#fbd0e2" z={4} />
      <path d={s === 1 ? 'M84 78q-8-16 0-30 10 10 11 28zM146 78q8-16 0-30-10 10-11 28z' : 'M83 76q-16-34-6-54 14 18 18 50zM147 76q16-34 6-54-14 18-18 50z'} fill={P.pink} />
      <Cut d="M115 70q54 0 56 50 0 14-6 22 16 18 14 38-2 30-64 30t-64-30q-2-20 14-38-6-8-6-22 2-50 56-50z" f="#fbd0e2" z={6} /><Cut d={dot(115, 184, 34, 24)} f="#fff" z={0} />
      <Awake y={112} /><Cut d="M108 124h14l-7 8z" f={P.rose} z={1} /><Pen d="M115 132v4q-7 8-14 2M115 136q7 8 14 2" w={4} />{cheeks(130)}
      <Cut d={dot(78, 204, 24, 11)} f="#fff" /><Cut d={dot(152, 204, 24, 11)} f="#fff" />{s >= 2 && <Cut d="M98 160q-14-10-14 2t14 4l17-4 17 4q14 8 14-4t-14-2l-17 2z" f={P.violet} z={2} />}
    </>,
  },
  kitty: {
    crown: [115, 60],
    nest: <><g className="pt-tail"><Strip d="M168 194q34 6 38-24" f="#f7a650" w={15} /></g><Cut d="M74 104 66 66l34 20zM156 104l8-38-34 20z" f="#f7a650" /><Cut d={dot(115, 150, 68, 62)} f={P.coral} z={6} /><Pen d="M56 130q50-44 118 2M50 156q60-40 130 4M58 184q50-34 112 0M82 98q-26 60 10 108M128 90q38 56-2 118" f="#ffb39e" w={5} /><Cut d={dot(115, 146, 44, 30)} f="#f7a650" z={2} /><Zzz y={140} /></>,
    draw: s => <>
      <g className="pt-tail"><Strip d="M166 186q44 0 40-46-2-18-16-14" f="#f7a650" w={18} z={4} /></g>
      <Cut d="M66 96 58 40l46 30zM164 96l8-56-46 30z" f="#f7a650" z={4} /><path d="M72 82l-5-26 23 16zM158 82l5-26-23 16z" fill={P.blush} />
      <Cut d="M115 58q60 0 62 54-2 22-14 32 16 18 14 38-2 28-62 28t-62-28q-2-20 14-38-12-10-14-32 2-54 62-54z" f="#f7a650" z={6} /><Cut d={dot(115, 184, 32, 24)} f={P.cream} z={0} />
      {s >= 2 && <Pen d="M115 62v18M100 64l3 14M130 64l-3 14M58 116l14 3M172 116l-14 3M60 172l14 2M170 172l-14 2" f={P.rust} w={6} />}
      <Awake y={106} /><Cut d="M109 119h12l-6 7z" f={P.rose} z={1} /><Pen d="M115 126q-6 9-13 2M115 126q6 9 13 2" w={4} /><Pen d="M72 122l-22-4M72 130l-22 4M158 122l22-4M158 130l22 4" w={3} o={0.7} />{cheeks(128, 40)}
      <Cut d={dot(84, 206, 20, 10)} f={P.cream} /><Cut d={dot(146, 206, 20, 10)} f={P.cream} />{s >= 3 && <><Strip d="M82 152q33 14 66 0" f={P.pool} w={9} /><Cut d={dot(115, 165, 9)} f={P.mustard} z={2} /></>}
    </>,
  },
  puppy: {
    crown: [115, 62],
    nest: <><Cut d={dot(115, 134, 62, 50)} f="#d6a46b" /><Cut d="M62 104q-34 6-26 58 22 6 34-30zM168 104q34 6 26 58-22 6-34-30z" f={P.bark} z={4} /><Zzz y={128} /><Cut d={dot(115, 142, 8, 6)} f={INK} z={1} /><Cut d="M34 156h162l-16 56H50z" f={P.pool} z={6} /><Pen d="M52 172q12-8 24 0t26 0 26 0 26 0 26 0" f={P.mint} w={5} /><Strip d="M34 158h162" f={P.teal} w={12} /></>,
    draw: s => <>
      <g className="pt-tail"><Strip d="M168 178q36-6 34-42" f="#d6a46b" w={17} z={4} /></g>
      <Cut d="M115 58q60 0 62 56-2 20-14 30 16 18 14 38-2 28-62 28t-62-28q-2-20 14-38-12-10-14-30 2-56 62-56z" f="#d6a46b" z={6} /><Cut d={dot(115, 186, 32, 23)} f={P.cream} z={0} />
      {s >= 2 && <path d={dot(140, 100, 23, 25)} fill={P.wood} opacity=".75" />}
      <Cut d="M66 72q-42 8-36 70 28 10 44-46zM164 72q42 8 36 70-28 10-44-46z" f={P.bark} z={5} />
      <Awake y={102} gap={24} /><Cut d={dot(115, 130, 28, 19)} f={P.cream} z={2} /><Cut d={dot(115, 122, 10, 7)} f={INK} z={1} /><Cut d="M108 140h16v10q-8 10-16 0z" f={P.rose} z={1} /><Pen d="M115 129v6q-8 8-15 1M115 135q8 8 15 1" w={4} />
      <Cut d={dot(82, 206, 21, 10)} f={P.cream} /><Cut d={dot(148, 206, 21, 10)} f={P.cream} />{s >= 2 && <><Strip d="M80 156q35 14 70 0" f={P.red} w={9} /><Cut d={dot(115, 170, 9)} f={P.mustard} z={2} /></>}
    </>,
  },
  unicorn: {
    crown: [92, 66],
    nest: <><Cut d={EGG} f="#e6dafb" z={6} /><path d={`${star(80, 116, 12)}${star(148, 98, 14)}${star(112, 84, 8)}${star(74, 184, 10)}${star(154, 186, 12)}`} fill={P.violet} opacity=".55" /><Zzz y={142} /></>,
    draw: s => <>
      <g className="pt-tail"><Cut d="M166 180q26 4 24-26 0-26 26-24-6 10-4 26 2 44-40 44z" f={P.pink} z={4} /><Cut d="M168 190q38 8 34-34-8 30-34 24z" f={P.pool} z={1} /></g>
      <Cut d="M80 84 70 50l30 20zM150 84l10-34-30 20z" f="#e6dafb" z={4} />
      <Cut d="M115 62q56 0 58 52-2 20-12 30 16 18 14 38-2 28-60 28t-60-28q-2-20 14-38-10-10-12-30 2-52 58-52z" f="#e6dafb" z={6} />
      <Cut d={s === 1 ? 'M104 68 116 38l10 30z' : 'M102 70 118 8l14 62z'} f={P.mustard} z={4} />{s > 1 && <Pen d="M108 52l18 6M112 36l12 4" f={P.gold} w={4} />}
      <Cut d="M126 62q34-8 46 22 8 26-6 44-14-12-10-32-22-2-30-34z" f={P.pink} z={3} />{s >= 2 && <Cut d="M104 62q-34-10-48 20 0 14 6 22 10-22 30-22 12-6 12-20z" f={P.pool} z={3} />}{s >= 3 && <Cut d="M168 120q16 30-2 50-14-16-8-44z" f={P.mustard} z={2} />}
      <Awake y={112} /><Cut d={dot(115, 140, 30, 17)} f="#fff" z={2} /><Pen d="M105 136v2M125 136v2M104 146q11 7 22 0" w={4.5} />{cheeks(132, 46)}
      <Strip d="M78 200h20M132 200h20" f={P.violet} w={16} z={3} />
    </>,
  },
};

export default function Pet({ species, stage }: { species: string; stage: number }) {
  const pet = PETS[species] ?? PETS.chick, s = SIZE[stage] ?? 1;
  if (stage === 0) return <At x={115 - 115 * s} y={212 - 212 * s} s={s}>{pet.nest}</At>;
  const [cx, cy] = pet.crown;
  return (
    <At x={115 - 115 * s} y={212 - 212 * s} s={s}>
      {stage >= 4 && <Cut d="M76 140Q34 176 26 212h178q-8-36-50-72z" f={P.red} z={5} />}
      {pet.draw(stage)}
      {stage >= 4 && <At x={cx} y={cy} r={-5}><Cut d="M-28 6-32-24l17 11L0-32l15 19 17-11-4 30z" f={P.mustard} z={4} /><path d={`${dot(-14, -3, 4)}${dot(0, -5, 4.500)}${dot(14, -3, 4)}`} fill={P.red} /></At>}
    </At>
  );
}

/** The food bowl next to it, full or waiting to be filled. */
export const Bowl = ({ full }: { full?: boolean }) => <>{full && <Cut d="M14 26a34 20 0 0 1 68 0z" f={P.wood} z={2} />}<Cut d="M4 26h88L80 58H16z" f={P.red} z={4} /><Pen d="M34 42h28" f="#fff" w={5} /></>;
