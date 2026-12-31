// Where a hidden snowflake or pumpkin may lie: along its edge of the screen, but not on a button.
export interface Box { x: number; y: number; w: number; h: number }

/** The largest part of any of these boxes that would lie under `a` (0 = none, 1 = a whole one). */
export const covered = (a: Box, list: Box[]) => list.reduce((most, b) => Math.max(most, (Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))) / (b.w * b.h)), 0);

/** How far to move it: not at all if it covers little, else the shortest way along its edge, else further into the screen, else the place that covers least. */
export function freeSpot(home: Box, busy: Box[], w: number, h: number, along: 'x' | 'y', enough = 0.06): [number, number] {
  let best: [number, number] = [0, 0], least = covered(home, busy);
  if (least <= enough) return best;
  const step = 14, far = Math.max(w, h);
  for (let deep = 0; deep <= 260; deep += deep ? 28 : 70) for (let d = 0; d < far; d += step) for (const s of d ? [d, -d] : [0]) {
    const [dx, dy] = along === 'x' ? [s, deep ? -deep : 0] : [deep, s], b = { ...home, x: home.x + dx, y: home.y + dy };
    if (b.x < 4 || b.y < 4 || b.x + b.w > w - 4 || b.y + b.h > h - 4) continue;
    const c = covered(b, busy); if (c < least - 0.02) { least = c; best = [dx, dy]; } if (c <= enough) return [dx, dy];
  }
  return best;
}
