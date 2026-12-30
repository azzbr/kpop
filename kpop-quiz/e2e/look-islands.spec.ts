import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, readSave, watchErrors, SAVE_KEY } from './helpers';

// The Islands look: what is only true here. What every look must do is in looks.spec.ts.
const SAVE = JSON.stringify({ version: 8, state: { userName: 'Mia', userCurrency: 240, recent: ['ninja_slice'], highScores: { game_2048: 6000 } } });
const known = (page: Page, more = '') => openApp(page, `/?nosw&look=islands${more}`, { seed: { [SAVE_KEY]: SAVE } });

test('somebody new picks a hero and a name, and is on the islands', async ({ page }) => {
  const errors = watchErrors(page);
  await openApp(page, '/?nosw&look=islands');
  await expect(page.getByRole('heading', { name: 'Who are you today?' })).toBeVisible();
  await page.getByRole('button', { name: 'Panda' }).click();
  await page.getByRole('button', { name: 'Green' }).click();
  await expect(page.getByRole('button', { name: 'Panda' })).toHaveAttribute('aria-pressed', 'true');
  // No typing needed.
  await page.getByRole('button', { name: 'Pick a fun name for me' }).click();
  const name = await page.locator('#player-name').inputValue();
  expect(name.length).toBeGreaterThan(2);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('heading', { name: `Hi, ${name}!` })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('isle_hero'))).toBe('{"who":"panda","coat":"green"}');
  // Next time: one tap.
  await page.goto('/?nosw');
  await expect(page.getByRole('heading', { name: 'Who are you today?' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByTestId('home')).toBeVisible();
  expect(errors).toEqual([]);
});

test('any game is two taps away, by island or by name', async ({ page }) => {
  await known(page);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: /^Studio Grove/ }).click();
  await expect(page.getByRole('heading', { name: 'Studio Grove' })).toBeVisible();
  await page.locator('[data-game="beat_maker"]').click();
  await expect(page.getByRole('heading', { name: /Beat Maker/ })).toBeVisible();
  await page.locator('[data-back]').first().click();
  await expect(page.getByRole('heading', { name: 'Studio Grove' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to all islands' }).click();
  await page.getByRole('button', { name: 'All games' }).click();
  await page.getByRole('searchbox', { name: 'Find a game' }).fill('sudo');
  await expect(page.locator('.isl-board [data-game]')).toHaveCount(1);
  await page.locator('.isl-board [data-game="mini_sudoku"]').click();
  await expect(page.getByTestId('game-card')).toBeVisible();
  // The card that grew into the game has gone, and never catches a tap.
  await expect(page.locator('.isl-portal')).toHaveCount(0);
});

test('every game has a cover', async ({ page }) => {
  await known(page);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: 'All games' }).click();
  const cards = page.locator('.isl-board [data-game]');
  await expect(cards.first()).toBeVisible();
  expect(await cards.evaluateAll(list => list.filter(c => !c.querySelector('.isl-pic img')).map(c => c.getAttribute('data-game')))).toEqual([]);
});

test('friends get into a room with a link, a scan and four letters', async ({ page, context }) => {
  // The host makes a room with one tap on Party Square.
  await known(page, '&localroom');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: /^Party Square/ }).click();
  await page.getByRole('button', { name: 'Make a room' }).click();
  const link = await page.getByTestId('join-square').getAttribute('data-link');
  const code = /\?join=([A-Z]{4})$/.exec(link ?? '')?.[1] ?? '';
  expect(code).toHaveLength(4);
  await expect(page.getByText(code, { exact: true })).toBeVisible();

  // Somebody new opens the link (scanning gives the same address): a hero, a name, and she is in.
  const ada = await context.newPage();
  await ada.goto(`/?nosw&look=islands&localroom&join=${code.toLowerCase()}`);
  expect(ada.url()).not.toContain('join=');
  await expect(ada.getByText(`Room ${code} is waiting for you`)).toBeVisible();
  await ada.locator('#player-name').fill('Ada');
  await ada.getByRole('button', { name: `Join room ${code}` }).click();
  await expect(ada.getByText('Players in the room (2)')).toBeVisible();

  // And somebody types the four letters on the first screen.
  const ben = await context.newPage();
  await ben.goto('/?nosw&look=islands&localroom');
  await ben.locator('#player-name').fill('Ben');
  await ben.getByRole('button', { name: 'Join friends' }).click();
  for (const c of code) await ben.getByRole('group', { name: 'Keyboard' }).getByRole('button', { name: c, exact: true }).click();
  await expect(ben.getByText('Players in the room (3)')).toBeVisible();
  await expect(page.getByText('Ada', { exact: true })).toBeVisible();
  await expect(page.getByText('Ben', { exact: true })).toBeVisible();
});

test('the sheet for the four letters has real keys, and nothing lies on top of them', async ({ page }) => {
  await page.goto('/?nosw&look=islands&event=winter');
  const flake = page.getByRole('button', { name: /^Hidden snowflake/ });
  await expect(flake).toBeVisible();
  await page.getByRole('button', { name: 'Join friends' }).click();
  await expect(flake).toBeHidden();
  const keys = page.getByRole('group', { name: 'Keyboard' }).getByRole('button');
  for (const name of ['A', 'M', 'Enter', 'Backspace']) {
    const look = await keys.and(page.getByRole('button', { name, exact: true })).evaluate(k => { const s = getComputedStyle(k); return s.backgroundImage !== 'none' || s.backgroundColor !== 'rgba(0, 0, 0, 0)'; });
    expect(look, name).toBe(true);
  }
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(flake).toBeVisible();
});

test('a link works in the classic look too, and a wrong one does nothing', async ({ page }) => {
  await openApp(page, '/?nosw&look=classic&join=KATS');
  await expect(page.getByRole('button', { name: /Join room KATS/ })).toBeVisible();
  await page.evaluate(() => sessionStorage.clear());
  await page.goto('/?nosw&join=%3Cb%3E');
  await expect(page.getByRole('button', { name: /Let's Play/ })).toBeVisible();
  expect((await readSave(page))?.state.userName ?? '').toBe('');
});

test('the 3D world draws, flies to an island and follows her hero', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'software 3D is only switched on for Chromium');
  test.setTimeout(150_000);
  const errors = watchErrors(page);
  await known(page, '&debug&level=3&hour=12');
  await page.waitForFunction(() => 'WebGL2RenderingContext' in window);
  const has3D = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  test.skip(!has3D, 'no WebGL 2 on this machine');
  await page.waitForFunction(() => !!(window as unknown as { __isles?: unknown }).__isles, null, { timeout: 60_000 });
  type W = { hold(): void; step(s: number): void; info(): { where: string; meAt: string; flight: number; calls: number } };
  const step = (s: number) => page.evaluate(n => { const w = (window as unknown as { __isles: W }).__isles; w.hold(); w.step(n); return w.info(); }, s);
  expect(await step(0.1)).toMatchObject({ where: 'door', meAt: 'raft' });
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.locator('[data-room="puzzle"]').click();
  const there = await step(2.5);
  expect(there).toMatchObject({ where: 'puzzle', meAt: 'puzzle', flight: 1 });
  expect(there.calls).toBeLessThan(90);
  expect(errors).toEqual([]);
});
