import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, readSave, watchErrors, SAVE_KEY } from './helpers';

// The Islands look: what is only true here. What every look must do is in looks.spec.ts.
const SAVE = JSON.stringify({ version: 8, state: { userName: 'Mia', userCurrency: 240, recent: ['ninja_slice'], highScores: { game_2048: 6000 } } });
const known = (page: Page, more = '') => openApp(page, `/?nosw&look=islands${more}`, { seed: { [SAVE_KEY]: SAVE } });

test('somebody new picks a hero and a name, and is in the city', async ({ page }) => {
  const errors = watchErrors(page);
  // Nobody chose a look on this device: this is the one everybody gets.
  await openApp(page, '/?nosw', { look: null });
  await expect(page.locator('html[data-look="islands"]')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Choose your hero' })).toBeVisible();
  await page.getByRole('button', { name: 'Dragon', exact: true }).click();
  await page.getByRole('button', { name: 'Green', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Dragon', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // No typing needed.
  await page.getByRole('button', { name: 'Pick a fun name for me' }).click();
  const name = await page.locator('#player-name').inputValue();
  expect(name.length).toBeGreaterThan(2);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('isle_hero'))).toBe('{"who":"dragon","coat":"green","world":"city"}');
  // Next time: one tap.
  await page.goto('/?nosw');
  await expect(page.getByRole('heading', { name: 'Choose your hero' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByTestId('home')).toBeVisible();
  expect(errors).toEqual([]);
});

test('she travels between the two worlds, and her stars and coins come along', async ({ page }) => {
  const errors = watchErrors(page);
  await known(page);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-world', 'city');
  await page.getByRole('button', { name: 'Travel to Sky Islands' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-world', 'sky');
  // The ring of light has gone again, and the page is the same page.
  await expect(page.locator('.isl-journey')).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByRole('heading', { name: 'Mia', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^240 coins/ })).toBeVisible();
  await page.getByRole('button', { name: /^Puzzle Peak/ }).click();
  await expect(page.locator('[data-game="game_2048"]')).toContainText('6,000');
  await page.getByRole('button', { name: 'Back to all islands' }).click();
  // Next time she is still there; the front door offers both.
  await page.goto('/?nosw');
  await expect(page.locator('html')).toHaveAttribute('data-world', 'sky');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: /Change look/ }).click();
  await page.getByRole('button', { name: 'Neon City', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-world', 'city');
  await expect(page.locator('.isl-journey')).toHaveCount(0, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Robot', exact: true }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByTestId('home')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('isle_hero'))).toBe('{"who":"robot","coat":"pink","world":"city"}');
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
  await known(page, '&debug&level=3');
  await page.waitForFunction(() => 'WebGL2RenderingContext' in window);
  const has3D = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  test.skip(!has3D, 'no WebGL 2 on this machine');
  await page.waitForFunction(() => !!(window as unknown as { __isles?: unknown }).__isles, null, { timeout: 60_000 });
  type W = { hold(): void; step(s: number): void; info(): { where: string; world: string; flight: number; calls: number; hero: { ready: boolean; room: { x: number; w: number } } } };
  const step = (s: number) => page.evaluate(n => { const w = (window as unknown as { __isles: W }).__isles; w.hold(); w.step(n); return w.info(); }, s);
  await page.waitForFunction(() => (window as unknown as { __isles: W }).__isles.info().hero.ready, null, { timeout: 60_000 });
  const door = await step(0.1);
  expect(door).toMatchObject({ where: 'door', world: 'city' });
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.locator('[data-room="puzzle"]').click();
  const there = await step(2.5);
  expect(there).toMatchObject({ where: 'puzzle', flight: 1 });
  // She stands somewhere else on the page now, and smaller.
  expect(there.hero.room.w).toBeLessThan(door.hero.room.w);
  expect(there.calls).toBeLessThan(170);
  expect(errors).toEqual([]);
});

// A graphics chip can be taken away at any moment. Safari then hands out nothing instead of a shader, which used to
// throw in the middle of a picture (seen once in a test run).
const chipBreaks = (page: Page, after: number) => page.addInitScript(n => {
  const p = WebGL2RenderingContext.prototype, make = p.createShader; let left = n;
  p.createShader = function (this: WebGL2RenderingContext, t: number) { return left-- > 0 ? make.call(this, t) : null; };
  const lost = p.isContextLost; p.isContextLost = function (this: WebGL2RenderingContext) { return left < 0 || lost.call(this); };
}, after);
for (const after of [0, 14, 60]) {
  test(`a graphics chip that breaks after ${after} shaders leaves her with the drawn page`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'software 3D is only switched on for Chromium');
    test.setTimeout(120_000);
    await chipBreaks(page, after);
    const errors = watchErrors(page);
    await known(page, '&level=3');
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await page.getByRole('button', { name: /^Puzzle Peak/ }).click();
    await expect(page.locator('[data-game="game_2048"]')).toBeVisible();
    await page.getByRole('button', { name: 'Back to all islands' }).click();
    await page.getByRole('button', { name: 'Travel to Sky Islands' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-world', 'sky');
    await expect(page.locator('.isl-journey')).toHaveCount(0, { timeout: 20_000 });
    await expect(page.locator('.isl-world canvas')).toHaveCount(0, { timeout: 20_000 });
    expect(errors).toEqual([]);
  });
}
