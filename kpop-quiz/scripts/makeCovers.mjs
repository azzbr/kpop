// Makes the cover of every game for the new look: src/looks/islands/posters/<id>.webp, from the
// scenes in scripts/covers/scenes.ts. Our own shapes. All 46 take about 15 minutes on a computer without a graphics chip.
//   npx tsx scripts/buildCoverModels.ts && npm run dev      (the models once; the server in another terminal)
//   node scripts/makeCovers.mjs [http://localhost:5173] [shots=32] [id …]      PW_CHROMIUM=/path/to/chromium if Playwright's own is missing
import fs from 'node:fs';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2), base = args[0]?.startsWith('http') ? args.shift() : 'http://localhost:5173', out = new URL('../src/looks/islands/posters/', import.meta.url).pathname;
const shots = Number(args.find(a => a.startsWith('shots='))?.slice(6) ?? 32), only = args.filter(a => !a.includes('='));
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); page.setDefaultTimeout(300000);
page.on('pageerror', e => console.error(e.message)); page.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && console.error(m.text().slice(0, 400)));
await page.goto(`${base}/licenses.txt`);
const ids = await page.evaluate(async () => { const c = await import('/scripts/covers/scenes.ts'); await c.open(); window.S = c; window.C = c.COVERS; return Object.keys(c.COVERS); });
let sum = 0;
for (const id of only.length ? only : ids) {
  try { const url = await page.evaluate(([i, n]) => window.S.shoot(window.C[i](), n), [id, shots]), b = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(`${out}${id}.webp`, b); sum += b.length; } catch (e) { console.error(id, String(e.message).split('\n').slice(0, 2).join(' ')); }
}
console.log((only.length || ids.length), 'covers,', Math.round(sum / 1024), 'KB');
await browser.close();
