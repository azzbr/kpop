// What the eye needs beyond the rules, shared by the drawn table and the 3D one: how every ball is turned
// (so that its number rolls), balls that drop into a pocket, and the pictures of the balls.
import { alpha, canvas, circle, dark, light, TAU } from '../art/kit';
import type { Ctx } from '../art/kit';
import { POCKETS } from './poolPhysics';
import type { Ball, Sight, Spin } from './poolPhysics';

export type Cloth = 'green' | 'blue' | 'red' | 'violet';
export const CLOTHS: { id: Cloth; name: string; color: string; glow: string }[] = [{ id: 'blue', name: 'Blue', color: '#0f63a8', glow: '#2fb8ff' }, { id: 'green', name: 'Green', color: '#0f7a4c', glow: '#3dffa0' }, { id: 'violet', name: 'Violet', color: '#5a35a8', glow: '#a86bff' }, { id: 'red', name: 'Red', color: '#9c2438', glow: '#ff4f6a' }];
export const COLORS: Record<number, string> = { 0: '#fbf7ec', 1: '#f8c21c', 2: '#1f5fd6', 3: '#e0322f', 4: '#6b36b8', 5: '#f2801f', 6: '#16935a', 7: '#8e2436', 8: '#17181d' };
export const colorOf = (n: number) => COLORS[n > 8 ? n - 8 : n];

/** The part of the glass that is free for the table. */
export interface Room { w: number; h: number; dpr: number; x: number; y: number; rw: number; rh: number }
export interface View {
  room: Room; cloth: Cloth; balls: readonly Ball[]; /** Between two ticks. */ alpha: number; time: number;
  aim: { angle: number; power: number; sight: Sight; /** The computer's cue: no lines. */ quiet: boolean; spin: Spin } | null;
  /** Behind the line at the start, or anywhere: the white one can be moved. */ hand: 'line' | 'all' | null; held: boolean;
  /** These can be played now (a soft ring). */ mine: readonly number[]; calm: boolean;
}
export interface PoolPicture { draw(v: View, show: PoolShow): void; /** A point on the glass → on the table. */ at(px: number, py: number): [number, number]; on(x: number, y: number): [number, number]; dispose(): void }

type Q = [number, number, number, number];
const times = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export interface Fall { n: number; pocket: number; x: number; y: number; t: number }
export class PoolShow {
  /** x right, y towards us, z up out of the cloth. */
  turn: Record<number, Q> = {}; was: Record<number, [number, number]> = {}; falls: Fall[] = []; /** The cue just after it has struck: 1 → 0. */ struck = 0; strike = { x: 0, y: 0, angle: 0 }; shake = 0;
  reset(balls: readonly Ball[]) { this.falls = []; this.struck = 0; this.shake = 0; for (const b of balls) { const a = b.n * 2.4, t = 0.35 + (b.n % 3) * 0.25; this.turn[b.n] = times([Math.sin(t / 2) * Math.cos(a), Math.sin(t / 2) * Math.sin(a), 0, Math.cos(t / 2)], [0, 0, Math.sin(a / 5), Math.cos(a / 5)]); this.was[b.n] = [b.x, b.y]; } }
  before(balls: readonly Ball[]) { for (const b of balls) this.was[b.n] = [b.x, b.y]; }
  after(balls: readonly Ball[], dt: number) {
    for (const b of balls) { if (b.down) continue; const v = Math.hypot(b.wx, b.wy, b.wz); if (v < 0.01) continue; const a = Math.min(1.2, v * dt) / 2, s = Math.sin(a) / v, q = times([b.wx * s, b.wy * s, b.wz * s, Math.cos(a)], this.turn[b.n] ?? [0, 0, 0, 1]), l = Math.hypot(...q); this.turn[b.n] = q.map(c => c / l) as Q; }
  }
  tick(dt: number) { this.struck = Math.max(0, this.struck - dt * 5); this.shake = Math.max(0, this.shake - dt * 3); for (const f of this.falls) f.t += dt * 2.6; this.falls = this.falls.filter(f => f.t < 1); }
  drop(n: number, pocket: number) { const [x, y] = this.was[n] ?? [POCKETS[pocket].x, POCKETS[pocket].y]; this.falls.push({ n, pocket, x, y, t: 0 }); }
  place(b: Ball, alpha: number): [number, number] { const w = this.was[b.n]; return w && Math.hypot(w[0] - b.x, w[1] - b.y) < 6 ? [w[0] + (b.x - w[0]) * alpha, w[1] + (b.y - w[1]) * alpha] : [b.x, b.y]; }
}

/** The skin of a ball, to be wrapped round it: a colour or a band, and its number twice. */
export function ballSkin(n: number, w = 512): HTMLCanvasElement {
  const k = canvas(w, w / 2), c = k.getContext('2d')!, h = w / 2, col = colorOf(n); c.fillStyle = n > 8 || n === 0 ? COLORS[0] : col; c.fillRect(0, 0, w, h);
  if (n > 8) { c.fillStyle = col; c.fillRect(0, h * 0.27, w, h * 0.46); }
  if (n === 0) { c.fillStyle = '#d43a3a'; for (const [u, v] of [[0.25, 0.5], [0.75, 0.5], [0, 0.5], [0.5, 0.5], [1, 0.5]]) { circle(c, u * w, v * h, h * 0.034); c.fill(); } for (const v of [0.012, 0.988]) c.fillRect(0, v < 0.5 ? 0 : h * 0.975, w, h * 0.025); return k; }
  for (const u of [0.25, 0.75]) { c.fillStyle = COLORS[0]; circle(c, u * w, h / 2, h * 0.155); c.fill(); c.fillStyle = '#17181d'; c.font = `800 ${Math.round(h * (n > 9 ? 0.18 : 0.215))}px Nunito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), u * w, h * 0.512); if (n === 6 || n === 9) c.fillRect(u * w - h * 0.045, h * 0.592, h * 0.09, h * 0.014); }
  return k;
}
/** A ball seen from above, `r` large, its number where `turn` says. */
export function drawBall(c: Ctx, n: number, x: number, y: number, r: number, q: Q = [0, 0, 0, 1]) {
  const col = colorOf(n), spin = (v: [number, number, number]): [number, number, number] => { const [a, b, d, w] = q, t = [2 * (b * v[2] - d * v[1]), 2 * (d * v[0] - a * v[2]), 2 * (a * v[1] - b * v[0])]; return [v[0] + w * t[0] + b * t[2] - d * t[1], v[1] + w * t[1] + d * t[0] - a * t[2], v[2] + w * t[2] + a * t[1] - b * t[0]]; };
  c.save(); circle(c, x, y, r); c.clip(); c.fillStyle = n > 8 || n === 0 ? COLORS[0] : col; c.fillRect(x - r, y - r, r * 2, r * 2);
  if (n > 8) { const a = spin([0, 1, 0]), dir = Math.atan2(a[1], a[0]), flat = Math.abs(a[2]); c.translate(x, y); c.rotate(dir); c.fillStyle = col; c.beginPath(); c.ellipse(-0.5 * r * Math.hypot(a[0], a[1]), 0, r * 0.866 * flat, r * 0.866, 0, 0, TAU); c.ellipse(0.5 * r * Math.hypot(a[0], a[1]), 0, r * 0.866 * flat, r * 0.866, 0, 0, TAU); c.fill(); const half = 0.5 * r * Math.hypot(a[0], a[1]); c.fillRect(-half, -r, half * 2, r * 2); c.rotate(-dir); c.translate(-x, -y); }
  for (const s of [1, -1]) { const p = spin([0, 0, s]); if (p[2] < 0.12) continue; const R = r * (n === 0 ? 0.12 : 0.46), px = x + p[0] * r * 0.98, py = y + p[1] * r * 0.98, a = Math.atan2(p[1], p[0]); c.save(); c.translate(px, py); c.rotate(a); c.scale(Math.max(0.15, p[2]), 1); c.rotate(-a); c.fillStyle = n === 0 ? '#d43a3a' : COLORS[0]; circle(c, 0, 0, R); c.fill(); if (n && r > 7) { const up = spin([0, -s, 0]); c.rotate(Math.atan2(up[1], up[0]) + Math.PI / 2); c.fillStyle = '#17181d'; c.font = `800 ${Math.round(r * (n > 9 ? 0.56 : 0.66))}px Nunito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), 0, r * 0.04); } c.restore(); }
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.02); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(0.72, alpha(dark(col, 0.6), 0.12)); g.addColorStop(1, 'rgba(5,3,20,.62)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.ellipse(x - r * 0.34, y - r * 0.42, r * 0.17, r * 0.11, -0.7, 0, TAU); c.fill(); c.strokeStyle = alpha(light(col, 0.5), 0.28); c.lineWidth = Math.max(0.6, r * 0.05); c.beginPath(); c.arc(x, y, r * 0.93, 0.5, 2.1); c.stroke();
}
const pictures: Record<number, string> = {};
/** The same as a picture for the page. */
export function ballPicture(n: number): string { return (pictures[n] ??= (() => { const k = canvas(96, 96), c = k.getContext('2d')!; drawBall(c, n, 48, 48, 45); return k.toDataURL(); })()); }
