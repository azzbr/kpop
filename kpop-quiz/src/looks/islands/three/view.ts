// Where everything stands on the screen, worked out without Three.js: the page needs it for the labels
// and buttons, also where the 3D world can't run.
import { ISLES } from './shore';
import type { Isle } from './shore';

export interface Eye { /** What it looks at. */ to: [number, number, number]; /** Up from the horizon, and round. */ pitch: number; yaw: number; far: number; fov: number; /** Moves the picture on the screen, in points. */ shift: [number, number] }
export interface Room { x: number; y: number; w: number; h: number }
export type Where = 'door' | 'sea' | Isle;
export interface Plan { w: number; h: number; at: Record<Isle, [number, number]>; raft: [number, number]; school: [number, number]; /** Side by side, two by two, or one long row. */ shape: 'wide' | 'tall' | 'strip' }

const { sin, cos, tan, max, min, hypot } = Math;
export const MIDDLE_HIGH = 0.7;

/** The islands move closer together or further apart, so they always fill the screen. */
export function planFor(w: number, h: number, room: Room = { x: 0, y: 0, w, h }): Plan {
  const a = w / h, apart = max(6.3, min(10.5, ((12.6 * room.h) / room.w - 1.3) / 1.44 - 2.65)), shape = a > 1.95 ? 'strip' : a >= 1 ? 'wide' : 'tall';
  const spots: [number, number][] = shape === 'strip' ? [[-16, 1.1], [-9.6, -1.2], [-3.2, 1.2], [3.2, -1.1], [9.6, 1.2], [16, -1.0]]
    : shape === 'wide' ? [[-7.4, -4.3], [0.1, -5.2], [7.5, -4.2], [-6.9, 4.2], [0.3, 3.7], [7.1, 4.4]]
      : [[-3.5, -apart], [3.6, -apart - 0.5], [-3.7, -0.4], [3.45, 0.2], [-3.4, apart - 0.2], [3.7, apart + 0.4]];
  const order: Isle[] = ['arcade', 'puzzle', 'quiz', 'party', 'create', 'me'], at = Object.fromEntries(order.map((i, n) => [i, spots[n]])) as Record<Isle, [number, number]>;
  return { w, h, at, shape, raft: shape === 'tall' ? [0, apart + 11.5] : [0, 15], school: shape === 'strip' ? [6.4, 4.2] : shape === 'wide' ? [3.9, 8.4] : [0, apart * 0.5] };
}

/** A place in the world → a point on the screen (and how far away it is). */
export function project(e: Eye, w: number, h: number, x: number, y: number, z: number): [number, number, number] {
  const cp = cos(e.pitch), sp = sin(e.pitch), cy = cos(e.yaw), sy = sin(e.yaw), bx = cp * sy, by = sp, bz = cp * cy; // from what it looks at to the eye
  const qx = x - e.to[0] - bx * e.far, qy = y - e.to[1] - by * e.far, qz = z - e.to[2] - bz * e.far, f = h / 2 / tan((e.fov * Math.PI) / 360);
  const right = qx * cy - qz * sy, up = -qx * sp * sy + qy * cp - qz * sp * cy, deep = max(0.01, -(qx * bx + qy * by + qz * bz));
  return [w / 2 + (right / deep) * f - e.shift[0], h / 2 - (up / deep) * f - e.shift[1], deep];
}
/** Moves the eye back until all points are inside the room, and to the side so they sit in its middle. */
function fit(e: Eye, w: number, h: number, room: Room, points: [number, number, number][]): Eye {
  const out: Eye = { ...e, shift: [0, 0] };
  let b = [0, 0, 0, 0];
  for (let i = 0; i < 16; i++) {
    b = [1e9, 1e9, -1e9, -1e9];
    for (const [x, y, z] of points) { const [a, c] = project(out, w, h, x, y, z); b = [min(b[0], a), min(b[1], c), max(b[2], a), max(b[3], c)]; }
    out.far *= max((b[2] - b[0]) / room.w, (b[3] - b[1]) / room.h);
  }
  out.shift = [(b[0] + b[2]) / 2 - (room.x + room.w / 2), (b[1] + b[3]) / 2 - (room.y + room.h / 2)];
  return out;
}
const HEIGHT: Record<Isle, number> = { arcade: 2.7, puzzle: 2.3, quiz: 2.3, party: 2.2, create: 2.0, me: 2.1 };

/** `room` = the part of the page that is free for the world (not under the bars and cards). */
export function eyeFor(where: Where, p: Plan, room: Room): Eye {
  const { w, h } = p;
  if (where === 'door') {
    const [x, z] = p.raft, tall = w < h;
    return fit({ to: [x, 0.95, z], pitch: 0.16, yaw: tall ? 0.06 : 0.12, far: 9, fov: 30, shift: [0, 0] }, w, h, room, [[x - 1.15, 0, z], [x + 1.15, 0, z], [x, 0, z + 1.1], [x, 1.98, z]]);
  }
  if (where === 'sea') {
    const pts = ISLES.flatMap(i => { const [x, z] = p.at[i]; return [[x - 2.6, 0, z], [x + 2.6, 0, z], [x, 0, z + 2.75], [x, HEIGHT[i], z - 0.7]] as [number, number, number][]; });
    return fit({ to: [0, 0, 0], pitch: p.shape === 'tall' ? 0.8 : p.shape === 'strip' ? 0.5 : 0.7, yaw: 0, far: 40, fov: 24, shift: [0, 0] }, w, h, room, pts);
  }
  const [x, z] = p.at[where];
  return fit({ to: [x, MIDDLE_HIGH, z], pitch: 0.44, yaw: 0.0, far: 14, fov: 26, shift: [0, 0] }, w, h, room, [[x - 2.55, 0, z], [x + 2.55, 0, z], [x, 0, z + 2.6], [x, HEIGHT[where] + 0.1, z - 0.6]]);
}

/** The box an island takes on the screen: the button that opens it. */
export function boxOf(isle: Isle, e: Eye, p: Plan): { x: number; y: number; w: number; h: number } {
  const [x, z] = p.at[isle], l = project(e, p.w, p.h, x - 2.5, 0, z)[0], r = project(e, p.w, p.h, x + 2.5, 0, z)[0], top = project(e, p.w, p.h, x, HEIGHT[isle] * 0.92, z - 0.6)[1], low = project(e, p.w, p.h, x, 0, z + 2.5)[1];
  return { x: l, y: top, w: r - l, h: low - top };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** On the way from one view to another: up and over, not straight through the sea. */
export function between(a: Eye, b: Eye, t: number): Eye {
  const lift = sin(t * Math.PI), way = hypot(a.to[0] - b.to[0], a.to[2] - b.to[2]);
  return { to: [mix(a.to[0], b.to[0], t), mix(a.to[1], b.to[1], t), mix(a.to[2], b.to[2], t)], pitch: mix(a.pitch, b.pitch, t) + lift * min(0.12, way * 0.01), yaw: mix(a.yaw, b.yaw, t), far: Math.exp(mix(Math.log(a.far), Math.log(b.far), t)) * (1 + lift * min(0.16, way * 0.012)), fov: mix(a.fov, b.fov, t), shift: [mix(a.shift[0], b.shift[0], t), mix(a.shift[1], b.shift[1], t)] };
}
