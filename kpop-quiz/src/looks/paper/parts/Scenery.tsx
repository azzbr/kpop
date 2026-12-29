// The hill with the little town on it, along the bottom of the welcome screen.
import House from '../art/houses';
import { Cut, Pen } from '../art/kit';
import { P, dot } from '../art/shapes';
import { Fir, Tree } from '../art/things';

export default function Scenery({ snow }: { snow: boolean }) {
  return (
    <div className="pt-scenery" aria-hidden="true">
      <svg className="pt-far" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" focusable="false">
        <g className="pt-pop pt-pop-1"><Cut d="M-20 440V150q200-120 430-40t400-60 420 50 410-30v400z" f="#8fd0d3" z={-5} /></g>
        <g className="pt-pop pt-pop-2"><Cut d="M-20 440V250q220-110 480-50t480-40 700 10v300z" f={snow ? '#e9f4f8' : P.lime} z={-5} />
          {[[230, 252, 1], [330, 240, 0.8], [1290, 214, 1], [1390, 214, 0.75]].map(([x, y, s]) => snow ? <Fir key={x} x={x} y={y} s={s} snow f={s < 0.9 ? P.teal : P.leaf} /> : <Tree key={x} x={x} y={y} s={s} f={s < 0.9 ? P.leaf : P.green} />)}</g>
      </svg>
      <div className="pt-skyline">{(['quiz', 'arcade', 'party', 'puzzle', 'create'] as const).map(id => <House key={id} id={id} snow={snow} />)}</div>
      <svg className="pt-near" viewBox="0 0 1600 200" preserveAspectRatio="xMidYMax slice" focusable="false">
        <Cut d="M-20 220V70q240-70 520-20t520-10 620 0v200z" f={P.mustard} z={-5} />
        <Cut d="M-20 220v-86q300-70 640-20t560-10 460 0v140z" f={P.coral} z={-5} />
        {snow ? <Pen d="M120 104q14-10 28 0M300 86q14-10 28 0M1220 84q14-10 28 0M1420 92q14-10 28 0M620 90q14-10 28 0" f="#fff" w={7} />
          : [[180, 74, '#fff'], [430, 58, P.pink], [1130, 62, '#fff'], [1400, 66, P.pink], [900, 66, P.honey]].map(([x, y, f]) => <g key={x as number}><Pen d={`M${x} ${y}v24`} f={P.leaf} w={5} /><Cut d={`${dot(+x - 8, +y - 2, 8)}${dot(+x + 8, +y - 2, 8)}${dot(+x, +y - 11, 8)}${dot(+x, +y + 6, 8)}`} f={f as string} z={2} /><path d={dot(+x, +y - 2, 5)} fill={P.gold} /></g>)}
      </svg>
    </div>
  );
}
