// The shape of the ground in the four lands. Used twice: when the lands are sculpted
// (scripts/ludo/places.ts) and in the game, so the grass stands on the ground and not in it.
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
export const hills = (x: number, y: number) => noise(x, y) * 0.6 + noise(x * 2.3 + 5, y * 2.3) * 0.28 + noise(x * 5.1, y * 5.1 + 9) * 0.12;
export const ease = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Where the pieces wait in a yard, from its middle (the same numbers as placeOf in ludoArt.ts). */
export const PADS: [number, number][] = [[-0.95, -0.55], [0.95, -0.55], [-0.95, 1.05], [0.95, 1.05]];
export const PAD_TOP = 0.13;
/** Flat where a piece stands (also for the short game, whose two places lie between). */
export const flat = (x: number, z: number) => { let k = 1; for (const [a, b] of [...PADS, [-0.95, 0.55], [0.95, 0.55]]) k = Math.min(k, ease(0.5, 0.85, Math.hypot(x - a, z - b))); return k; };
export const levelled = (h: (x: number, z: number) => number) => (x: number, z: number) => { const k = flat(x, z); return h(x, z) * k + 0.08 * (1 - k); };
export const meadow = (x: number, z: number) => 0.07 + 0.2 * hills(x * 0.8 + 1, z * 0.8 + 7) + 0.1 * ease(1.8, 2.6, -z);
/** How far round-cornered square `h` is away (inside: below zero). */
export const rounded = (x: number, z: number, h: number, r: number) => { const a = Math.abs(x) - h + r, b = Math.abs(z) - h + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
