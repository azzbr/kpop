// Sculpts the islands of the "Islands" look into public/models/islands/. Our own shapes: scripts/islands/islands.ts.
//   npx tsx scripts/buildIslandModels.ts [name …]      (needs meshoptimizer: npm i --no-save meshoptimizer)
// The results are committed, so this only runs when a shape changes. Same file format as Ludo's models.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { ISLANDS, MOVERS } from './islands/islands';
import { sculpt } from './ludo/sculpt';
import type { Part } from './ludo/sculpt';
import { pack } from './pack';

const out = new URL('../public/models/islands/', import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const only = process.argv.slice(2), draft = process.env.DRAFT ? 2 : 1;
/** The sea throws its colour up at what stands in it. */
const sea: Part = { f: (_x, y) => y, color: '#4fd0d8', rough: 0.1, lo: [-9, -9, -9], hi: [9, 0, 9] };
for (const [name, make] of Object.entries({ ...ISLANDS, ...MOVERS })) {
  if (only.length && !only.includes(name)) continue;
  const isle = name in ISLANDS, t = Date.now(), parts = make().map(p => ({ ...p, cell: (p.cell ?? 0.022) * draft }));
  const m = await sculpt(parts, isle ? { ground: false, world: [sea], error: 0.0042, reach: 1.5, rays: 32 / draft } : { ground: false, error: 0.0026, rays: 48 }), file = zlib.gzipSync(pack(m), { level: 9 });
  fs.writeFileSync(`${out}${name}.bin`, file);
  console.log(name, m.pos.length / 3, 'points', m.idx.length / 3, 'triangles', Math.round(file.length / 1024), 'KB', ((Date.now() - t) / 1000).toFixed(1), 's');
}
