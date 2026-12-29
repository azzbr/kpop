// The colours of Big Shapes and the few parts every picture is made of. A picture is a flat drawing in
// a 200 × 200 box that may run over its right and bottom edge: the block it sits in cuts it off.
// Groups named k-… are the loose parts: they lean, hop or peek out while a block is pressed (shapes.css).
export const K = '#121212', W = '#ffffff', C = '#2743e3', O = '#ff5a1f', Y = '#ffd400', L = '#b8ec3c', P = '#ff8fc4', V = '#8b3ff0', T = '#14b8a0', M = '#e9ebf5';
/** Second tones, for the inside of a shape. */
export const C2 = '#1a2fb5', S = '#9db4ff', O2 = '#ff9566', Y2 = '#ffb000', L2 = '#8cc21c', P2 = '#ff5fa8', V2 = '#6a25c9', T2 = '#0b8a78', R = '#ff3d5a', G = '#178a4a', G2 = '#0e6a37', CR = '#f4ffd9', D = '#3a3a46';

export const dot = (x: number, y: number, r: number, fill: string) => <circle cx={x} cy={y} r={r} fill={fill} />;
/** A thick line with round ends. */
export const line = (d: string, stroke: string, w: number, dash?: string) => <path d={d} stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray={dash} />;
export const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />;

/** Two eyes and a smile, `s` = 1 for a shape about 70 wide. */
export const face = (x: number, y: number, s = 1, colour = K) => (
  <g className="k-face">
    <g className="k-blink">{dot(x - 13 * s, y, 6 * s, colour)}{dot(x + 13 * s, y, 6 * s, colour)}</g>
    {line(`M${x - 11 * s} ${y + 15 * s}q${11 * s} ${11 * s} ${22 * s} 0`, colour, 5 * s)}
  </g>
);
/** Pips like on a dice, instead of numbers. */
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
export const pips = (n: number, x: number, y: number, gap: number, r: number, fill = K) => <>{PIPS[n].map(([a, b], i) => <circle key={i} cx={x + a * gap} cy={y + b * gap} r={r} fill={fill} />)}</>;

export const STAR = 'M50 3 63.5 34.200 97.500 37.300 71.800 59.800 79.400 93 50 75.500 20.600 93 28.200 59.800 2.500 37.300 36.500 34.200Z';
export const HEART = 'M50 91C14 63 4 46 4 30 4 14 16 6 28 6c10 0 18 6 22 15C54 12 62 6 72 6c12 0 24 8 24 24 0 16-10 33-46 61Z';
/** Star or heart, `size` wide with its middle at x, y. */
export const sign = (d: string, x: number, y: number, size: number, fill: string, turn = 0) => <path d={d} fill={fill} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size / 100}) translate(-50 -50)`} />;
/** A sparkle with four points. */
export const spark = (x: number, y: number, r: number, fill: string) => <path d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`} fill={fill} />;
