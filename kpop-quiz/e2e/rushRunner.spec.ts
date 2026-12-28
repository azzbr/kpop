import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, enterName, grid, openTile, readSave, watchErrors } from './helpers';

// 🏃 Rush Runner's 3D city, driven through its ?debug hook (window.__rush). Browsers without WebGL 2
// get the classic runner instead, so the 3D tests are skipped there.

interface RushHook {
  hold: (on?: boolean) => void;
  step: (n?: number) => void;
  autoplay: (n?: number, care?: number) => void;
  press: (m: 'left' | 'right' | 'up' | 'down') => void;
  state: () => { score: number; dist: number; lane: number; y: number; roll: number; hearts: number; coins: number; over: boolean };
}
declare global { interface Window { __rush?: RushHook } }

const has3D = (page: Page) => page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
const state = (page: Page) => page.evaluate(() => window.__rush!.state());

async function openCity(page: Page, path = '/?debug&seed=5&nosw') {
  await openApp(page, path);
  await enterName(page, 'Mia');
  test.skip(!(await has3D(page)), 'this browser has no WebGL 2');
  await openTile(page, /^Rush Runner$/);
  await expect(page.getByRole('button', { name: '▶ Start running!' })).toBeVisible({ timeout: 45_000 });
}

test('a 3D run: pick a runner, steer by swipe and keys, finish, get stars and coins', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = watchErrors(page);
  await openCity(page);
  await page.getByRole('button', { name: 'Luna' }).click();
  await expect(page.getByRole('button', { name: 'Luna' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '▶ Start running!' }).click();
  await expect.poll(() => page.evaluate(() => !!window.__rush)).toBe(true);
  await page.evaluate(() => window.__rush!.hold(true));
  await expect(page.getByText('Swipe ← or → to change lane')).toBeVisible();

  // A swipe across the city changes lane; the arrow keys jump and roll.
  const box = (await page.getByTestId('rush-3d').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  expect((await state(page)).lane).toBe(1);
  await page.keyboard.press('ArrowUp');
  await page.evaluate(() => window.__rush!.step(10));
  expect((await state(page)).y).toBeGreaterThan(0.5);
  await page.evaluate(() => window.__rush!.step(60));
  await page.keyboard.press('ArrowDown');
  expect((await state(page)).roll).toBeGreaterThan(0);

  // A careful minute, then nobody steers: three bonks end the run.
  await page.evaluate(() => window.__rush!.autoplay(3600));
  const mid = await state(page);
  expect(mid.over).toBe(false);
  expect(mid.coins).toBeGreaterThan(10);
  await page.evaluate(() => { for (let i = 0; i < 40 && !window.__rush!.state().over; i++) window.__rush!.step(300); });
  await expect(page.getByTestId('round-stars')).toBeVisible();
  await expect(page.getByText(/\+\d+ XP · \+\d+ 🪙/)).toBeVisible();
  const best = (await readSave(page))?.state.highScores?.rush_3d ?? 0;
  expect(best).toBeGreaterThan(400);
  await page.getByRole('button', { name: 'Pick another game' }).click();
  await expect(grid(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test('the classic runner is one tap away, stays picked, and leads back to the city', async ({ page }) => {
  test.setTimeout(120_000);
  await openCity(page);
  await page.getByRole('button', { name: /Play the classic runner/ }).click();
  await expect(page.getByRole('button', { name: '🦖 Dino Valley' })).toBeVisible();
  await page.getByRole('button', { name: '← Back' }).click();
  await openTile(page, /^Rush Runner$/);
  await expect(page.getByRole('button', { name: '🦖 Dino Valley' })).toBeVisible();
  await page.getByRole('button', { name: /Try the new 3D city/ }).click();
  await expect(page.getByRole('button', { name: 'Bruno' })).toBeVisible();
});

test('without WebGL the tile opens the classic runner', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type === 'webgl2' ? null : (real as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await openApp(page, '/?nosw');
  await enterName(page, 'Mia');
  await openTile(page, /^Rush Runner$/);
  await expect(page.getByRole('button', { name: '🦖 Dino Valley' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Try the new 3D city/ })).toHaveCount(0);
});
