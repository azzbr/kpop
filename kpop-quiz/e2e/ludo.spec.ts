import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, enterName, openTile, readSave, watchErrors, arenaCreate, arenaJoin } from './helpers';

// 🎲 Ludo: one iPad, against computers and online. `?flat` uses the drawn board, so most of this runs
// quickly everywhere; one test looks at the 3D table where the browser can draw it.

const run = <T,>(page: Page, body: string) => page.evaluate(`(() => { const g = window.__ludo; ${body} })()`) as Promise<T>;
const table = (page: Page) => page.getByTestId('ludo');
async function open(page: Page, query = '&flat', seed: Record<string, string> = {}) {
  await openApp(page, `/?debug&seed=5&nosw${query}`, { seed });
  await enterName(page, 'Mia');
  await openTile(page, /^Ludo$/);
  await expect(table(page)).toHaveAttribute('data-table', /./, { timeout: 60_000 });
}

test('choose who plays, throw the dice, pick a piece', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  // Two people, one of them with a typed name and another animal.
  await page.getByRole('button', { name: '2 players' }).click();
  await page.getByRole('button', { name: 'Fox is a computer. Make it a person' }).click();
  await page.getByRole('button', { name: 'Change the name Player 2' }).click();
  for (const k of ['L', 'E', 'O']) await page.getByRole('button', { name: k, exact: true }).click();
  await expect(page.getByTestId('ludo-name')).toHaveText('Leo');
  await page.getByRole('button', { name: 'Enter', exact: true }).click();
  await page.getByRole('button', { name: /^Leo is a fox/ }).click();
  await expect(page.getByRole('button', { name: /^Leo is a frog/ })).toBeVisible();
  await page.getByRole('button', { name: '▶ Start' }).click();

  // Mia first: press the dice, shake, let go. (The start card catches taps until it has faded away.)
  await expect.poll(() => run<string>(page, 'return g.status')).toBe('playing');
  await expect(page.getByTestId('game-card')).toHaveCount(0);
  await run(page, 'g.hold(); g.put(x => { x.turn = 0; x.phase = "roll"; x.players[0].at = [4, 20]; x.players[1].at = [-1, 30]; x.goodies = []; })');
  await expect(table(page)).toHaveAttribute('data-ready', 'roll');
  const dice = page.getByTestId('dice'), box = (await dice.boundingBox())!, before = await run<number>(page, 'return g.n');
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(60);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 30, box.y - 20, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => run<number>(page, 'return g.n')).toBe(before + 1);

  // A five: two pieces could go. A tap on the board picks one.
  await run(page, 'g.put(x => { x.phase = "move"; x.dice = 5; x.wished = false; x.turn = 0; x.players[0].at = [4, 20]; })');
  await expect(table(page)).toHaveAttribute('data-ready', 'move');
  await expect(page.getByRole('group', { name: 'Moves' }).getByRole('button')).toHaveCount(2);
  const at = await run<[number, number]>(page, 'return g.scene.spot(0, 1)'), board = (await table(page).boundingBox())!;
  await page.mouse.click(board.x + at[0], board.y + at[1]);
  await expect.poll(() => run<number[]>(page, 'return g.game.players[0].at')).toEqual([4, 25]);
  expect(errors).toEqual([]);
});

test('a wish chooses the number, and winning against three pays', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  await page.getByRole('button', { name: '▶ Start' }).click();
  await expect.poll(() => run<string>(page, 'return g.status')).toBe('playing');
  await run(page, 'g.hold(); g.put(x => { x.turn = 0; x.phase = "roll"; x.goodies = []; x.players[0].at = [56, 53]; x.players[0].wishes = 1; x.players[1].at = [3, 9]; })');
  await page.getByRole('button', { name: 'Use a wish' }).click();
  await run(page, 'g.hold(false)');
  await page.getByRole('dialog', { name: 'Your wish' }).getByRole('button', { name: 'Wish for 3' }).click();
  // Only one piece can go, so it goes by itself, and that is the game.
  await expect(page.getByRole('list', { name: 'How everybody did' }).getByRole('listitem').first()).toContainText('Mia', { timeout: 30_000 });
  await expect(page.getByTestId('round-stars')).toBeVisible();
  await expect.poll(async () => (await readSave(page))?.state.highScores?.ludo).toBeGreaterThanOrEqual(300);
  await page.getByRole('button', { name: '👥 Change players' }).click();
  await expect(page.getByRole('group', { name: 'How many play' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a game waits on the table until she comes back', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Long · 4 pieces' }).click();
  await page.getByRole('button', { name: '▶ Start' }).click();
  await run(page, 'g.hold(); g.auto(40); g.scene.hurry()');
  const was = await run<number[][]>(page, 'return g.game.players.map(p => p.at)');
  expect(was[0]).toHaveLength(4);
  await page.goto('/?debug&seed=5&nosw&flat');
  await enterName(page, 'Mia');
  await openTile(page, /^Ludo$/);
  await expect(page.getByText('Your game is still on the table.')).toBeVisible();
  await page.getByRole('button', { name: '▶ Carry on' }).click();
  await run(page, 'g.hold()');
  await expect.poll(() => run<string>(page, 'return g.status')).toBe('playing');
  expect(await run<number>(page, 'return g.game.players.length')).toBe(4);
  expect(await run<number[][]>(page, 'return g.game.players.map(p => p.at)')).toEqual(was);
});

test('the 3D table stands, and a whole turn can be played on it', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = watchErrors(page);
  await openApp(page, '/?debug&seed=5&nosw&level=3');
  await enterName(page, 'Mia');
  test.skip(!(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2') && 'DecompressionStream' in window)), 'this browser has no WebGL 2');
  await openTile(page, /^Ludo$/);
  await expect(table(page)).toHaveAttribute('data-table', '3d', { timeout: 90_000 });
  await page.getByRole('button', { name: '▶ Start' }).click();
  await run(page, 'g.hold(); g.put(x => { x.turn = 0; x.phase = "move"; x.dice = 5; x.goodies = []; x.players[0].at = [4, 20]; })');
  await expect(table(page)).toHaveAttribute('data-ready', 'move', { timeout: 30_000 });
  await expect.poll(() => run<number>(page, 'return g.scene.info().calls')).toBeGreaterThan(20);
  // The camera has to stand still before a tap can be aimed (it swings in at the start, in the table's own time).
  await expect.poll(() => run<number>(page, 'return g.scene.time - g.scene.began'), { timeout: 60_000 }).toBeGreaterThan(1.7);
  await expect(page.getByTestId('game-card')).toHaveCount(0);
  const at = await run<[number, number]>(page, 'return g.scene.spot(0, 1)'), board = (await table(page).boundingBox())!;
  expect(at[0]).toBeGreaterThan(0); expect(at[0]).toBeLessThan(board.width); expect(at[1]).toBeGreaterThan(0); expect(at[1]).toBeLessThan(board.height);
  await page.mouse.click(board.x + at[0], board.y + at[1]);
  await expect.poll(() => run<number[]>(page, 'return g.game.players[0].at')).toEqual([4, 25]);
  await run(page, 'g.scene.hurry()');
  // Every dice tray lies under its button.
  const trays = await run<[number, number, number][]>(page, 'return [0,1,2,3].map(n => { const v = g.scene.view; const p = g.scene.pixel(v.at[n][0], v.at[n][1], -0.62 - g.scene.ground(v.at[n][0], v.at[n][1])); return [n, p[0] - v.lay.trays[n][0], p[1] - v.lay.trays[n][1]]; })');
  for (const [n, dx, dy] of trays) expect(Math.hypot(dx, dy), `tray ${n}`).toBeLessThan(6);
  expect(errors).toEqual([]);
});

test('online: two friends and two computers at one table', async ({ context, page: host }) => {
  test.setTimeout(150_000);
  const errors = watchErrors(host);
  const arena = async (page: Page, name: string, clear: boolean) => { await openApp(page, '/?localroom&flat', { clear }); await enterName(page, name); await openTile(page, 'Friends Arena'); };
  await arena(host, 'Host', true);
  const code = await arenaCreate(host), leo = await context.newPage();
  await arena(leo, 'Leo', false);
  await arenaJoin(leo, code);
  await expect(host.getByText('Players in the room (2)')).toBeVisible();
  await host.locator('button').filter({ hasText: /^.*Ludo/ }).first().click();
  await host.getByRole('button', { name: /START/ }).last().click();
  for (const p of [host, leo]) { await expect(table(p)).toBeVisible({ timeout: 30_000 }); await expect(p.getByLabel('Host', { exact: true })).toBeVisible({ timeout: 30_000 }); }
  // Both throw when it is their turn; the computers play in between.
  const threw = new Set<Page>();
  await expect(async () => {
    for (const p of [host, leo]) { const d = p.getByTestId('dice'); if (await d.isVisible()) { await d.press('Enter'); threw.add(p); } }
    expect(threw.size).toBe(2);
  }).toPass({ timeout: 90_000, intervals: [400] });
  expect(errors).toEqual([]);
});
