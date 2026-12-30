import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, enterName, openTile, readSave, watchErrors } from './helpers';

// 🐍 Snake Arena, 🏰 Quiz Tower Defense and 🧱 Cube Crunch (rebuilt Dec 2026) through their ?debug hook, with real taps and drags.
interface P { x: number; y: number }
interface Box extends P { w: number; h: number }
interface AnyHook {
  status: string; start: () => void; hold: (on?: boolean) => void; step: (n?: number) => void;
  // snake
  give: (k: string) => void; steer: (a: number) => void; length: () => number;
  world: { tick: number; phase: string; coins: number; towers: { kind: string }[]; rainbows: number; enemies: unknown[]; snakes: { alive: boolean; len: number; segs: P[]; ghostUntil: number; until: Record<string, number> }[] };
  // tower defense
  closeQuiz: () => void; giveCoins: (n: number) => void; spot: (x: number, y: number) => [number, number]; rainbows: (n: number) => void; startWave: () => boolean;
  // cube crunch
  state: { score: number; crunches: number; board: number[]; tray: (unknown | null)[] }; plan: { cell: number; board: Box; slots: Box[]; crunch: Box }; set: (p: object) => void;
}

async function open(page: Page, tile: RegExp) {
  await openApp(page, '/?debug&seed=5&nosw');
  await enterName(page, 'Mia');
  await openTile(page, tile);
  await page.getByRole('button', { name: '▶ Play' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __game?: AnyHook }).__game?.status)).toBe('playing');
}
const run = <T,>(page: Page, body: string) => page.evaluate(`(() => { const g = window.__game; ${body} })()`) as Promise<T>;

test('Snake Arena: drag to steer, goodies work, a bump ends the round and saves the length', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, /^Snake Arena$/);
  // Steering with a real finger: the snake turns to where the finger is.
  const box = (await page.locator('canvas').first().boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.85);
  await page.mouse.down();
  await expect.poll(() => run<number>(page, 'return Math.abs(g.world.snakes[0].angle - Math.PI / 2)')).toBeLessThan(0.2);
  await page.mouse.up();
  await run(page, "g.hold(true); g.give('magnet'); g.step(6);");
  await expect(page.getByAltText('Magnet')).toBeVisible();

  // Lay another snake across the way, without goodies: out, a dizzy moment, then the card.
  await run(page, `const w = g.world, me = w.snakes[0], o = w.snakes[1]; me.len = me.maxLen = 44; g.step(1); w.powers.length = 0; w.tick = 400; for (const k in me.until) me.until[k] = 0;
    const h = me.segs[0], dx = Math.cos(me.angle), dy = Math.sin(me.angle); o.len = 120; o.boosting = false; g.step(1);
    o.segs.forEach((s, i) => { s.x = s.px = h.x + dx * 60 + (i - 60) * 5 * -dy; s.y = s.py = h.y + dy * 60 + (i - 60) * 5 * dx; }); g.steer(me.angle);`);
  await run(page, 'for (let i = 0; i < 60; i++) g.step(1);');
  await expect(page.getByText(/You bumped into .* Whiskers!/)).toBeVisible();
  await expect.poll(async () => (await readSave(page))?.state.highScores.snake_arena).toBeGreaterThanOrEqual(44);
  expect(errors).toEqual([]);
});

test('Quiz Tower Defense: answer, build with two taps, start a wave, use the rainbow', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, /^Tower Defense$/);
  await page.getByRole('button', { name: 'Skip and build' }).click();
  await expect(page.getByRole('button', { name: 'Skip and build' })).toHaveCount(0); // the question has faded away
  await run(page, 'g.giveCoins(200); g.hold(true);');
  // Tap a square of the lawn, choose a tower, tap again to build.
  const [x, y] = await run<[number, number]>(page, 'return g.spot(5, 2)'), box = (await page.locator('canvas').first().boundingBox())!;
  await page.mouse.click(box.x + x, box.y + y);
  const archer = page.getByRole('button', { name: /^Archer, 50 coins$/ });
  await archer.click();
  await expect(archer).toContainText('Tap to build');
  await archer.click();
  expect(await run<string[]>(page, 'return g.world.towers.map(t => t.kind + t.x + t.y)')).toEqual(['archer52']);
  // Tapping the tower offers an upgrade.
  await page.mouse.click(box.x + x, box.y + y);
  await page.getByRole('button', { name: /^Upgrade/ }).click();
  expect(await run<number>(page, 'return g.world.towers[0].level')).toBe(2);
  await page.mouse.click(box.x + x, box.y + y);
  await expect(page.getByTestId('next-wave')).toContainText('×7');
  await page.getByRole('button', { name: '▶ Start wave 1' }).click();
  await run(page, 'g.step(120);');
  const rainbow = page.getByRole('button', { name: /^Rainbow/ });
  await expect(rainbow).toBeDisabled();
  await run(page, 'g.rainbows(1);');
  await rainbow.click();
  await run(page, 'g.step(1);');
  expect(await run<number>(page, 'return g.world.enemies.length')).toBe(0);
  expect(errors).toEqual([]);
});

test('Cube Crunch: drag a block home, clear a row, let Crunch eat, and the round ends when nothing fits', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, /^Cube Crunch$/);
  await run(page, `const b = Array(64).fill(0); for (let c = 0; c < 7; c++) b[56 + c] = 1 + c; b[0] = 3; b[1] = 4;
    g.set({ board: b, tray: [{ id: 90, color: 3, shape: [[0, 0]] }, { id: 91, color: 6, shape: [[0, 0], [0, 1]] }, null], hunger: 5 });`);
  await page.waitForTimeout(150);
  const area = (await page.locator('canvas').first().boundingBox())!, plan = await run<AnyHook['plan']>(page, 'return g.plan');
  const at = (r: number, c: number) => [area.x + plan.board.x + 8 + (c + 0.5) * plan.cell, area.y + plan.board.y + 8 + (r + 0.5) * plan.cell + 84] as const;
  const drag = async (from: Box, to: readonly [number, number]) => {
    await page.mouse.move(area.x + from.x + from.w / 2, area.y + from.y + from.h / 2);
    await page.mouse.down();
    await page.mouse.move(to[0], to[1], { steps: 5 });
    await page.mouse.up();
  };
  // A drop outside the board changes nothing.
  await drag(plan.slots[0], [area.x + 4, area.y + 4]);
  expect(await run<number>(page, 'return g.state.score')).toBe(0);
  // The last square of the bottom row: it pops, and Crunch is hungry.
  await drag(plan.slots[0], at(7, 7));
  expect(await run<object>(page, 'return { score: g.state.score, crunches: g.state.crunches, left: g.state.board.filter(Boolean).length }')).toEqual({ score: 11, crunches: 1, left: 2 });
  await expect(page.getByTestId('cube-score')).toHaveText('11');
  await drag(plan.crunch, at(1, 1));
  expect(await run<object>(page, 'return { score: g.state.score, crunches: g.state.crunches, left: g.state.board.filter(Boolean).length }')).toEqual({ score: 13, crunches: 0, left: 0 });
  // A full board: no more room.
  await run(page, 'g.set({ board: Array(64).fill(2), score: 640 });');
  await expect(page.getByText('No more room!')).toBeVisible();
  await expect.poll(async () => (await readSave(page))?.state.highScores.block_blast).toBe(640);
  expect(errors).toEqual([]);
});
