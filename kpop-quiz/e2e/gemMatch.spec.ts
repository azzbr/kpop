import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, enterName, challengeDay, grid, openTile, readSave, watchErrors } from './helpers';

// 💎 Gem Match through its ?debug hook (window.__gems): levels with goals, and the 60-second game.

type Pos = [number, number];
interface GemHook {
  board: () => { grid: { id: number; gem: string }[][] };
  moves: () => [Pos, Pos][];
  play: (a: Pos, b: Pos) => boolean;
  finish: () => void;
  wait: (n: number) => void;
  cell: (p: Pos) => { x: number; y: number };
}
declare global { interface Window { __gems?: GemHook } }

const moves = (page: Page) => page.evaluate(() => window.__gems!.moves());
const ids = (page: Page) => page.evaluate(() => window.__gems!.board().grid.flat().map(c => c.id).join());
const settle = (page: Page) => page.evaluate(() => window.__gems!.finish());
/** Plays any move until the round is over. */
const playOn = (page: Page, most = 60) => page.evaluate(n => {
  for (let i = 0; i < n; i++) { const m = window.__gems!.moves()[0]; if (!m || !window.__gems!.play(...m)) return; }
}, most);

test('Gem Match levels: swipe, tap, win a level, the next one opens', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await openApp(page, '/?debug&nosw');
  await enterName(page, 'Mia');
  await openTile(page, /^Gem Match$/);
  await expect(page.getByRole('button', { name: 'Level 1-2 (locked)' })).toBeDisabled();
  await page.getByRole('button', { name: '▶ Play level 1-1' }).click();
  await settle(page);
  const goal = page.locator('[data-goal="ruby"]');
  await expect(goal).toContainText('9');
  await expect(page.getByTestId('gem-moves')).toHaveText('10');

  // A real swipe uses a move.
  const [a, b] = (await moves(page))[0];
  const from = await page.evaluate(p => window.__gems!.cell(p), a), to = await page.evaluate(p => window.__gems!.cell(p), b);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
  await settle(page);
  await expect(page.getByTestId('gem-moves')).toHaveText('9');

  // Tapping two neighbours does the same; a swap that matches nothing goes back and is free.
  const [c, d] = (await moves(page))[0];
  for (const p of [c, d]) { const at = await page.evaluate(q => window.__gems!.cell(q), p); await page.mouse.click(at.x, at.y); }
  await settle(page);
  await expect(page.getByTestId('gem-moves')).toHaveText('8');
  const all = new Set((await moves(page)).map(m => JSON.stringify(m)));
  const dud = Array.from({ length: 6 }, (_, i): [Pos, Pos] => [[i, 0], [i, 1]]).find(m => !all.has(JSON.stringify(m)))!;
  const before = await ids(page);
  await page.evaluate(m => window.__gems!.play(...m), dud);
  expect(await ids(page)).toBe(before);
  await expect(page.getByTestId('gem-moves')).toHaveText('8');

  // Play on: won, or out of moves (then the next try has two more).
  for (let attempt = 0; attempt < 12; attempt++) {
    await page.evaluate(() => {
      // Take ruby moves first, like a player would.
      for (let i = 0; i < 40; i++) {
        const g = window.__gems!, all = g.moves();
        if (!all.length) return;
        const ruby = all.find(([p, q]) => [p, q].some(([r, c]) => g.board().grid[r][c].gem === 'ruby')) ?? all[0];
        if (!g.play(...ruby)) return;
      }
    });
    await expect(page.getByText(/New best!|Level 1-1 done!|Out of moves/).first()).toBeVisible();
    if (await page.getByRole('button', { name: /Next level 1-2/ }).isVisible()) break;
    await page.getByRole('button', { name: /Try again with \d more moves/ }).click();
    await settle(page);
  }
  await expect(page.getByText(/\+\d+ XP · \+\d+ 🪙/)).toBeVisible();
  expect((await readSave(page))?.state.highScores?.gem_quest ?? 0).toBeGreaterThanOrEqual(100);
  await page.getByRole('button', { name: /Level map/ }).click();
  await expect(page.getByRole('button', { name: /^Level 1-1, [123] of 3 stars$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Level 1-2, 0 of 3 stars$/ })).toBeEnabled();
  await page.getByRole('button', { name: '← Back' }).click();
  await expect(grid(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test('Gem Match 60 seconds: the choice stays, points count, the clock ends the round', async ({ page }) => {
  await openApp(page, '/?debug&seed=3&nosw');
  await enterName(page, 'Mia');
  await openTile(page, /^Gem Match$/);
  await page.getByRole('button', { name: '⏱️ 60 seconds' }).click();
  await page.getByRole('button', { name: '← Back' }).click();
  await openTile(page, /^Gem Match$/);
  await page.getByRole('button', { name: '▶ Start the clock!' }).click();
  await settle(page);
  await playOn(page, 12);
  // The page redraws the points a moment after the moves.
  const points = async () => Number((await page.getByTestId('gem-score').innerText()).replace(/\D/g, ''));
  await expect.poll(points).toBeGreaterThan(300);
  const score = await points();
  // Now nobody plays: the clock runs out.
  await page.evaluate(() => window.__gems!.wait(60 * 60));
  await expect(page.getByText("Time's up!")).toBeVisible();
  expect((await readSave(page))?.state.highScores?.sparkle_match).toBe(score);
});

test('on a Gem Match challenge day the card opens the 60-second game, and a good score completes it', async ({ page }) => {
  const day = challengeDay('sparkle_match');
  await page.clock.install({ time: day.time });
  await openApp(page, '/?debug&seed=3&nosw', { seed: { gem_mode: 'levels' } });
  await enterName(page, 'Mia');
  await page.getByRole('button', { name: /Score 800 in 60 seconds of Gem Match/ }).click();
  await expect(page.getByRole('button', { name: /60 seconds/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /60 seconds/ })).toContainText('Today');
  await page.getByRole('button', { name: '▶ Start the clock!' }).click();
  await settle(page);
  await playOn(page, 30);
  await page.evaluate(() => window.__gems!.wait(61 * 60));
  await expect(page.getByText("Time's up!")).toBeVisible();
  expect((await readSave(page))?.state.highScores?.sparkle_match ?? 0).toBeGreaterThan(800);
  expect((await readSave(page))?.state.dailyDoneDate).toBe(day.key);
});
