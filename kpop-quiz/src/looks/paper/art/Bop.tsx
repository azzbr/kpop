// Bop, the little joystick friend with the red ball. Drawn on a 250 × 330 sheet, feet near the bottom.
import { Cut, Pen, Strip } from './kit';
import { INK, P, box, dot } from './shapes';

export type BopPose = 'run' | 'stand' | 'wave' | 'cheer' | 'sit' | 'hold' | 'point' | 'slice' | 'pilot';

const LIMB = P.deep;
const LEGS: Record<BopPose, string> = {
  run: 'M96 238 58 284l-26-4M158 240l20 48-12 28', stand: 'M96 240v66l-16 4M152 240v66l16 4', wave: 'M96 240v66l-16 4M152 240v66l16 4',
  cheer: 'M94 240 78 300l-18 2M154 240l18 58 18 2', sit: 'M92 240 60 262l-6 34M156 240l32 22 6 34', hold: 'M96 240v66l-16 4M152 240v66l16 4',
  point: 'M96 240v66l-16 4M152 240v66l16 4', slice: 'M92 240 54 286l-22 14M158 240l34 40 4 30', pilot: '',
};
const ARMS: Record<BopPose, string> = {
  run: 'M62 168 24 192l-10-34M186 168l36-34 16 22', stand: 'M62 166 34 200l8 24M186 166l28 34-8 24', wave: 'M62 166 32 196l22 18M186 166l34-30-4-40',
  cheer: 'M62 164 28 126l4-34M186 164l34-38-4-34', sit: 'M62 168 40 208l22 18M186 168l22 40-22 18', hold: 'M60 172 30 214l6 34M188 172l30 42-6 34',
  point: 'M62 166 32 196l22 18M186 166l44-14 24-10', slice: 'M62 166 30 140l-2-30M186 166l38-30 14-26', pilot: 'M62 172 40 204l14 12M186 172l22 32-14 12',
};

/** The body on its own is what never changes; `dj` puts headphones on, `band` a ninja's headband. */
export default function Bop({ pose = 'stand', dj, band, asleep }: { pose?: BopPose; dj?: boolean; band?: boolean; asleep?: boolean }) {
  return (
    <g className="pt-bop-body">
      <Strip d={LEGS[pose]} f={LIMB} w={17} z={4} />
      <g className="pt-bop-head">
        <Strip d="M120 122 126 66" f={INK} w={13} z={3} />
        <Cut d={dot(128, 42, 38)} f={P.red} z={5} />
        <Pen d="M104 32q8-18 28-18" f="#ffb3a3" w={8} />
      </g>
      <Cut d="M62 120q60-22 122 0l10 124q-66 24-140 0z" f={P.bop} z={6} />
      <Cut d="M78 136q46-14 92 0l4 60q-48 14-100 0z" f={P.ice} z={-2} />
      {band && <><Cut d="M60 122q62-20 126 0l1 16q-62-20-128 0z" f={P.red} /><Cut d="M60 128 24 112l8 16-14 12 42 0z" f={P.red} /></>}
      <g className="pt-gaze">
        <g className="pt-eyes">
          {asleep ? <path d="M96 164q9 8 18 0M136 164q9 8 18 0" stroke={INK} strokeWidth="7" strokeLinecap="round" fill="none" /> : <path d="M104 153v17M144 153v17" stroke={INK} strokeWidth="11" strokeLinecap="round" />}
        </g>
        <Pen d="M106 184q18 14 38 0" w={7} />
      </g>
      <Cut d={dot(92, 224, 10)} f={P.mustard} z={2} /><Cut d={dot(122, 228, 10)} f={P.red} z={2} /><Cut d={dot(152, 224, 10)} f="#fff" z={2} />
      <Strip d={ARMS[pose]} f={LIMB} w={16} z={4} />
      {dj && (
        <g>
          <Strip d="M58 162Q50 96 124 92T190 162" f={P.plum} w={13} />
          <Cut d={box(38, 142, 30, 50, 13)} f={P.violet} z={4} /><Cut d={box(180, 142, 30, 50, 13)} f={P.violet} z={4} />
        </g>
      )}
    </g>
  );
}
