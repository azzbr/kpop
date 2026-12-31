// Makes the pictures that stand for the app outside of it: the icons (Home Screen, Android's "maskable" ones that
// the phone cuts into its own shape), the screenshots Android and Chrome show in the install sheet, and the picture
// people see when the link is shared in a message. All taken from the site's own 3D (scripts/islands/look.ts).
//   npm run dev -- --port 4320        (in another window)
//   node scripts/makeAppImages.mjs [http://localhost:4320] [icons|share|shots|grid-narrow|grid-wide …]
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';

const args = process.argv.slice(2), base = args.find(a => a.startsWith('http')) ?? 'http://localhost:4320', only = args.filter(a => !a.startsWith('http')), want = k => !only.length || only.includes(k);
const root = new URL('..', import.meta.url).pathname, OUT = `${root}public/`;
// PW_CHROMIUM: a Chromium to use when Playwright's own is missing.
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const studio = await browser.newPage(); studio.setDefaultTimeout(300_000);
await studio.goto(`${base}/licenses.txt?level=0`); await studio.evaluate(async () => { window.L = await import('/scripts/islands/look.ts'); });
const hero = (world, who, color, face, size) => studio.evaluate(a => window.L.heroPicture(...a, 0.95), [world, who, color, face, size]);
const world = (id, w, h) => studio.evaluate(a => window.L.worldPicture(...a, false, 0.95), [id, w, h]);
/** A page that is only this picture, photographed. */
async function photo(html, w, h, path, size = w) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: size / w });
  await p.setContent(`<body style="margin:0;background:#0d0828">${html}</body>`); await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]));
  await p.screenshot({ path, ...(path.endsWith('.jpg') ? { type: 'jpeg', quality: 86 } : {}) }); await p.close(); console.log(path.replace(root, ''));
}
const RING = 'linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#37e6ff"/><stop offset=".5" stop-color="#8b5cff"/><stop offset="1" stop-color="#ff3d8b"/></linearGradient';

if (want('icons')) {
  const fox = await hero('city', 'fox', '#ff3d8b', true, 1100);
  // `k` = how large the helmet is. The maskable ones keep it inside the middle 80 %, where no phone cuts.
  const icon = k => `<div style="position:relative;width:512px;height:512px;overflow:hidden;background:radial-gradient(circle at 50% 42%,#6a34e6 0,#2f1780 38%,#0d0828 82%)">
    <svg viewBox="0 0 512 512" style="position:absolute;inset:0"><defs><${RING}><filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter></defs>
    <g transform="translate(256 ${512 - 250 * k}) scale(${k})" fill="none" stroke="url(#r)"><circle r="190" stroke-width="30" filter="url(#g)"/><circle r="190" stroke-width="13"/><circle r="190" stroke="#fff" stroke-opacity=".75" stroke-width="3"/></g></svg>
    <img src="${fox}" style="position:absolute;left:50%;bottom:${-24 * k}px;width:${560 * k}px;transform:translateX(-50%);filter:drop-shadow(0 14px 18px #0008)"></div>`;
  for (const s of [180, 192, 512]) await photo(icon(1), 512, 512, `${OUT}icons/icon-${s}.png`, s);
  for (const s of [192, 512]) await photo(icon(0.8), 512, 512, `${OUT}icons/icon-maskable-${s}.png`, s);
}

if (want('share')) {
  const font = f => `url(data:font/woff2;base64,${readFileSync(`${root}src/looks/islands/fonts/${f}.woff2`).toString('base64')})`;
  const cut = 'polygon(0 0,54% 0,44% 100%,0 100%)';
  await photo(`<style>@font-face{font-family:T;src:${font('chakra-petch-latin-700-normal')}}*{box-sizing:border-box}.s{position:absolute;inset:0;background-size:cover;background-position:center}</style>
    <div style="position:relative;width:1200px;height:630px;overflow:hidden;font-family:T;color:#fff">
      <div class="s" style="background-image:url(${await world('sky', 1200, 630)})"></div>
      <div class="s" style="clip-path:${cut};background-image:url(${await world('city', 1200, 630)})"></div>
      <svg class="s" viewBox="0 0 1200 630"><path d="M648 0 528 630" stroke="#fff" stroke-width="7"/><path d="M648 0 528 630" stroke="#ff3d8b" stroke-width="22" opacity=".45"/></svg>
      <img src="${await hero('city', 'fox', '#ff3d8b', false, 1300)}" style="position:absolute;left:-38px;top:-10px;width:620px"><img src="${await hero('sky', 'dragon', '#2a6bf2', false, 1300)}" style="position:absolute;right:-30px;top:-10px;width:620px">
      <div class="s" style="background:linear-gradient(transparent 62%,#0d0828d0 82%,#0d0828 95%)"></div>
      <div style="position:absolute;left:0;right:0;bottom:30px;text-align:center;font-size:92px;line-height:1;letter-spacing:.01em;text-shadow:0 4px 0 #0d0828,0 0 44px #0d0828,0 0 14px #0d0828">Fun Quest <span style="color:#5ff1ff">Arcade</span></div>
    </div>`, 1200, 630, `${OUT}share.jpg`);
}
await studio.close();

if (want('shots') || want('grid-narrow') || want('grid-wide')) {
  mkdirSync(`${OUT}screenshots`, { recursive: true });
  for (const [file, width, height] of [['grid-narrow', 412, 892], ['grid-wide', 1194, 834]].filter(([f]) => want('shots') || only.includes(f))) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await ctx.newPage(); page.setDefaultTimeout(300_000);
    await page.clock.setFixedTime(new Date(2027, 1, 3, 12)); // a day without a festival
    await page.addInitScript(() => { localStorage.setItem('isle_hero', '{"who":"fox","coat":"pink","world":"city"}'); });
    await page.goto(`${base}/?nosw&level=0&debug`); await page.locator('#player-name').fill('Mia'); await page.locator('button[type="submit"]').click(); await page.getByTestId('home').waitFor();
    // Without a graphics chip the 3D is slow: let the camera arrive, then hold it still for the photo.
    await page.waitForFunction(() => !!window.__isles); await page.waitForTimeout(6000); await page.evaluate(() => { window.__isles.hold(); window.__isles.step(3); }); await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}screenshots/${file}.jpg`, type: 'jpeg', quality: 72, timeout: 300_000 }); console.log(`public/screenshots/${file}.jpg`); await ctx.close();
  }
}
await browser.close();
