// Packs a sculpted model into one small file. Read by src/components/games/ludo/three/models.ts.
import type { Mesh } from './ludo/sculpt';

/** Head: 'LUDO', points, corners, then the box (min, size). Then places (3 × 16 bit + pad), normals, colours, light, material, corners. */
export function pack(m: Mesh): Buffer {
  const n = m.pos.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < m.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], m.pos[i]); hi[i % 3] = Math.max(hi[i % 3], m.pos[i]); }
  const size = lo.map((v, i) => Math.max(1e-6, hi[i] - v)), wide = n > 65535, head = Buffer.alloc(36);
  head.write('LUDO', 0); head.writeUInt32LE(n, 4); head.writeUInt32LE(m.idx.length, 8); [...lo, ...size].forEach((v, i) => head.writeFloatLE(v, 12 + i * 4));
  const pos = new Uint16Array(n * 4), nor = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[i * 4 + k] = Math.round(((m.pos[i * 3 + k] - lo[k]) / size[k]) * 65535); nor[i * 4 + k] = Math.round(m.nor[i * 3 + k] * 127); }
  const idx = wide ? m.idx : new Uint16Array(m.idx);
  return Buffer.concat([head, ...[pos, nor, m.col, m.light, m.mat, idx].map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength))]);
}
