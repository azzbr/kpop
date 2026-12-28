// Makes public/models/rush/<runner>.webp (the pictures on Rush Runner's start card) from the 3D models.
//   npm run dev        (in another terminal)
//   node scripts/makeRushPortraits.mjs [http://localhost:5173]      PW_CHROMIUM=/path/to/chromium if Playwright's own is missing
import fs from 'node:fs';
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:5173';
const out = new URL('../public/models/rush/', import.meta.url).pathname;
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', e => console.error(e.message));
await page.goto(base);
for (const id of ['pip', 'luna', 'dash', 'bruno']) {
  const url = await page.evaluate(async name => {
    const { portrait } = await import('/scripts/rushPortrait.ts');
    return portrait(name);
  }, id);
  fs.writeFileSync(`${out}${id}.webp`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(id, fs.statSync(`${out}${id}.webp`).size, 'bytes');
}
await browser.close();
