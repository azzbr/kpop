import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, enterName, grid, openTile, readSave, watchErrors } from './helpers';

// 🥷 Ninja Slice through its ?debug hook (window.__ninja); the swipes are real pointer moves.

interface Item { kind: string; x: number; y: number }
interface NinjaHook {
  hold: (on?: boolean) => void;
  step: (n?: number) => void;
  autoplay: (n?: number, bombs?: boolean) => void;
  world: () => { score: number; hearts: number; tick: number; over: boolean; sliced: number; waves: number; items: Item[]; view: { w: number; h: number } };
  view: () => { w: number; h: number; scale: number };
}
declare global { interface Window { __ninja?: NinjaHook } }

/** Where the items of one kind are on the screen now, from left to right. */
const places = (page: Page, kind: string) => page.evaluate(k => {
  const w = window.__ninja!.world(), v = window.__ninja!.view(), r = document.querySelector('[data-testid="ninja-area"]')!.getBoundingClientRect();
  return w.items.filter(i => i.kind === k && i.y < v.h * 0.8).map(i => ({ x: r.left + i.x * v.scale, y: r.top + i.y * v.scale })).sort((a, b) => a.x - b.x);
}, kind);

test('Ninja Slice: the first round teaches, a swipe slices, a bomb costs a heart, the round pays', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await openApp(page, '/?debug&seed=5&nosw');
  await enterName(page, 'Mia');
  await openTile(page, /^Ninja Slice$/);
  await page.getByRole('button', { name: '▶ Start slicing!' }).click();
  await page.evaluate(() => { window.__ninja!.hold(true); window.__ninja!.step(85); });
  await expect(page.getByText('Swipe across the fruit!')).toBeVisible();

  // Wave 1: one fruit. Swipe right through it.
  const [one] = await places(page, 'fruit');
  await page.mouse.move(one.x - 90, one.y);
  await page.mouse.down();
  await page.mouse.move(one.x + 90, one.y, { steps: 5 });
  await page.mouse.up();
  expect(await page.evaluate(() => window.__ninja!.world().sliced)).toBe(1);
  await expect(page.getByTestId('ninja-score')).toHaveText('10');

  // Wave 2: three in a line, one swipe, a bonus of 15.
  await page.evaluate(() => { while (window.__ninja!.world().waves < 2) window.__ninja!.step(1); window.__ninja!.step(55); });
  await expect(page.getByText('Slice them all in one swipe!')).toBeVisible();
  const row = await places(page, 'fruit');
  expect(row).toHaveLength(3);
  const before = await page.evaluate(() => window.__ninja!.world().score);
  await page.mouse.move(row[0].x - 80, row[0].y);
  await page.mouse.down();
  await page.mouse.move(row[2].x + 60, row[2].y, { steps: 8 });
  await page.mouse.up();
  await page.evaluate(() => window.__ninja!.step(12));
  expect(await page.evaluate(() => window.__ninja!.world().sliced)).toBe(4);
  expect(await page.evaluate(() => window.__ninja!.world().score)).toBeGreaterThanOrEqual(before + 15 + 18);

  // Wave 3: the ink bomb.
  await page.evaluate(() => { while (window.__ninja!.world().waves < 3) window.__ninja!.step(1); window.__ninja!.step(50); });
  await expect(page.getByText("Don't touch the ink bomb!")).toBeVisible();
  const [bomb] = await places(page, 'bomb');
  await page.mouse.move(bomb.x, bomb.y - 90);
  await page.mouse.down();
  await page.mouse.move(bomb.x, bomb.y + 90, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('img', { name: '2 hearts left' })).toBeVisible();

  // The rest by itself, to the end of the time.
  await page.evaluate(() => window.__ninja!.autoplay(6000));
  await expect(page.getByText("Time's up!")).toBeVisible();
  await expect(page.getByTestId('round-stars')).toBeVisible();
  await expect(page.getByText(/\+\d+ XP · \+\d+ 🪙/)).toBeVisible();
  expect((await readSave(page))?.state.highScores?.ninja_slice ?? 0).toBeGreaterThan(1000);
  await page.getByRole('button', { name: 'Pick another game' }).click();
  await expect(grid(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test('Ninja Slice: turning the iPad keeps the round going, and pause stops the clock', async ({ page }) => {
  await openApp(page, '/?debug&seed=8&nosw');
  await enterName(page, 'Mia');
  await openTile(page, /^Ninja Slice$/);
  await page.getByRole('button', { name: '▶ Start slicing!' }).click();
  await page.evaluate(() => { window.__ninja!.hold(true); window.__ninja!.step(300); });
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await expect.poll(() => page.evaluate(() => { const v = window.__ninja!.view(); return Math.round(Math.min(v.w, v.h)) + ':' + (window.__ninja!.world().view.w === v.w); })).toBe('760:true');
  await page.evaluate(() => window.__ninja!.step(60));
  expect(await page.evaluate(() => { const w = window.__ninja!.world(); return w.items.every(i => i.x > 0 && i.x < w.view.w); })).toBe(true);
  await page.evaluate(() => window.__ninja!.hold(false));
  await page.getByRole('button', { name: /Pause/ }).click();
  const tick = await page.evaluate(() => window.__ninja!.world().tick);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.__ninja!.world().tick)).toBe(tick);
});
