// Things that stand around in the town: trees, a lamp, a snowman, the fortune teller, the sleeping eggs, a peg.
import { At, Cut, Face, Pen, Strip } from './kit';
import { INK, P, box, dot } from './shapes';

export const Fir = ({ x, y, s = 1, snow, f = P.leaf }: { x: number; y: number; s?: number; snow?: boolean; f?: string }) => (
  <At x={x} y={y} s={s}><Cut d="M-7-14H7V4H-7z" f={P.bark} /><Cut d="M0-86 40-12h-80z" f={f} z={4} /><Cut d="M0-112 33-46h-66z" f={f} z={4} /><Cut d="M0-134 25-78h-50z" f={f} z={4} />
    {snow && <><Cut d="M0-134 14-103q-6 6-10-1-5 7-10 0-4 5-8 1z" f="#fff" z={1.500} /><Pen d="M-24-50q8 6 14 0M10-50q8 5 14-1M-30-16q9 6 16 0M12-15q9 6 18 0" f="#fff" w={6} /></>}</At>
);
export const Tree = ({ x, y, s = 1, f = P.green }: { x: number; y: number; s?: number; f?: string }) => (
  <At x={x} y={y} s={s}><Cut d="M-6-50H6V4H-6z" f={P.bark} /><Cut d="M-34-60q-12-26 10-36 6-26 30-20 26-4 28 20 18 14 4 34-8 16-36 14-28 4-36-12z" f={f} z={5} /><Pen d="M-14-78q8-8 16 0M8-92q8-6 14 2" f="#fff" w={4} o={0.4} /></At>
);
export const Lamp = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <At x={x} y={y} s={s}><Strip d="M0 0V-104" f={INK} w={7} z={3} /><Cut d="M-12-132h24l-5 26H-7z" f={P.honey} /><Cut d="M-15-134Q0-150 15-134z" f={INK} z={2} /><Cut d="M-14 0q2-10 14-10T14 0z" f={INK} z={2} /></At>
);
export const Snowman = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <At x={x} y={y} s={s}><Strip d="M-34-58-62-84M34-58l28-20" f={P.bark} w={6} /><Cut d={dot(0, -34, 44, 40)} f="#fff" z={5} /><Cut d={dot(0, -92, 30)} f="#fff" z={5} /><Face x={0} y={-98} s={0.9} /><Cut d="M-3-92 22-86-3-83z" f={P.orange} z={1} />
    <Strip d="M-25-68q25 14 50 0M16-62l6 28" f={P.red} w={11} z={3} /><path d={`${dot(0, -46, 4)}${dot(0, -28, 4)}`} fill={INK} /><Cut d="M-32-116h64v8h-64zM-20-148h40v34h-40z" f={P.plum} z={3} /><path d="M-20-124h40v8h-40z" fill={P.mustard} /></At>
);
/** A folded paper fortune teller: pick a corner. */
export const FortuneTeller = () => (
  <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
    <g transform="translate(60 62)">
      {[[0, P.red, '#ff8a70'], [90, P.mustard, '#ffe59b'], [180, P.pool, '#8fe0de'], [270, P.violet, '#c5a9ea']].map(([r, a, b]) => (
        <g key={r as number} transform={`rotate(${r})`}><Cut d="M0 0-28-26 0-56l28 30z" f={a as string} z={4} /><path d="M0 0-28-26 0-56z" fill={b as string} /></g>
      ))}
      <path d={`${dot(-12, -28, 4)}${dot(28, -10, 4)}${dot(28, 10, 4)}${dot(-10, 28, 4)}${dot(0, 32, 4)}${dot(10, 28, 4)}`} fill={INK} opacity=".001" />
      <Cut d={dot(0, 0, 15)} f="#fff" z={2} /><Face x={0} y={-3} s={0.56} mood="open" />
    </g>
  </svg>
);
/** A wooden peg that holds a tag on the string. */
export const Peg = ({ f = P.wood }: { f?: string }) => <svg className="pt-peg" viewBox="0 0 16 34" aria-hidden="true" focusable="false"><Cut d={box(3, 1, 10, 30, 3, 0)} f={f} z={1.500} /><path d="M8 3v26M3 13h10" stroke={P.bark} strokeWidth="1.800" /></svg>;
