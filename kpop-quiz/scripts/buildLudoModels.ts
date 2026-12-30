// Sculpts everything for Ludo's 3D table into public/models/ludo/. Our own shapes, written as code in scripts/ludo/.
//   npx tsx scripts/buildLudoModels.ts [name …]      (needs meshoptimizer: npm i --no-save meshoptimizer)
// The results are committed, so this only runs when a shape changes. Format: three/models.ts reads it (zipped).
import fs from 'node:fs';
import { ANIMALS } from './ludo/animals';
import zlib from 'node:zlib';
import { SURPRISES, YARDS, die, home, pad } from './ludo/places';
import { rounded } from '../src/components/games/ludo/three/hills';
import { block, clamp, lightAt, sculpt } from './ludo/sculpt';
import type { Mesh, Part } from './ludo/sculpt';

const out = new URL('../public/models/ludo/', import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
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
const only = process.argv.slice(2), want = (n: string) => !only.length || only.includes(n);
interface Job { make: () => Part[]; o?: Parameters<typeof sculpt>[1] }
const jobs: Record<string, Job> = {
  ...Object.fromEntries(Object.entries(ANIMALS).map(([n, make]) => [n, { make, o: { error: 0.003 } }])),
  ...Object.fromEntries(Object.entries(YARDS).map(([n, make]) => [n, { make, o: { ground: false, error: 0.0035, reach: 1.3, rays: 48 } }])),
  ...Object.fromEntries(Object.entries(SURPRISES).map(([n, make]) => [n, { make }])),
  home: { make: home, o: { ground: false, error: 0.0011 } }, pad: { make: () => pad }, die: { make: die, o: { ground: false, error: 0.0008 } },
};
for (const [name, { make, o }] of Object.entries(jobs)) {
  if (!want(name)) continue;
  const t = Date.now(), m = await sculpt(make(), o), file = zlib.gzipSync(pack(m), { level: 9 });
  fs.writeFileSync(`${out}${name}.bin`, file);
  console.log(name, m.pos.length / 3, 'points', m.idx.length / 3, 'triangles', Math.round(file.length / 1024), 'KB', ((Date.now() - t) / 1000).toFixed(1), 's');
}

// ── the light on the board itself: how much sky every spot sees and which colours fall on it, seen from above ──
if (want('light')) {
  const N = 420, FROM = -3, SPAN = 21, MID: [number, number][] = [[3, 3], [12, 3], [12, 12], [3, 12]];
  const shift = (p: Part, x: number, z: number): Part => ({ ...p, f: (a, b, c) => p.f(a - x, b, c - z), lo: [p.lo[0] + x, p.lo[1], p.lo[2] + z], hi: [p.hi[0] + x, p.hi[1], p.hi[2] + z] });
  const world: Part[] = [...Object.values(YARDS).flatMap((y, i) => y().map(p => shift(p, ...MID[i]))), ...home().map(p => shift(p, 7.5, 7.5)),
    { f: (x, y, z) => Math.max(Math.abs(y + 0.25) - 0.37, rounded(x - 7.5, z - 7.5, 7.92, 1.15), -rounded(x - 7.5, z - 7.5, 7.6, 0.9)), color: '#b06a35', rough: 0.3, lo: [-0.42, -0.62, -0.42], hi: [15.42, 0.12, 15.42] },
    { f: (_x, y) => y + 0.62, color: '#5e3320', rough: 0.4, lo: [-9, -2, -9], hi: [24, -0.62, 24] }, { f: (x, y, z) => Math.max(y + 0.12, rounded(x - 7.5, z - 7.5, 7.7, 1)), color: '#f6e7cc', rough: 0.9, lo: [-0.2, -0.5, -0.2], hi: [15.2, -0.12, 15.2] }];
  const LAND = ['#3f8cff', '#ffb01f', '#ff5145', '#35b957'], inYard = (x: number, z: number) => MID.some(([a, b]) => Math.abs(x - a) < 2.9 && Math.abs(z - b) < 2.9), inHome = (x: number, z: number) => Math.abs(x - 7.5) < 1.45 && Math.abs(z - 7.5) < 1.45, onBoard = (x: number, z: number) => rounded(x - 7.5, z - 7.5, 7.6, 0.9) < 0;
  for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) { const x = i + 0.5, z = j + 0.5; if (inYard(x, z) || inHome(x, z)) continue; const lane = i === 7 && j > 0 && j < 6 ? 1 : i === 7 && j > 8 && j < 14 ? 3 : j === 7 && i > 0 && i < 6 ? 0 : j === 7 && i > 8 && i < 14 ? 2 : i === 1 && j === 6 ? 0 : i === 8 && j === 1 ? 1 : i === 13 && j === 8 ? 2 : i === 6 && j === 13 ? 3 : -1; world.push({ f: block(x, -0.1, z, 0.46, 0.1, 0.46, 0.07), color: lane < 0 ? '#fffaf0' : LAND[lane], rough: 0.1, lo: [i + 0.04, -0.2, j + 0.04], hi: [i + 0.96, 0, j + 0.96] }); }
  const raw = Buffer.alloc((N * 3 + 1) * N), t = Date.now();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = FROM + ((i + 0.5) / N) * SPAN, z = FROM + ((j + 0.5) / N) * SPAN, frame = rounded(x - 7.5, z - 7.5, 7.92, 1.15) < 0; let L: number[] = [0.8, 0.8, 0.8];
    if (!inYard(x, z) && !inHome(x, z)) L = lightAt(world, x, !frame ? -0.62 : !onBoard(x, z) ? 0.12 : 0.002, z, [0, 1, 0], 2.2, 48);
    L.forEach((v, k) => { raw[j * (N * 3 + 1) + 1 + i * 3 + k] = Math.round(Math.sqrt(clamp(v)) * 255); });
  }
  const chunk = (name: string, data: Buffer) => { const b = Buffer.concat([Buffer.from(name), data]), o = Buffer.alloc(8); o.writeUInt32BE(data.length, 0); o.writeUInt32BE(zlib.crc32(b) >>> 0, 4); return Buffer.concat([o.subarray(0, 4), b, o.subarray(4)]); }, head = Buffer.alloc(13);
  head.writeUInt32BE(N, 0); head.writeUInt32BE(N, 4); head.set([8, 2, 0, 0, 0], 8);
  fs.writeFileSync(`${out}light.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
  console.log('light', N, 'x', N, Math.round(fs.statSync(`${out}light.png`).size / 1024), 'KB', ((Date.now() - t) / 1000).toFixed(0), 's');
}
