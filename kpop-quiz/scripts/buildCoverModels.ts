// The things from the islands that also stand in the covers, each as a model of its own, into
// scripts/covers/models/ (not shipped). npx tsx scripts/buildCoverModels.ts   (needs meshoptimizer)
import fs from 'node:fs';
import zlib from 'node:zlib';
import { PROPS } from './islands/islands';
import { flower, mushroom, palm, pine, rock, tree } from './ludo/places';
import { sculpt } from './ludo/sculpt';
import { pack } from './pack';

const out = new URL('./covers/models/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true });
for (const [name, parts] of Object.entries({ ...PROPS, pine, palm, mushroom, rock: [rock(3)], tree: tree('#ff4a4a'), flower: flower('#ff8fb4'), daisy: flower('#ffffff'), violet: flower('#c79bff') })) {
  const m = await sculpt(parts, { ground: false, error: 0.0016, rays: 32 }); fs.writeFileSync(`${out}${name}.bin`, zlib.gzipSync(pack(m), { level: 9 })); console.log(name, m.idx.length / 3);
}
