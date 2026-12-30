import { test, expect } from '@playwright/test';
import { openApp, readSave, enterName, SAVE_KEY } from './helpers';

test('an old version-1 save is migrated and keeps progress', async ({ page }) => {
  const v1 = {
    version: 1,
    state: { userName: 'Mia', xp: 777, userCurrency: 42, highScores: { paper_clash: 123 }, inventory: ['rare_star'] },
  };
  await openApp(page, '/', { seed: { [SAVE_KEY]: JSON.stringify(v1) } });

  // The name comes back on the Welcome screen.
  await expect(page.locator('#player-name')).toHaveValue('Mia');

  // Zustand writes the migrated state back after hydration.
  await expect.poll(async () => (await readSave(page))?.version ?? 0).toBeGreaterThanOrEqual(3);
  await page.reload();
  await expect(page.locator('#player-name')).toHaveValue('Mia');

  const save = (await readSave(page))!;
  expect(save.version).toBeGreaterThanOrEqual(3);
  expect(save.state.userName).toBe('Mia');
  expect(save.state.xp).toBe(777);
  expect(save.state.userCurrency).toBe(42);
  expect(save.state.highScores).toMatchObject({ paper_clash: 123 });
  expect(save.state.inventory).toContain('rare_star');

  // And the grid shows the kept best score.
  await enterName(page, 'Mia');
  const tile = page.locator('section button').filter({ has: page.locator('h3', { hasText: /^Paper Clash$/ }) });
  await expect(tile).toContainText('Best: 123');
});

test('old scattered localStorage keys are imported once, then removed', async ({ page }) => {
  await openApp(page, '/', { seed: { kpop_xp: '321', ninja_best: '77' } });

  // Legacy keys are deleted as soon as the store hydrates.
  await expect.poll(() => page.evaluate(() => [localStorage.getItem('kpop_xp'), localStorage.getItem('ninja_best')]))
    .toEqual([null, null]);

  // The store only writes on the first change, so enter a name to save.
  await enterName(page, 'Legacy');
  await expect.poll(async () => (await readSave(page))?.state.userName).toBe('Legacy');
  const save = (await readSave(page))!;
  expect(save.state.highScores?.ninja_slice).toBe(77);
  expect(save.state.xp).toBe(321);

  // Still there after a reload, and the legacy keys don't come back.
  await page.reload();
  const again = (await readSave(page))!;
  expect(again.state.highScores?.ninja_slice).toBe(77);
  expect(again.state.xp).toBe(321);
  expect(await page.evaluate(() => localStorage.getItem('kpop_xp'))).toBeNull();
});

test('Reset all progress really starts over: scores, levels, the town, everything but the look', async ({ page }) => {
  await openApp(page, '/?nosw', { seed: {
    [SAVE_KEY]: JSON.stringify({ state: { userName: 'Mia', xp: 900, userCurrency: 300, highScores: { gem_quest: 900 } }, version: 8 }),
    gem_stars: '{"c1":3}', robo_stars: '{"g1":3}', wordgarden_stars: '{"1":3}', cafe_day: '4', tinytown: '{"w":5}', look: 'classic',
  } });
  await enterName(page, 'Mia');
  await page.getByRole('button', { name: '👪 Grown-ups' }).click();
  const [a, b] = (await page.getByText(/\d+ × \d+ = \?/).innerText()).match(/\d+/g)!.map(Number);
  for (const d of String(a * b)) await page.getByRole('button', { name: d, exact: true }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await page.getByRole('button', { name: '🗑️ Reset all progress' }).click();
  await page.getByRole('button', { name: 'Tap again to really delete everything' }).click();
  await expect(page.locator('#player-name')).toBeVisible();
  await expect(page.locator('#player-name')).toHaveValue('');
  // (The welcome screen has started counting its visits again.)
  const left = await page.evaluate(() => Object.keys(localStorage).filter(k => !['funquest-save', 'funquest-welcome-visits'].includes(k) && !k.startsWith('__')));
  expect(left).toEqual(['look']);
  const save = await readSave(page);
  expect(save?.state.xp ?? 0).toBe(0);
  expect(save?.state.highScores ?? {}).toEqual({});
});
