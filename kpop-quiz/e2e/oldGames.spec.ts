import { test, expect } from '@playwright/test';
import { openApp, enterName, openTile, watchErrors } from './helpers';

// Bugs fixed in the older games (Oct 2026): each of these used to be broken on iPad.

test('Crossword Mini can be typed into with the on-screen keyboard', async ({ page }) => {
  const errors = watchErrors(page);
  await openApp(page, '/');
  await enterName(page, 'Mia');
  await openTile(page, 'Crossword Mini');
  await page.getByRole('button', { name: '▶ Play' }).click();
  const first = page.locator('[aria-label^="Row "]').first();
  await first.click();
  await page.getByRole('group', { name: 'Keyboard' }).getByRole('button', { name: 'S', exact: true }).click();
  await expect(page.locator('[aria-label^="Row "][aria-label$=", S"]').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('classic Rush Runner shows JUMP and DUCK buttons on iPad', async ({ page }) => {
  await openApp(page, '/', { seed: { rush_style: 'classic' } });
  await enterName(page, 'Mia');
  await openTile(page, 'Rush Runner');
  await page.getByRole('button', { name: /^▶/ }).click();
  await expect(page.getByRole('button', { name: /JUMP/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /DUCK/ })).toBeVisible();
  const box = (await page.getByRole('button', { name: /JUMP/ }).boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(64);
});

test('Trophy Room lists every game badge', async ({ page }) => {
  await openApp(page, '/');
  await enterName(page, 'Mia');
  await openTile(page, 'Trophy Room');
  await expect(page.getByRole('tab', { name: /Badges/ })).toBeVisible();
  await expect(page.getByText(/\d+\s*\/\s*\d{2,}/).first()).toBeVisible();
  await expect(page.getByText('Arena Winner')).toBeVisible();
  await page.getByRole('tab', { name: /Streak/ }).click();
  await expect(page.getByRole('button', { name: 'Previous month' })).toBeVisible();
});
