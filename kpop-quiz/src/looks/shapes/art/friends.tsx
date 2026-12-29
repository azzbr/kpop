// The two characters of our own, Bop and the cloud cat, and the snowman who is only here in winter.
// Their eyes follow the finger (useWatch sets --lx and --ly from -1 to 1), they blink, and they answer a tap.
import { C, K, L, O, P, R, W, Y, box, dot, line, sign, STAR } from './bits';

/** Bop, the joystick: the ball leans to where the finger is. */
export function Bop({ dj = false, smile = false }: { dj?: boolean; smile?: boolean }) {
  return (
    <svg className="shp-bop" viewBox="0 0 200 250" aria-hidden="true">
      {dj && line('M12 178v-30a88 92 0 0 1 176 0v30', K, 13)}
      <g className="k-stick">{box(86, 56, 28, 96, 8, K)}{dot(100, 48, 47, O)}{dj && sign(STAR, 100, 48, 46, Y)}</g>
      <g className="k-body">
        {box(10, 120, 180, 130, 42, C)}
        <g className="k-blink">{dot(64, 172, 19, W)}{dot(136, 172, 19, W)}<g className="k-eyes">{dot(64, 172, 9.500, K)}{dot(136, 172, 9.500, K)}</g></g>
        {smile || dj ? <path d="M74 200h52a26 26 0 0 1-52 0z" fill={W} /> : line('M80 204q20 17 40 0', W, 8)}
        {dj && <>{box(-10, 150, 34, 62, 17, P)}{box(176, 150, 34, 62, 17, P)}</>}
      </g>
    </svg>
  );
}

/** The cloud cat. Asleep until somebody taps it. */
export function CloudCat({ mood = 'awake' }: { mood?: 'awake' | 'asleep' | 'happy' }) {
  const shut = mood !== 'awake';
  return (
    <svg className="shp-cat" viewBox="0 0 200 170" aria-hidden="true">
      <g className="k-up"><path d="M52 66 46 14l42 32zM120 46l40-32-8 52z" fill={W} /><path d="M59 52l-3-20 17 13zM133 45l16-13-4 20z" fill={P} /></g>
      <g className="k-body">
        {dot(102, 104, 66, W)}{dot(42, 124, 38, W)}{dot(162, 124, 38, W)}{dot(72, 146, 34, W)}{dot(134, 146, 34, W)}
        <g className="k-face">
          {shut ? line(mood === 'happy' ? 'M68 98q10-14 20 0M116 98q10-14 20 0' : 'M68 92q10 10 20 0M116 92q10 10 20 0', K, 6) : <g className="k-blink">{dot(79, 94, 9.500, K)}{dot(125, 94, 9.500, K)}{dot(82, 91, 3.200, W)}{dot(128, 91, 3.200, W)}</g>}
          {mood === 'asleep' ? <ellipse cx="102" cy="118" rx="7" ry="6" fill={O} /> : <ellipse cx="102" cy="121" rx="13" ry={mood === 'happy' ? 17 : 13} fill={O} />}
          {dot(56, 114, 9.500, P)}{dot(148, 114, 9.500, P)}
        </g>
      </g>
    </svg>
  );
}

export function Snowman() {
  return (
    <svg className="shp-snowman" viewBox="0 0 200 220" aria-hidden="true">
      {line('M34 128-8 92M-2 74l-6 18-20 0M166 128l42-44M206 64l2 20 20-2', K, 9)}
      {dot(100, 190, 88, W)}
      <g className="k-lean">
        {dot(100, 82, 56, W)}
        {box(64, -26, 72, 54, 10, K)}{box(64, 6, 72, 14, 0, O)}{box(46, 18, 108, 17, 8.500, K)}
        <g className="k-face"><g className="k-blink">{dot(80, 74, 7, K)}{dot(120, 74, 7, K)}</g><path d="M96 84l52 10-50 9q-9-8-2-19z" fill={O} />{line('M78 108q20 15 42 2', K, 5.500)}</g>
      </g>
      {line('M58 126q42 22 84 0', R, 21)}{line('M132 134l14 42', R, 21)}
      {dot(92, 172, 7, K)}{dot(92, 200, 7, K)}
    </svg>
  );
}

/** Autumn's guest. */
export function Pumpkin() {
  return (
    <svg className="shp-snowman" viewBox="0 0 200 220" aria-hidden="true">
      {line('M100 60q0-26 18-34', L, 16)}
      <g className="k-lean"><ellipse cx="52" cy="146" rx="56" ry="82" fill="#e0480f" /><ellipse cx="148" cy="146" rx="56" ry="82" fill="#e0480f" /><ellipse cx="100" cy="146" rx="60" ry="88" fill={O} />
        <g className="k-face"><path d="M50 128l18-28 18 28zM114 128l18-28 18 28z" fill={K} /><path d="M46 156h108q-10 44-54 44t-54-44z" fill={K} /><path d="M78 156h18v14H78z" fill={O} /></g></g>
    </svg>
  );
}
