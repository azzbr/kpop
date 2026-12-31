import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { openApp } from './helpers';

// The fonts ship with the app (src/fonts.css + src/assets/fonts), so an installed app looks the
// same offline. This runs with the service worker on (no ?nosw).

const loadedFonts = (page: Page) => page.evaluate(async () => {
  await document.fonts.ready;
  return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/['"]/g, ''));
});

test('the fonts come with the app, are stored for offline use, and still load offline', async ({ page, context, browserName }) => {
  const outside: string[] = [];
  page.on('request', r => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) outside.push(r.url()); });

  await openApp(page, '/');
  await expect(page.locator('#player-name')).toBeVisible();
  await expect.poll(() => loadedFonts(page)).toEqual(expect.arrayContaining(['Fredoka One', 'Fredoka', 'Nunito']));
  expect(outside, 'no font requests to Google').toEqual([]);

  test.skip(browserName === 'webkit', 'Playwright drives service workers in Chromium only');

  // The service worker installs (it waits 1.5 s after start-up), stores the fonts and takes over.
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 20_000 }).toBe(true);
  const cachedFonts = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const key of await caches.keys()) for (const req of await (await caches.open(key)).keys()) urls.push(new URL(req.url).pathname);
    return urls.filter(u => u.endsWith('.woff2'));
  });
  // Every font file in the app is stored: the whole app's, Flight Compass's and each look's (src/looks/<id>/fonts).
  const fontNames = cachedFonts.map(u => u.replace(/^\/assets\//, '').replace(/-[\w-]{8}\.woff2$/, '')).sort();
  const src = new URL('../src/', import.meta.url);
  const ours = (readdirSync(src, { recursive: true }) as string[]).filter(f => f.endsWith('.woff2')).map(f => f.replace(/^.*[\\/]/, '').replace('.woff2', '')).sort();
  expect(ours).toEqual(expect.arrayContaining(['fredoka-one-latin-400-normal', 'nunito-latin-wght-normal', 'oswald-latin-700']));
  expect(fontNames).toEqual(ours);

  // No internet: a fresh tab still opens the app with the same fonts.
  await context.setOffline(true);
  const offline = await context.newPage();
  await offline.goto('/');
  await expect(offline.locator('#player-name')).toBeVisible();
  await expect.poll(() => loadedFonts(offline)).toEqual(expect.arrayContaining(['Fredoka One', 'Nunito']));
  await context.setOffline(false);
});

test('the front door, the home page and the pictures of the games are there without internet', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright drives service workers in Chromium only');
  // A new device, the look everybody gets.
  await openApp(page, '/', { look: null });
  await expect(page.locator('html[data-look="islands"]')).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 30_000 }).toBe(true);
  await context.setOffline(true);
  const offline = await context.newPage(), missing: string[] = [];
  // (A song is stored when it is played for the first time, so on a new device there is none yet.)
  offline.on('requestfailed', r => { if (!/supabase|\/musickpop\//.test(r.url())) missing.push(r.url()); });
  await offline.goto('/');
  await offline.locator('#player-name').fill('Mia');
  await offline.getByRole('button', { name: 'Play', exact: true }).click();
  await offline.getByRole('button', { name: /^Arcade Harbour/ }).click();
  const cover = offline.locator('[data-game="billiards"] img').first();
  await expect(cover).toBeVisible();
  await expect.poll(() => cover.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  expect(missing).toEqual([]);
  await context.setOffline(false);
});
