// Renders the install images: the Android "maskable" icons (from public/icons/icon-maskable.svg),
// the screenshots that Android/Chrome show in the install sheet (public/screenshots/) and the
// picture people see when the link is shared in a message (public/share.jpg, from Rush Runner's city).
// Run after `npm run build`:  node scripts/makeAppImages.mjs
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const PORT = 4179;

// PW_CHROMIUM: a Chromium to use when the installed Playwright's own browser is missing.
const browser = await chromium.launch({
  ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

// Icons.
const svg = readFileSync(`${root}public/icons/icon-maskable.svg`, 'utf8');
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: `${root}public/icons/icon-maskable-${size}.png` });
  await page.close();
}

// Screenshots of the game grid, from the production build.
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' });
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* starting */ }
    await new Promise(r => setTimeout(r, 500));
  }
  mkdirSync(`${root}public/screenshots`, { recursive: true });
  const shots = [
    { file: 'grid-narrow.jpg', viewport: { width: 412, height: 892 }, isMobile: true, hasTouch: true },
    { file: 'grid-wide.jpg', viewport: { width: 1194, height: 834 }, isMobile: true, hasTouch: true },
  ];
  for (const s of shots) {
    const ctx = await browser.newContext({ viewport: s.viewport, deviceScaleFactor: 2, isMobile: s.isMobile, hasTouch: s.hasTouch });
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${PORT}/?nosw`);
    await page.locator('#player-name').fill('Mia');
    await page.locator('button[type="submit"]').click();
    await page.getByText('Pick a game.').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${root}public/screenshots/${s.file}`, type: 'jpeg', quality: 82 });
    await ctx.close();
  }

  // The share card: a moment of a run, with the title over it.
  const HEAD = 64;
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 + HEAD } });
  await page.addInitScript(() => localStorage.setItem('rush_runner', 'luna'));
  await page.goto(`http://localhost:${PORT}/?nosw&debug&seed=8`);
  await page.locator('#player-name').fill('Mia');
  await page.locator('button[type="submit"]').click();
  await page.locator('section button').filter({ has: page.locator('h3', { hasText: /^Rush Runner$/ }) }).first().click();
  await page.getByRole('button', { name: '▶ Start running!' }).click({ timeout: 60_000 });
  await page.waitForFunction(() => !!window.__rush);
  await page.evaluate(() => { window.__rush.hold(true); window.__rush.autoplay(1010); });
  await page.addStyleTag({ content: `
    [data-testid="rush-3d"] > :not(:first-child) { display: none !important; }
    #share { position: fixed; z-index: 99; left: 56px; bottom: 48px; font-family: 'Fredoka One'; color: #fff; -webkit-text-stroke: 14px #1e1b4b; paint-order: stroke fill; line-height: .95; font-size: 104px; }
    #share small { display: block; font-size: 38px; color: #fde047; -webkit-text-stroke-width: 10px; margin-top: 18px; }` });
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'share'; d.innerHTML = 'Fun Quest<br>Arcade<small>Games, puzzles and party fun</small>'; document.body.append(d); });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${root}public/share.jpg`, type: 'jpeg', quality: 84, clip: { x: 0, y: HEAD, width: 1200, height: 630 } });
} finally {
  server.kill();
  await browser.close();
}
console.log('Made icons and screenshots.');
