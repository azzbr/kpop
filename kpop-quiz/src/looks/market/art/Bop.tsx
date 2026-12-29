// Bop, the joystick friend with the red ball: the shopkeeper of the featured stall, and the gatekeeper on
// the welcome screen. He blinks, looks at the finger, and hops when he is tapped.
import { useLookAt } from './look';

export type BopMood = 'happy' | 'wow' | 'dj';

export default function Bop({ held, mood = 'happy', apron, className = '' }: { held?: string; mood?: BopMood; apron?: boolean; className?: string }) {
  const ref = useLookAt<SVGSVGElement>();
  return (
    <svg ref={ref} aria-hidden viewBox="214 12 332 338" className={`nm-bop-art ${className}`}>
      <g className="nm-bop-stick">
        <path d="M330 156 320 88" stroke="#2a1440" strokeWidth="13" strokeLinecap="round" />
        <circle cx="318" cy="66" r="35" fill="url(#nm-ball)" />
        <path d="M298 54q8-14 24-12" stroke="#ffd9d2" strokeWidth="7" strokeLinecap="round" fill="none" />
      </g>
      <path d="M270 214q-34 14-30 62" stroke="#157a74" strokeWidth="18" fill="none" strokeLinecap="round" />
      <circle cx="240" cy="280" r="13" fill="#36c4b8" />
      {!apron && <g><ellipse cx="332" cy="362" rx="104" ry="13" fill="#0b0c2b" opacity=".35" /><path d="M262 362q-4-24 26-24t28 24zM346 362q-2-24 28-24t26 24z" fill="#0f5b57" /></g>}
      <path d="M268 154q62-18 126 0l12 196H256z" fill="url(#nm-body)" />
      <path d="M272 158q58-15 118 0" stroke="#7ff5dd" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".7" />
      <path d="M286 172q46-12 92 0l3 60q-48 13-98 0z" fill="#0b0c2b" />
      <path d="M292 177q20-5 42-5l-26 60q-12-1-19-3z" fill="#fff" opacity=".07" />
      <g className="nm-bop-look">
        {mood === 'dj'
          ? <path d="M302 200q8-12 18 0M344 200q8-12 18 0" stroke="#7ff5dd" strokeWidth="8" strokeLinecap="round" fill="none" />
          : <g className="nm-blink"><path d="M312 188v15M350 188v15" stroke="#7ff5dd" strokeWidth="10.500" strokeLinecap="round" /></g>}
        {mood === 'happy' && <path d="M314 216q17 12 34 0" stroke="#7ff5dd" strokeWidth="6" fill="none" strokeLinecap="round" />}
        {mood !== 'happy' && <path d="M318 213h26q-2 14-13 14t-13-14z" fill="#7ff5dd" />}
      </g>
      {apron ? (
        <g>
          <path d="M276 258q55 12 110 0l6 92H269z" fill="#fff1cf" />
          <path d="M291 260.500l-3 89.500h16l1-87.500zM322 263l0 87h16v-87zM354 262.500l2 87.500h16l-4-90z" fill="#e5484d" />
          <path d="M262 250q68 18 138 0" stroke="#3a1840" strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M304 300h54v22q-27 14-54 0z" fill="#ffc56b" stroke="#a5621c" strokeWidth="4" strokeLinejoin="round" />
        </g>
      ) : (
        <g><circle cx="306" cy="272" r="11" fill="#ffc56b" /><circle cx="336" cy="280" r="11" fill="#ff8cc3" /><circle cx="364" cy="268" r="11" fill="#5bb4ff" /></g>
      )}
      {mood === 'dj' && <g><path d="M278 200q-8-62 54-62t54 62" stroke="#ff8cc3" strokeWidth="12" fill="none" strokeLinecap="round" /><rect x="262" y="186" width="24" height="40" rx="11" fill="#ff8cc3" /><rect x="378" y="186" width="24" height="40" rx="11" fill="#ff8cc3" /></g>}
      <g className="nm-bop-arm">
        {held
          ? <><path d="M394 214q44 2 58-30" stroke="#157a74" strokeWidth="18" fill="none" strokeLinecap="round" /><g transform="translate(466 142)" dangerouslySetInnerHTML={{ __html: held }} /><circle cx="454" cy="184" r="13" fill="#36c4b8" /></>
          : <><path d="M394 208q38-4 46-50" stroke="#157a74" strokeWidth="18" fill="none" strokeLinecap="round" /><circle cx="441" cy="152" r="14" fill="#36c4b8" /></>}
      </g>
    </svg>
  );
}
