// Makes public/models/islands/pictures/*.webp (the islands, the raft and the heroes, for devices without
// 3D and while the 3D world loads) from the 3D models.
//   npm run dev        (in another terminal)
//   node scripts/makeIslandPictures.mjs [http://localhost:5173]      PW_CHROMIUM=/path/to/chromium if Playwright's own is missing
import fs from 'node:fs';
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:5173', out = new URL('../public/models/islands/pictures/', import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', e => console.error(e.message));
await page.goto(`${base}/licenses.txt`);
const all = await page.evaluate(async () => (await import('/scripts/islands/pictures.ts')).pictures());
let sum = 0;
for (const [name, url] of Object.entries(all)) { const b = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(`${out}${name}.webp`, b); sum += b.length; }
console.log(Object.keys(all).length, 'pictures,', Math.round(sum / 1024), 'KB');
await browser.close();
