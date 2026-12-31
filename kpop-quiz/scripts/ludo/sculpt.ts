// A small sculpting kit: shapes are distance functions, melted together, turned into a mesh and lit once.
// Used by buildLudoModels.ts only; nothing here ships to the browser.
import { MeshoptSimplifier } from 'meshoptimizer';

export type V = [number, number, number];
export type Sdf = (x: number, y: number, z: number) => number;
const { min, max, abs, hypot, sin, cos, sqrt } = Math;
export const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v));

// ── shapes ──
export const ball = (cx: number, cy: number, cz: number, r: number): Sdf => (x, y, z) => hypot(x - cx, y - cy, z - cz) - r;
/** A stretched ball (a good estimate of the distance, exact enough to melt and light). */
export const egg = (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Sdf => (x, y, z) => {
  const a = x - cx, b = y - cy, c = z - cz, k0 = hypot(a / rx, b / ry, c / rz), k1 = hypot(a / (rx * rx), b / (ry * ry), c / (rz * rz));
  return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/** A rod whose ends can differ in thickness. */
export const rod = (a: V, b: V, ra: number, rb = ra): Sdf => {
  const d: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * d[0] + py * d[1] + pz * d[2]) / l); return hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (ra + (rb - ra) * t); };
};
/** A bent rod through points. */
export const vine = (pts: V[], ra: number, rb = ra): Sdf => { const n = pts.length - 1; return any(...pts.slice(1).map((p, i) => rod(pts[i], p, ra + ((rb - ra) * i) / n, ra + ((rb - ra) * (i + 1)) / n))); };
export const curve = (a: V, b: V, c: V, n = 10): V[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1, 2].map(k => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k]) as V; });
export const block = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, r = 0): Sdf => (x, y, z) => {
  const a = abs(x - cx) - hx + r, b = abs(y - cy) - hy + r, c = abs(z - cz) - hz + r;
  return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r;
};
/** A round post standing up. */
export const post = (cx: number, cy: number, cz: number, R: number, h: number, r = 0): Sdf => (x, y, z) => { const a = hypot(x - cx, z - cz) - R + r, b = abs(y - cy) - h + r; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r; };
/** A cone from radius ra at y0 to rb at y1, softened by r. */
export const cone = (cx: number, y0: number, cz: number, y1: number, ra: number, rb: number, r = 0): Sdf => {
  const h = (y1 - y0) / 2, my = (y0 + y1) / 2, k2x = rb - ra, k2y = 2 * h, kk = k2x * k2x + k2y * k2y;
  return (x, y, z) => { const qx = hypot(x - cx, z - cz), qy = y - my, cax = qx - min(qx, qy < 0 ? ra : rb), cay = abs(qy) - h, t = clamp(((rb - qx) * k2x + (h - qy) * k2y) / kk), cbx = qx - rb + k2x * t, cby = qy - h + k2y * t, s = cbx < 0 && cay < 0 ? -1 : 1; return s * sqrt(min(cax * cax + cay * cay, cbx * cbx + cby * cby)) - r; };
};
export const ring = (cx: number, cy: number, cz: number, R: number, r: number): Sdf => (x, y, z) => hypot(hypot(x - cx, z - cz) - R, y - cy) - r;

// ── putting shapes together ──
export const any = (...l: Sdf[]): Sdf => (x, y, z) => { let d = 1e9; for (const f of l) { const v = f(x, y, z); if (v < d) d = v; } return d; };
/** Melts shapes into each other over a width k. */
export const melt = (k: number, ...l: Sdf[]): Sdf => (x, y, z) => { let d = l[0](x, y, z); for (let i = 1; i < l.length; i++) { const e = l[i](x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; } return d; };
export const both = (...l: Sdf[]): Sdf => (x, y, z) => { let d = -1e9; for (const f of l) d = max(d, f(x, y, z)); return d; };
export const carve = (a: Sdf, b: Sdf, k = 0.01): Sdf => (x, y, z) => { const d = a(x, y, z), e = -b(x, y, z), h = max(k - abs(d - e), 0) / k; return max(d, e) + h * h * k * 0.25; };
export const move = (f: Sdf, mx: number, my: number, mz: number, s = 1, ry = 0): Sdf => { const c = cos(ry), n = sin(ry); return (x, y, z) => { const a = (x - mx) / s, b = (y - my) / s, d = (z - mz) / s; return f(a * c - d * n, b, a * n + d * c) * s; }; };
/** Turns a shape round a point: first x, then z. */
export const tilt = (f: Sdf, [px, py, pz]: V, rx: number, rz: number): Sdf => { const cx = cos(-rx), sx = sin(-rx), cz = cos(-rz), sz = sin(-rz); return (x, y, z) => { let a = x - px, b = y - py, c = z - pz; [a, b] = [a * cz - b * sz, a * sz + b * cz]; [b, c] = [b * cx - c * sx, b * sx + c * cx]; return f(a + px, b + py, c + pz); }; };
/** The same on the left and on the right. */
export const twin = (f: Sdf): Sdf => (x, y, z) => f(abs(x), y, z);
/** A thin coat on another shape, only where `where` is: patches, stripes, a white muzzle. */
export const patch = (on: Sdf, where: Sdf, out = 0.008): Sdf => (x, y, z) => max(on(x, y, z) - out, where(x, y, z), -(on(x, y, z) + 0.03));

// ── a part: one shape in one colour ──
export interface Part { f: Sdf; color: string; /** The colour of a single point, where one colour isn't enough. */ paint?: (x: number, y: number, z: number, n: V) => string; rough: number; metal?: number; /** Takes the colour of its land. */ coat?: number; /** How strong the fine bumps are, 0–1. */ grain?: number; glow?: number; lo: V; hi: V; cell?: number; /** Which part of a body this is (0–254), for figures that move. */ tag?: number }
export interface Mesh { pos: Float32Array; nor: Float32Array; col: Uint8Array; light: Uint8Array; mat: Uint8Array; idx: Uint32Array }

/** Surface nets: one point in every cell the surface passes through, pulled onto the surface. */
function mesh(p: Part): { pos: number[]; idx: number[] } {
  const c = p.cell ?? 0.022, n = [0, 1, 2].map(i => Math.ceil((p.hi[i] - p.lo[i]) / c) + 3), o = p.lo.map(v => v - c), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[at(i, j, k)] = p.f(o[0] + i * c, o[1] + j * c, o[2] + k * c);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], idx: number[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, m = 0;
    const cut = (i0: number, j0: number, k0: number, i1: number, j1: number, k1: number) => { const a = D[at(i0, j0, k0)], b = D[at(i1, j1, k1)]; if (a < 0 === b < 0) return; const t = a / (a - b); sx += i0 + (i1 - i0) * t; sy += j0 + (j1 - j0) * t; sz += k0 + (k1 - k0) * t; m++; };
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { cut(i, j + a, k + b, i + 1, j + a, k + b); cut(i + a, j, k + b, i + a, j + 1, k + b); cut(i + a, j + b, k, i + a, j + b, k + 1); }
    if (!m) continue;
    let x = o[0] + (sx / m) * c, y = o[1] + (sy / m) * c, z = o[2] + (sz / m) * c;
    for (let r = 0; r < 2; r++) { const g = slope(p.f, x, y, z), d = clamp(p.f(x, y, z), -c * 0.5, c * 0.5); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
    id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z);
  }
  const quad = (a: number, b: number, d: number, e: number, flip: boolean) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (flip) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = D[at(i, j, k)] < 0;
    if (s !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !s);
    if (s !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k - 1)], id[at(i, j, k)], !s);
    if (s !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !s);
  }
  return { pos, idx };
}
export const slope = (f: Sdf, x: number, y: number, z: number, e = 0.0025): V => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };

export const rgb = (h: string): V => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as V;
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** Even directions over the half sphere, denser towards the pole (cosine). */
const DOME: V[] = Array.from({ length: 96 }, (_, i) => { const r = sqrt((i + 0.5) / 96), a = i * 2.399963; return [r * cos(a), r * sin(a), sqrt(1 - r * r)]; });
const SUN: V = (() => { const v: V = [-0.45, 0.8, 0.4], l = hypot(...v); return v.map(a => a / l) as V; })();

/**
 * How much light from the sky reaches a point, and the colour that bounces off what is in the way.
 * This is worked out here, once, so the iPad gets it for free.
 */
export function lightAt(world: Part[], x: number, y: number, z: number, n: V, reach = 1.6, rays = 96): V {
  const t: V = abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [1, 0, 0], tl = hypot(...t); t[0] /= tl; t[1] /= tl; t[2] /= tl;
  const b: V = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], out: V = [0, 0, 0], step = DOME.length / rays;
  // Only what is near enough can be in the way.
  const near = world.filter(p => { const dx = max(p.lo[0] - x, 0, x - p.hi[0]), dy = max(p.lo[1] - y, 0, y - p.hi[1]), dz = max(p.lo[2] - z, 0, z - p.hi[2]); return dx * dx + dy * dy + dz * dz < reach * reach; });
  for (let i = 0; i < DOME.length; i += step) {
    const h = DOME[Math.floor(i)], dx = t[0] * h[0] + b[0] * h[1] + n[0] * h[2], dy = t[1] * h[0] + b[1] * h[1] + n[1] * h[2], dz = t[2] * h[0] + b[2] * h[1] + n[2] * h[2];
    let s = 0.02, hit: Part | null = null;
    for (let k = 0; k < 40 && s < reach; k++) {
      const px = x + n[0] * 0.012 + dx * s, py = y + n[1] * 0.012 + dy * s, pz = z + n[2] * 0.012 + dz * s; let d = 1e9, who: Part | null = null;
      for (const p of near) {
        const ox = max(p.lo[0] - px, 0, px - p.hi[0]), oy = max(p.lo[1] - py, 0, py - p.hi[1]), oz = max(p.lo[2] - pz, 0, pz - p.hi[2]), far = hypot(ox, oy, oz);
        if (far >= d) continue; const v = far > 0.25 ? far : p.f(px, py, pz); if (v < d) { d = v; who = p; }
      }
      if (d < 0.004) { hit = who; break; }
      s += max(d * 0.9, 0.008);
    }
    if (!hit) { const sky = 0.72 + 0.28 * max(0, dy); out[0] += sky * 0.97; out[1] += sky; out[2] += sky * 1.05; continue; }
    // What it hits gives back some of its own colour, more where the sun is on it.
    const q = slope(hit.f, x + dx * s, y + dy * s, z + dz * s, 0.006), lit = 0.2 + 0.42 * max(0, q[0] * SUN[0] + q[1] * SUN[1] + q[2] * SUN[2]) + (hit.glow ?? 0) * 1.6, c = rgb(hit.color);
    out[0] += lin(c[0]) * lit; out[1] += lin(c[1]) * lit; out[2] += lin(c[2]) * lit;
  }
  return out.map(v => (v / rays) * 1.12) as V;
}

/** Meshes the parts, thins them out where they are smooth, lights them, and packs them into one. */
export async function sculpt(parts: Part[], o: { world?: Part[]; error?: number; ground?: boolean; reach?: number; rays?: number } = {}): Promise<Mesh> {
  await MeshoptSimplifier.ready;
  const pos: number[] = [], nor: number[] = [], col: number[] = [], light: number[] = [], mat: number[] = [], idx: number[] = [];
  const world = [...parts, ...(o.world ?? [])];
  if (o.ground !== false) world.push({ f: (_x, y) => y, color: '#efe6d8', rough: 1, lo: [-9, -9, -9], hi: [9, 0, 9] });
  for (const p of parts) {
    const m = mesh(p), P = new Float32Array(m.pos), all = new Uint32Array(m.idx);
    if (!all.length) throw new Error(`nothing there: ${p.color} ${p.lo}`);
    const [kept] = MeshoptSimplifier.simplify(all, P, 3, 0, o.error ?? 0.0016, ['ErrorAbsolute', 'LockBorder']);
    const name = new Map<number, number>(), one = rgb(p.color).map(v => Math.round(v * 255));
    for (const i of kept) {
      let k = name.get(i);
      if (k === undefined) {
        k = pos.length / 3; name.set(i, k);
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], n = slope(p.f, x, y, z), L = lightAt(world, x, y, z, n, o.reach ?? 1.2, o.rays ?? 96), c = p.paint ? rgb(p.paint(x, y, z, n)).map(v => Math.round(v * 255)) : one;
        pos.push(x, y, z); nor.push(...n); col.push(c[0], c[1], c[2], Math.round((p.glow ?? 0) * 255)); light.push(...L.map(v => Math.round(clamp(sqrt(v)) * 255)), p.tag ?? 255);
        mat.push(Math.round(p.rough * 255), Math.round((p.metal ?? 0) * 255), Math.round((p.coat ?? 0) * 255), Math.round((p.grain ?? 0) * 255));
      }
      idx.push(k);
    }
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Uint8Array(col), light: new Uint8Array(light), mat: new Uint8Array(mat), idx: new Uint32Array(idx) };
}
