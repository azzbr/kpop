// Where everything stands on the screen, worked out without Three.js: the page needs it for the signs
// and buttons, also where the 3D world can't run. Both worlds use the same places on the screen: in the
// city they stand in the water, in the sky they float, further away or closer by.

export const ISLES = ['arcade', 'puzzle', 'quiz', 'party', 'create', 'me'] as const;
export type Isle = (typeof ISLES)[number];
export const WORLDS = ['city', 'sky'] as const;
export type WorldId = (typeof WORLDS)[number];

export interface Eye { /** What it looks at. */ to: [number, number, number]; /** Up from the horizon, and round. */ pitch: number; yaw: number; far: number; fov: number; /** Moves the picture on the screen, in points. */ shift: [number, number] }
export interface Room { x: number; y: number; w: number; h: number }
export type Where = 'door' | 'sea' | Isle;
export type Shape = 'side' | 'up' | 'phone' | 'flat';
/** A place in the world: its middle on the ground, and how big one step of its model is (models are 50 wide). */
export interface Spot { x: number; y: number; z: number; s: number }
export interface Plan { w: number; h: number; shape: Shape; world: WorldId; at: Record<Isle, Spot>; /** The same on the screen: the middle, and half the width. */ on: Record<Isle, { x: number; y: number; r: number }>; school: { x: number; y: number }; home: Eye }

const { sin, cos, tan, atan, max, min, hypot, PI } = Math;
/** The water lies this far below the eye. */
export const SEA = -90;
/** How high a place is, in steps of its model. */
export const HIGH: Record<WorldId, Record<Isle, number>> = { city: { arcade: 32, puzzle: 62, quiz: 50, party: 26, create: 36, me: 38 }, sky: { arcade: 27, puzzle: 40, quiz: 33, party: 32, create: 34, me: 25 } };

/** The six places inside the free part of the page (0–1), and half their width in parts of `unit`. */
const LAYOUT: Record<Shape, { fov: number; horizon: number; unit: (r: Room) => number; at: Record<Isle, [number, number, number]>; school: [number, number] }> = {
  side: { fov: 32, horizon: 0.27, unit: r => min(r.w, r.h * 1.95), school: [0.545, 0.93], at: { arcade: [0.415, 0.70, 0.1], puzzle: [0.535, 0.4, 0.077], quiz: [0.755, 0.385, 0.08], party: [0.66, 0.715, 0.104], create: [0.925, 0.425, 0.076], me: [0.9, 0.745, 0.094] } },
  up: { fov: 46, horizon: 0.112, unit: r => min(r.w, r.h * 0.98), school: [0.2, 0.53], at: { quiz: [0.26, 0.17, 0.165], puzzle: [0.735, 0.19, 0.165], create: [0.24, 0.405, 0.165], arcade: [0.735, 0.42, 0.185], party: [0.69, 0.65, 0.195], me: [0.675, 0.885, 0.2] } },
  phone: { fov: 50, horizon: 0.1, unit: r => min(r.w, r.h * 0.66), school: [0.18, 0.52], at: { quiz: [0.25, 0.165, 0.185], puzzle: [0.75, 0.18, 0.185], create: [0.25, 0.4, 0.185], arcade: [0.75, 0.415, 0.205], party: [0.7, 0.645, 0.22], me: [0.685, 0.88, 0.225] } },
  flat: { fov: 28, horizon: 0.24, unit: r => min(r.w, r.h * 3.4), school: [0.4, 0.95], at: { arcade: [0.255, 0.72, 0.068], puzzle: [0.385, 0.44, 0.058], party: [0.53, 0.74, 0.07], quiz: [0.655, 0.44, 0.06], me: [0.8, 0.74, 0.066], create: [0.925, 0.45, 0.058] } },
};
/** `open` = the part of the page between the bar and the cards. */
export function planFor(w: number, h: number, shape: Shape, world: WorldId, open: Room = { x: 0, y: 0, w, h }): Plan {
  const L = LAYOUT[shape], half = tan((L.fov * PI) / 360), pitch = atan((0.5 - L.horizon) * 2 * half), f = h / 2 / half, u = L.unit(open), far = 850;
  // The eye is at 0, 0, 0 and looks down a little.
  const home: Eye = { to: [0, -sin(pitch) * far, -cos(pitch) * far], pitch, yaw: 0, far, fov: L.fov, shift: [0, 0] };
  const at = {} as Plan['at'], on = {} as Plan['on'];
  for (const i of ISLES) {
    const [a, b, r] = L.at[i], px = open.x + a * open.w, py = open.y + b * open.h, right = (px - w / 2) / f, up = (h / 2 - py) / f, len = hypot(right, up, 1);
    const dx = right / len, dy = (up * cos(pitch) - sin(pitch)) / len, dz = (-up * sin(pitch) - cos(pitch)) / len;
    // On the water, or in the air at a distance that fits its height on the page.
    const k = world === 'city' ? SEA / min(dy, -0.02) : 430 + 760 * (1 - b) ** 1.15;
    at[i] = { x: dx * k, y: dy * k, z: dz * k, s: ((r * u) / f) * (k / len) / 25 }; on[i] = { x: px, y: py, r: r * u };
  }
  return { w, h, shape, world, at, on, school: { x: open.x + L.school[0] * open.w, y: open.y + L.school[1] * open.h }, home };
}

/** A place in the world → a point on the screen (and how far away it is). */
export function project(e: Eye, w: number, h: number, x: number, y: number, z: number): [number, number, number] {
  const cp = cos(e.pitch), sp = sin(e.pitch), cy = cos(e.yaw), sy = sin(e.yaw), bx = cp * sy, by = sp, bz = cp * cy; // from what it looks at to the eye
  const qx = x - e.to[0] - bx * e.far, qy = y - e.to[1] - by * e.far, qz = z - e.to[2] - bz * e.far, f = h / 2 / tan((e.fov * PI) / 360);
  const right = qx * cy - qz * sy, up = -qx * sp * sy + qy * cp - qz * sp * cy, deep = max(0.01, -(qx * bx + qy * by + qz * bz));
  return [w / 2 + (right / deep) * f - e.shift[0], h / 2 - (up / deep) * f - e.shift[1], deep];
}
/** Moves the eye back until all points are inside the room, and to the side so they sit in its middle. */
export function fit(e: Eye, w: number, h: number, room: Room, points: [number, number, number][]): Eye {
  const out: Eye = { ...e, shift: [0, 0] };
  let b = [0, 0, 0, 0];
  for (let i = 0; i < 14; i++) {
    b = [1e9, 1e9, -1e9, -1e9];
    for (const [x, y, z] of points) { const [a, c] = project(out, w, h, x, y, z); b = [min(b[0], a), min(b[1], c), max(b[2], a), max(b[3], c)]; }
    out.far *= max((b[2] - b[0]) / room.w, (b[3] - b[1]) / room.h);
  }
  out.shift = [(b[0] + b[2]) / 2 - (room.x + room.w / 2), (b[1] + b[3]) / 2 - (room.y + room.h / 2)];
  return out;
}

/** `room` = the part of the page that is free for one island. */
export function eyeFor(where: Where, p: Plan, room: Room): Eye {
  if (where === 'sea') return p.home;
  // From the front door she looks at the same world from further back, and the horizon lies lower.
  if (where === 'door') { const e = p.home, far = e.far + 260, pitch = e.pitch * 0.42; return { ...e, to: [p.shape === 'side' || p.shape === 'flat' ? 150 : 40, -sin(pitch) * e.far + 26, -cos(pitch) * e.far], pitch, far }; }
  const { x, y, z, s } = p.at[where], t = HIGH[p.world][where] * s, r = 25 * s, city = p.world === 'city';
  return fit({ to: [x, y + t * 0.3, z], pitch: city ? 0.34 : 0.2, yaw: x > 0 ? -0.16 : 0.16, far: 150 * s, fov: 30, shift: [0, 0] }, p.w, p.h, room, [[x - r, y, z], [x + r, y, z], [x, y, z + r], [x, y + t, z], ...(city ? [] : [[x, y - 0.55 * r, z] as [number, number, number]])]);
}
/** The hero, looked at with an eye of its own: it stands in the front of the page and moves with it. */
export const heroEye = (w: number, h: number, room: Room, turn = 0.1): Eye => fit({ to: [0, 0.95, 0], pitch: turn, yaw: 0, far: 6, fov: 24, shift: [0, 0] }, w, h, room, [[-0.62, 0, 0.1], [0.5, 0, 0.1], [0, 0, 0.35], [0, 1.96, 0]]);

/** The box an island takes on the screen: the button that opens it, with its sign along the lower edge. Where they stand above each other, a box ends below the sign of the one behind. */
export function boxOf(isle: Isle, p: Plan): Room {
  const { x, y, r } = p.on[isle], foot = y + r * 0.42, up = min(1.5, 0.5 + HIGH[p.world][isle] / 42); let top = y - r * up;
  for (const o of ISLES) { const q = p.on[o], sign = q.y + q.r * 0.42; if (o !== isle && sign < foot - 40 && Math.abs(q.x - x) < q.r + r - 20) top = max(top, sign + 2); }
  return { x: x - r, y: top, w: r * 2, h: foot - top };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixRoom = (a: Room, b: Room, t: number): Room => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
/** On the way from one view to another: a little up and over. */
export function between(a: Eye, b: Eye, t: number): Eye {
  const lift = sin(t * PI), way = hypot(a.to[0] - b.to[0], a.to[2] - b.to[2]);
  return { to: [mix(a.to[0], b.to[0], t), mix(a.to[1], b.to[1], t), mix(a.to[2], b.to[2], t)], pitch: mix(a.pitch, b.pitch, t) + lift * min(0.1, way * 0.0003), yaw: mix(a.yaw, b.yaw, t), far: Math.exp(mix(Math.log(a.far), Math.log(b.far), t)), fov: mix(a.fov, b.fov, t), shift: [mix(a.shift[0], b.shift[0], t), mix(a.shift[1], b.shift[1], t)] };
}
