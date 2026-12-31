import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, enterName, openTile, readSave, watchErrors } from './helpers';

// 🎱 Billiards: real fingers for the cue and the pull, the ?debug hook to set the balls and to skip the rolling.
const open = async (page: Page, more = '&flat') => { await openApp(page, `/?debug&seed=5&nosw${more}`); await enterName(page, 'Mia'); await openTile(page, /^Billiards$/); };
const run = <T,>(page: Page, body: string) => page.evaluate(`(() => { const g = window.__billiards; ${body} })()`) as Promise<T>;
/** Lets the balls roll until they lie still, and not a moment longer. */
const REST = 'for (let i = 0; i < 400 && g.match.phase === "roll"; i++) g.step(5);';
const begin = async (page: Page) => { await page.getByRole('button', { name: '▶ Start' }).click(); await expect.poll(() => run(page, 'return g.status + g.ready')).toBe('playingtrue'); await run(page, 'g.hold()'); await expect(page.getByTestId('game-card')).toHaveCount(0); };

test('turn the cue, pull, let go: a ball goes in, she has a kind and goes again', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page); await begin(page);
  await run(page, 'g.put({ 0: [10, 20], 1: [12, 25], 2: [-5, 0], 12: [0, -8], 13: [4, -14], 8: [0, -20] })');
  const table = (await page.getByTestId('billiards-table').boundingBox())!, [x, y] = await run<[number, number]>(page, 'return g.on(12, 25)');
  // A tap on the ball points the cue at it.
  await page.mouse.click(table.x + x, table.y + y);
  expect(await run<number>(page, 'return g.angle')).toBeCloseTo(Math.atan2(5, 2), 1);
  // Dragging round the white ball turns it.
  const [wx, wy] = await run<[number, number]>(page, 'return g.on(10, 20)'), before = await run<number>(page, 'return g.angle');
  await page.mouse.move(table.x + wx - 90, table.y + wy); await page.mouse.down(); await page.mouse.move(table.x + wx - 80, table.y + wy - 60, { steps: 5 }); await page.mouse.up();
  expect(Math.abs(await run<number>(page, 'return g.angle') - before)).toBeGreaterThan(0.1);
  await run(page, `g.aim(${Math.atan2(4.25, 2)})`);
  // Pull the cue at the side and let go; back to the top would be "not now".
  const bar = (await page.getByTestId('power').boundingBox())!, px = bar.x + bar.width / 2;
  await page.mouse.move(px, bar.y + 40); await page.mouse.down(); await page.mouse.move(px, bar.y + 160, { steps: 4 }); await page.mouse.move(px, bar.y + 36, { steps: 4 }); await page.mouse.up();
  expect(await run(page, 'return g.match.phase')).toBe('aim');
  await page.mouse.down(); await page.mouse.move(px, bar.y + 40 + bar.height * 0.22, { steps: 5 }); await page.mouse.up();
  expect(await run(page, 'return g.match.phase')).toBe('roll');
  // (Messages go by themselves after a few seconds: start looking before the balls lie still.)
  const told = page.getByRole('status').filter({ hasText: 'You have the full colours!' }).waitFor({ timeout: 20_000 });
  await run(page, REST);
  await told;
  expect(await run(page, 'return g.match.balls.find(b => b.n === 1).down')).toBe(true);
  await expect(page.getByTestId('plate-0')).toHaveAttribute('data-turn', 'true');
  expect(errors).toEqual([]);
});

test('the computer plays, the black ball last wins, and a game waits until she comes back', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page); await begin(page);
  // Nothing touched: a foul, and the computer may put the white ball anywhere. It plays by itself.
  const foul = page.getByRole('status').filter({ hasText: 'no ball was touched' }).waitFor({ timeout: 20_000 });
  await run(page, 'g.put({ 0: [0, 20], 1: [-8, 0], 2: [9, 4], 12: [5, -8], 13: [-4, -14], 8: [0, -22] }, { first: "full" }); g.aim(0); g.hit(0.12); ' + REST);
  await foul;
  await expect.poll(() => run<number>(page, 'if (g.match.shots[1] < 1) g.step(200); return g.match.shots[1]')).toBeGreaterThan(0);
  await run(page, 'for (let i = 0; i < 60 && !(g.match.turn === 0 && g.match.phase !== "roll"); i++) g.step(120)');
  // She leaves; the game is still on the table.
  await page.locator('[data-back]').first().click(); await openTile(page, /^Billiards$/);
  await expect(page.getByText(/Your game is still on the table/)).toBeVisible();
  await page.getByRole('button', { name: '▶ Carry on' }).click(); await expect.poll(() => run(page, 'return g.status + g.ready')).toBe('playingtrue'); await run(page, 'g.hold()');
  await run(page, 'g.put({ 0: [10, 24], 8: [12, 27], 12: [0, 0] }, { first: "full", turn: 0 }); g.aim(Math.atan2(3, 2)); g.hit(0.25); ' + REST);
  await expect(page.getByText('You won!')).toBeVisible();
  await expect.poll(async () => (await readSave(page))?.state.highScores.billiards).toBe(240);
  expect(await page.evaluate(() => localStorage.getItem('billiards_game'))).toBeNull();
  expect(errors).toEqual([]);
});

test('two players take turns, and the choice is kept', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /Two players/ }).click(); await page.getByRole('button', { name: /Full · 7 balls/ }).click(); await page.getByRole('button', { name: 'Red', exact: true }).click();
  await begin(page);
  expect(await run(page, 'return g.match.balls.length')).toBe(16);
  await expect(page.getByTestId('plate-1')).toContainText('Player 2');
  const first = await run<number>(page, 'return g.match.turn');
  await run(page, 'g.put({ 0: [0, 10], 1: [0, 0], 9: [9, 9], 8: [0, -15] }); g.aim(-Math.PI / 2); g.hit(0.22); ' + REST);
  expect(await run(page, 'return g.match.turn')).toBe(1 - first);
  expect(await page.evaluate(() => localStorage.getItem('billiards_setup'))).toBe('{"two":true,"level":"easy","each":7,"cloth":"red"}');
});

test('the 3D table draws', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'software 3D is only switched on for Chromium');
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await open(page, '&level=3');
  await page.waitForFunction(() => '__billiards' in window);
  test.skip(await run<boolean>(page, 'return g.flat'), 'no WebGL 2 on this machine');
  await begin(page); await run(page, 'g.hit(0.9); g.step(40)');
  await expect.poll(() => run<number>(page, 'return g.info().calls')).toBeGreaterThan(30);
  expect(await run<number>(page, 'return g.info().calls')).toBeLessThan(130);
  expect(errors).toEqual([]);
});

test('a graphics chip that breaks in the middle of a game: the drawn table takes over and the game goes on', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'software 3D is only switched on for Chromium');
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    const p = WebGL2RenderingContext.prototype, draw = p.drawElements, lost = p.isContextLost; let broken = false;
    (window as unknown as { __break: () => void }).__break = () => { broken = true; };
    p.drawElements = function (this: WebGL2RenderingContext, ...a: Parameters<typeof draw>) { if (broken) throw new TypeError('gone'); draw.apply(this, a); } as typeof draw;
    p.isContextLost = function (this: WebGL2RenderingContext) { return broken || lost.call(this); };
  });
  const errors = watchErrors(page);
  await open(page, '&level=3'); await page.getByRole('button', { name: '▶ Start' }).click();
  await expect.poll(() => run(page, 'return g.status + g.ready'), { timeout: 60_000 }).toBe('playingtrue');
  await page.evaluate(() => (window as unknown as { __break: () => void }).__break());
  // The loop is still going: the balls roll by themselves on the drawn table.
  await expect.poll(() => run(page, 'return g.ready'), { timeout: 20_000 }).toBe(true);
  await run(page, 'g.put({ 0: [0, 20], 1: [0, 0], 2: [9, 4], 12: [5, -8], 13: [-4, -14], 8: [0, -22] }); g.aim(-Math.PI / 2); g.hit(0.5)');
  await expect.poll(() => run<number>(page, 'return g.match.balls.find(b => b.n === 0).y'), { timeout: 20_000 }).toBeLessThan(10);
  await expect.poll(() => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('[data-testid="billiards-table"] canvas')!; return !!c.getContext('2d'); })).toBe(true);
  expect(errors).toEqual([]);
});
