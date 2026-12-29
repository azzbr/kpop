// The cloud cat: a small cloud with ears. Drawn on a 230 × 230 sheet.
import { Cut, Pen } from './kit';
import { INK, P } from './shapes';

const BODY = 'M44 200q-22-10-14-34-14-24 10-40 2-30 34-30 22-20 48-4 34-4 40 24 28 10 18 40 10 32-20 44z';

export default function CloudCat({ asleep, bowl }: { asleep?: boolean; bowl?: boolean }) {
  return (
    <g>
      <g className="pt-tail"><Cut d="M160 180q50-2 46-48-4-20-22-10 10 26-26 34z" f={P.mist} /></g>
      <Cut d="M58 108 50 62l38 24zM136 88l38-26-8 46z" f="#fff" /><path d="M63 94l-4-18 17 11zM150 89l15-10-3 18z" fill={P.blush} />
      <Cut d={BODY} f={P.cloud} z={5} />
      <Pen d="M46 150q-4-14 10-20M172 178q8-10 2-22" f={P.mist} w={5} />
      <ellipse cx="70" cy="157" rx="11" ry="7" fill={P.blush} /><ellipse cx="150" cy="157" rx="11" ry="7" fill={P.blush} />
      <g className="pt-gaze">
        <g className="pt-eyes">{asleep ? <path d="M80 140q8 7 16 0M124 140q8 7 16 0" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" /> : <path d="M88 133v13M132 133v13" stroke={INK} strokeWidth="10" strokeLinecap="round" />}</g>
        <Pen d="M101 155q4.500 6 9 0q4.500 6 9 0" w={4.5} />
      </g>
      {bowl && <Cut d="M60 196h100l-12 28H72z" f={P.red} z={4} />}
    </g>
  );
}
