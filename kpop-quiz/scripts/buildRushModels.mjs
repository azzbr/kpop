// Builds public/models/rush/*.glb for Rush Runner's 3D city from two CC0 packs by Kay Lousberg
// (www.kaylousberg.com). The results are committed, so this only runs when the models change:
//
//   git clone --depth 1 https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0
//   git clone --depth 1 https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0
//   npm i --no-save @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions sharp
//   node scripts/buildRushModels.mjs <folder holding both clones>
//
// It keeps only what the game uses: one city file with one shared texture, four runners without
// their weapons, and the animations once (every runner shares the same skeleton). No mesh
// compression that needs WebAssembly, so the files open on older iPads and under a strict CSP.
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join, mergeDocuments, prune, quantize, resample, textureCompress, unpartition, weld } from '@gltf-transform/functions';
import sharp from 'sharp';

const src = process.argv[2];
if (!src) { console.error('Usage: node scripts/buildRushModels.mjs <folder with the two KayKit clones>'); process.exit(1); }
const out = new URL('../public/models/rush/', import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const heroes = path.join(src, 'KayKit-Character-Pack-Adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf');
const bits = path.join(src, 'KayKit-City-Builder-Bits-1.0/addons/kaykit_city_builder_bits/Assets/gltf');
const kb = f => `${Math.round(fs.statSync(f).size / 1024)} KB`;

const PIECES = ['building_A', 'building_B', 'building_C', 'building_D', 'building_E', 'building_F', 'building_G', 'building_H',
  'car_taxi', 'car_sedan', 'car_hatchback', 'car_stationwagon', 'streetlight', 'bush', 'bench', 'firehydrant', 'dumpster', 'box_A', 'watertower'];

// ---- City: every piece is a named top-level node in one file.
const city = new Document();
city.createBuffer();
const cityScene = city.createScene('city');
for (const name of PIECES) {
  const d = await io.read(path.join(bits, `${name}.gltf`));
  await d.transform(flatten(), join());
  const roots = d.getRoot().listScenes()[0].listChildren();
  const map = mergeDocuments(city, d);
  const holder = city.createNode(name);
  for (const r of roots) holder.addChild(map.get(r));
  cityScene.addChild(holder);
}
for (const s of city.getRoot().listScenes()) if (s !== cityScene) s.dispose();
city.getRoot().setDefaultScene(cityScene);
await city.transform(dedup(), prune(), weld(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 92 }), quantize({ quantizeNormal: 8 }), unpartition());
await io.write(`${out}city.glb`, city);
console.log('city.glb', kb(`${out}city.glb`), '· textures', city.getRoot().listTextures().length, '· materials', city.getRoot().listMaterials().length);

// ---- Runners. `pip` also carries the animations.
const CLIPS = { Running_A: 'run', Jump_Full_Short: 'jump', Idle: 'idle', Cheer: 'cheer', Dodge_Forward: 'roll', Hit_A: 'hit', Lie_Idle: 'rest' };
const PROPS = /knife|crossbow|throwable|sword|axe|shield|arrow|spell|staff|wand|mug|1h_|2h_/i;
for (const [file, id] of [['Rogue', 'pip'], ['Mage', 'luna'], ['Knight', 'dash'], ['Barbarian', 'bruno']]) {
  const d = await io.read(path.join(heroes, `${file}.glb`));
  const root = d.getRoot();
  for (const a of root.listAnimations()) {
    const name = id === 'pip' ? CLIPS[a.getName()] : undefined;
    if (name) { a.setName(name); continue; }
    a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(s => s.dispose()); a.dispose();
  }
  const dropped = [];
  for (const n of root.listNodes()) if (n.getMesh() && PROPS.test(n.getName())) { dropped.push(n.getName()); n.dispose(); }
  await d.transform(prune({ keepLeaves: true }), dedup(), resample(), weld(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [256, 256], quality: 92 }), quantize({ quantizeNormal: 8, quantizeWeight: 8 }), unpartition());
  await io.write(`${out}${id}.glb`, d);
  console.log(`${id}.glb`, kb(`${out}${id}.glb`), '· meshes', root.listNodes().filter(n => n.getMesh()).map(n => n.getName()).join(','), '· dropped', dropped.length, '· clips', root.listAnimations().map(a => a.getName()).join(','));
}
