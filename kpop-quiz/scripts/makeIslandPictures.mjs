// Pictures of the two worlds for devices without 3D, for the moment while the 3D loads, and for the
// buttons: every hero, every place, both worlds. Taken from the same 3D the site draws.
//   npm run dev -- --port 4320        (in another window)
//   node scripts/makeIslandPictures.mjs [http://localhost:4320] [faces|heroes|isles|worlds …]
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2), base = args.find(a => a.startsWith('http')) ?? 'http://localhost:4320', only = args.filter(a => !a.startsWith('http')), want = k => !only.length || only.includes(k);
const OUT = new URL('../public/models/islands/pictures/', import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
const HEROES = { cat: '#ff3d8b', fox: '#f0412c', rabbit: '#f7a81b', bear: '#1fae62', dragon: '#2a6bf2', robot: '#7d4df0' }, ISLES = ['arcade', 'puzzle', 'quiz', 'party', 'create', 'me'];
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); page.setDefaultTimeout(300_000); page.on('pageerror', e => console.error(e.message)); await page.goto(`${base}/licenses.txt?level=0`);
await page.evaluate(async () => { window.L = await import('/scripts/islands/look.ts'); });
let sum = 0; const save = async (name, fn, ...a) => { const url = await page.evaluate(([f, x]) => window.L[f](...x), [fn, a]), b = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(`${OUT}${name}.webp`, b); sum += b.length; console.log(name.padEnd(18), `${(b.length / 1024).toFixed(1)} kB`); };
for (const w of ['city', 'sky']) {
  for (const [who, color] of Object.entries(HEROES)) { if (want('faces')) await save(`${w}-${who}-face`, 'heroPicture', w, who, color, true, 150, 0.82); if (want('heroes')) await save(`${w}-${who}`, 'heroPicture', w, who, color, false, 440, 0.78); }
  if (want('isles')) for (const i of ISLES) await save(`${w}-${i}`, 'islePicture', w, i, 440, 0.72);
  if (want('worlds')) { await save(w, 'worldPicture', w, 420, 280, false, 0.76); await save(`${w}-back`, 'worldPicture', w, 1280, 900, true, 0.6); }
}
console.log('all together', `${(sum / 1024).toFixed(0)} kB`); await browser.close();
