// Tiny Town: a calm building toy on a floating island. Pure rules: what stands where, what joins up,
// and the friends' wishes (each one is granted once, for good, and brings a new thing to build).
import type { Guest } from './cloudCafeLogic';

export const SIZE = 9;
export const KINDS = ['grass', 'road', 'house', 'tree', 'flowers', 'water', 'lamp', 'shop', 'fountain', 'windmill', 'playground', 'lighthouse', 'clock', 'wheel', 'balloon'] as const;
export type Kind = (typeof KINDS)[number];
export const MAX_FLOORS = 4;
export const ROOFS = 6;
/** One square: what it is, how many floors (houses), which colour (houses, shops), and for a road: over water? */
export interface Tile { kind: Kind; floors: number; color: number; bridge?: boolean }
export type Town = Tile[];

const grass = (): Tile => ({ kind: 'grass', floors: 0, color: 0 });
export const newTown = (): Town => Array.from({ length: SIZE * SIZE }, grass);
export const at = (t: Town, x: number, y: number): Tile | undefined => (x < 0 || y < 0 || x >= SIZE || y >= SIZE ? undefined : t[y * SIZE + x]);
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
export const sidesOf = (i: number) => SIDES.map(([dx, dy]) => [(i % SIZE) + dx, Math.floor(i / SIZE) + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < SIZE && y < SIZE).map(([x, y]) => y * SIZE + x);

/** Puts something on a square. Returns false when nothing changes. Building a house on a house adds a floor. */
export function build(t: Town, i: number, kind: Kind, color = 0): boolean {
  const now = t[i];
  if (kind === 'house' && now.kind === 'house') { if (now.floors >= MAX_FLOORS) return false; now.floors++; return true; }
  if (kind === 'road' && now.kind === 'water') { t[i] = { kind: 'road', floors: 0, color: 0, bridge: true }; return true; }
  if (now.kind === kind) return false;
  // Taking a bridge away leaves the water.
  if (kind === 'grass' && now.bridge) { t[i] = { kind: 'water', floors: 0, color: 0 }; return true; }
  t[i] = { kind, floors: kind === 'house' ? 1 : 0, color: kind === 'house' || kind === 'shop' ? color % ROOFS : 0 };
  return true;
}

// ── looking at the town ──
export const count = (t: Town, kind: Kind) => t.filter(q => q.kind === kind).length;
const isWater = (q: Tile) => q.kind === 'water' || !!q.bridge;
const near = (t: Town, i: number, test: (q: Tile) => boolean) => sidesOf(i).filter(k => test(t[k])).length;
/** Biggest group of squares that touch each other. */
export function biggest(t: Town, test: (q: Tile) => boolean): number {
  const seen = new Set<number>(); let best = 0;
  t.forEach((q, i) => { if (seen.has(i) || !test(q)) return; const todo = [i]; seen.add(i); let n = 0; while (todo.length) { const k = todo.pop()!; n++; for (const m of sidesOf(k)) if (!seen.has(m) && test(t[m])) { seen.add(m); todo.push(m); } } best = Math.max(best, n); });
  return best;
}
/** For every road network: what stands beside it. Best score of `rate`. */
function bestRoad(t: Town, rate: (beside: Tile[]) => number): number {
  const seen = new Set<number>(); let best = 0;
  t.forEach((q, i) => {
    if (seen.has(i) || q.kind !== 'road') return;
    const todo = [i], beside = new Set<number>(); seen.add(i);
    while (todo.length) for (const m of sidesOf(todo.pop()!)) { if (t[m].kind === 'road') { if (!seen.has(m)) { seen.add(m); todo.push(m); } } else beside.add(m); }
    best = Math.max(best, rate([...beside].map(k => t[k])));
  });
  return best;
}
const has = (tiles: Tile[], kind: Kind) => tiles.filter(q => q.kind === kind).length;
const beside = (t: Town, kind: Kind, test: (q: Tile) => boolean, n = 1) => t.reduce((best, q, i) => (q.kind === kind ? Math.max(best, Math.min(n, near(t, i, test))) : best), 0);

export interface Wish { id: string; who: Guest; text: string; need: number; have: (t: Town) => number; gives?: Kind }
/** In this order. Ids are saved: never rename them. */
export const WISHES: Wish[] = [
  { id: 'home', who: 'cat', text: 'Can you build a house for me?', need: 1, have: t => count(t, 'house') },
  { id: 'path', who: 'fox', text: 'Let’s have a road, four squares long!', need: 4, have: t => biggest(t, q => q.kind === 'road') },
  { id: 'street', who: 'cat', text: 'Three houses along one road, please!', need: 3, have: t => bestRoad(t, b => has(b, 'house')), gives: 'lamp' },
  { id: 'trees', who: 'panda', text: 'I love shade. Plant five trees!', need: 5, have: t => count(t, 'tree') },
  { id: 'pond', who: 'frog', text: 'A pond of four squares would be a dream!', need: 4, have: t => biggest(t, isWater), gives: 'shop' },
  { id: 'shop', who: 'monkey', text: 'I want to open a shop by the road!', need: 1, have: t => bestRoad(t, b => has(b, 'shop')) },
  { id: 'tall', who: 'unicorn', text: 'Build a house with three floors. Tap a house again!', need: 3, have: t => Math.max(0, ...t.map(q => q.floors)), gives: 'fountain' },
  { id: 'blooms', who: 'unicorn', text: 'Six flower beds, for the smell!', need: 6, have: t => count(t, 'flowers') },
  { id: 'park', who: 'panda', text: 'A fountain with trees or flowers on three sides!', need: 3, have: t => beside(t, 'fountain', q => q.kind === 'tree' || q.kind === 'flowers', 3), gives: 'windmill' },
  { id: 'bridge', who: 'frog', text: 'Lead a road across the water: a bridge!', need: 1, have: t => t.filter(q => q.bridge).length },
  { id: 'lights', who: 'fox', text: 'Four lamps by the road, so it isn’t dark!', need: 4, have: t => bestRoad(t, b => has(b, 'lamp')), gives: 'playground' },
  { id: 'play', who: 'monkey', text: 'A playground next to two houses!', need: 2, have: t => beside(t, 'playground', q => q.kind === 'house', 2) },
  { id: 'village', who: 'cat', text: 'Ten houses! Then we are a real village.', need: 10, have: t => count(t, 'house'), gives: 'clock' },
  { id: 'lake', who: 'frog', text: 'Make the pond a lake: nine squares!', need: 9, have: t => biggest(t, isWater), gives: 'lighthouse' },
  { id: 'coast', who: 'fox', text: 'A lighthouse with water on two sides!', need: 2, have: t => beside(t, 'lighthouse', isWater, 2) },
  { id: 'centre', who: 'panda', text: 'A clock tower and two shops on the same road!', need: 3, have: t => bestRoad(t, b => Math.min(1, has(b, 'clock')) + Math.min(2, has(b, 'shop'))), gives: 'wheel' },
  { id: 'fair', who: 'monkey', text: 'Put a big wheel next to a shop!', need: 1, have: t => beside(t, 'wheel', q => q.kind === 'shop'), gives: 'balloon' },
  { id: 'full', who: 'unicorn', text: 'Fill the whole island. Not one empty square!', need: SIZE * SIZE, have: t => t.length - count(t, 'grass') },
];
const FIRST: Kind[] = ['road', 'house', 'tree', 'flowers', 'water'];
/** What she can build after `granted` wishes. */
export const kindsFor = (granted: number): Kind[] => [...FIRST, ...WISHES.slice(0, granted).flatMap(w => (w.gives ? [w.gives] : []))];
export const wishAt = (granted: number): Wish | undefined => WISHES[granted];
export const progress = (t: Town, w: Wish) => Math.min(w.need, w.have(t));

// ── saving: three characters a square ──
export const pack = (t: Town) => t.map(q => KINDS.indexOf(q.kind).toString(36) + q.floors + (q.bridge ? 9 : q.color)).join('');
export function unpack(s: unknown): Town {
  const t = newTown();
  if (typeof s !== 'string' || s.length !== t.length * 3) return t;
  for (let i = 0; i < t.length; i++) {
    const kind = KINDS[parseInt(s[i * 3], 36)], floors = Number(s[i * 3 + 1]), color = Number(s[i * 3 + 2]);
    if (!kind || Number.isNaN(floors) || Number.isNaN(color)) return newTown();
    t[i] = { kind, floors: kind === 'house' ? Math.max(1, Math.min(MAX_FLOORS, floors)) : 0, color: color < ROOFS ? color : 0, ...(kind === 'road' && color === 9 ? { bridge: true } : {}) };
  }
  return t;
}
