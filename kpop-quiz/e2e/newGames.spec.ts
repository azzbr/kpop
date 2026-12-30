import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, enterName, openTile, readSave, watchErrors } from './helpers';

// ⛳ Pocket Golf, 🧋 Cloud Café, 🌱 Word Garden and 🏘️ Tiny Town (new Jan 2027): real taps and drags,
// with the ?debug hooks to get through the long parts quickly.
async function open(page: Page, tile: RegExp, seed: Record<string, string> = {}) {
  await openApp(page, '/?debug&seed=5&nosw', { seed });
  await enterName(page, 'Mia');
  await openTile(page, tile);
}
/** Runs a bit of code with `g` = the game's debug hook. */
const run = <T,>(page: Page, hook: string, body: string) => page.evaluate(`(() => { const g = window.${hook}; ${body} })()`) as Promise<T>;
const content = (page: Page, key: string) => page.evaluate(k => localStorage.getItem(k), key);

test('Pocket Golf: drag back to hit, sink all six holes, stars and score are saved', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, /^Pocket Golf$/);
  await page.getByRole('group', { name: 'Course' }).getByRole('button').first().click();
  await page.getByRole('button', { name: '▶ Play' }).click();
  await expect.poll(() => run(page, '__golf', 'return g.status')).toBe('playing');
  await expect(page.getByTestId('golf-hits')).toContainText('Hits 0');

  // A real drag: away from the way it should roll.
  const ball = await run<[number, number]>(page, '__golf', 'return g.ball()'), box = (await page.locator('canvas').first().boundingBox())!;
  await page.mouse.move(box.x + ball[0], box.y + ball[1]);
  await page.mouse.down();
  await page.mouse.move(box.x + ball[0] + 6, box.y + ball[1] + 90, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId('golf-hits')).toContainText('Hits 1');

  // The rest from just beside the cup.
  await run(page, '__golf', 'g.hold(); for (let i = 0; i < 14 && g.status === "playing"; i++) { g.step(400); g.near(); g.hit(-Math.PI / 2, 0.25); g.step(400); }');
  await expect(page.getByText(/All six holes done!|holes? in one!/)).toBeVisible();
  await expect.poll(async () => (await readSave(page))?.state.highScores.pocket_golf).toBeGreaterThanOrEqual(300);
  expect(errors).toEqual([]);
});

test('Cloud Café: hold a tap to pour, serve a friend, the day ends with a score', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, /^Cloud Café$/);
  await page.getByRole('button', { name: '▶ Play' }).click();
  await expect.poll(() => run(page, '__cafe', 'return g.status')).toBe('playing');
  await expect(page.getByRole('button', { name: '▶ Play' })).toHaveCount(0); // the start card has faded away

  // Holding a tap fills the cup, letting go stops it.
  const tap = page.getByRole('group', { name: 'Taps' }).getByRole('button').first(), box = (await tap.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  // (Letting go at once pours nothing: a slip of the finger is not a layer.)
  await expect.poll(() => run<number>(page, '__cafe', 'return g.cafe.cup.layers[0]?.to ?? 0'), { intervals: [100] }).toBeGreaterThan(0.1);
  await page.mouse.up();
  const level = () => run<number>(page, '__cafe', 'return g.cafe.cup.layers.at(-1).to');
  await run(page, '__cafe', 'g.hold()');
  const before = await level();
  await run(page, '__cafe', 'g.step(30)');
  expect(await level()).toBe(before);

  // The first friend gets just what they asked for.
  const serve = page.getByRole('button', { name: /^Serve / }).first();
  await run(page, '__cafe', 'for (let i = 0; i < 200 && !g.cafe.seats.some(f => f); i++) g.step(10); g.make(g.cafe.seats.findIndex(f => f));');
  await run(page, '__cafe', 'g.hold(false)');
  await serve.click();
  await expect.poll(() => run<number>(page, '__cafe', 'return g.cafe.served')).toBe(1);
  await expect(page.getByTestId('cafe-score')).not.toHaveText('⭐ 0');

  // The rest of the day: enough happy friends open the next one.
  await run(page, '__cafe', 'g.cafe.served = 20; g.cafe.score = 640; g.hold(); g.step(9000);');
  await expect.poll(async () => (await readSave(page))?.state.highScores.cloud_cafe).toBeGreaterThanOrEqual(640);
  await expect.poll(() => content(page, 'cafe_day')).toContain('2');
  expect(errors).toEqual([]);
});

test('Word Garden: swipe letters into words, finish the level, the next one opens', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, /^Word Garden$/);
  await page.getByRole('button', { name: /^▶ Play level/ }).click();
  const found = page.getByTestId('garden-found');
  await expect(found).toHaveAttribute('data-found', '0');
  const words = await run<string[]>(page, '__garden', 'return g.garden().level.words.map(w => w[0])');

  // Swipe the first word on the wheel. A letter can be there twice, so each place is used once.
  const spots: { x: number; y: number }[] = [];
  for (const c of words[0]) {
    const same = page.locator(`[data-letter="${c}"]`);
    for (let i = 0; i < await same.count(); i++) {
      const b = (await same.nth(i).boundingBox())!, at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      if (spots.some(s => Math.hypot(s.x - at.x, s.y - at.y) < 5)) continue;
      spots.push(at);
      break;
    }
  }
  expect(spots).toHaveLength(words[0].length);
  await page.mouse.move(spots[0].x, spots[0].y);
  await page.mouse.down();
  for (const s of spots.slice(1)) await page.mouse.move(s.x, s.y, { steps: 5 });
  await page.mouse.up();
  await expect(found).toHaveAttribute('data-found', '1');

  // A word that isn't in the level costs nothing and is not shown as found.
  await run(page, '__garden', "g.submit('zzz')");
  await expect(found).toHaveAttribute('data-found', '1');
  await run(page, '__garden', 'g.solve()');
  await expect.poll(() => content(page, 'wordgarden_stars'), { timeout: 10_000 }).toContain('"1":3');
  await expect.poll(async () => (await readSave(page))?.state.highScores.word_garden).toBe(300);
  await expect(page.getByRole('button', { name: /level 1-2|Next level/i }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('Tiny Town: build with taps and a drag, a wish comes true, the town is still there next time', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, /^Tiny Town$/);
  await expect(page.getByTestId('wish')).toHaveText(/build a house/);
  const canvas = page.getByTestId('town');
  const spot = async (i: number) => { const s = await run<{ x: number; y: number } | [number, number]>(page, '__town', `return g.spot(${i})`), b = (await canvas.boundingBox())!; return Array.isArray(s) ? { x: b.x + s[0], y: b.y + s[1] } : { x: b.x + s.x, y: b.y + s.y }; };
  const kind = (i: number) => run<string>(page, '__town', `return g.town()[${i}].kind`);
  await expect.poll(async () => Number.isFinite((await spot(40)).x)).toBe(true);

  await page.getByRole('button', { name: 'House', exact: true }).click();
  let at = await spot(40);
  await page.mouse.click(at.x, at.y);
  expect(await kind(40)).toBe('house');
  await expect(page.getByTestId('wish')).toHaveText(/a road, four squares/);

  // Drag a road along four squares.
  await page.getByRole('button', { name: 'Road', exact: true }).click();
  at = await spot(48);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  for (const i of [49, 50, 51]) { at = await spot(i); await page.mouse.move(at.x, at.y, { steps: 6 }); }
  await page.mouse.up();
  for (const i of [48, 49, 50, 51]) expect(await kind(i)).toBe('road');
  await expect(page.getByTestId('wish')).toHaveText(/Three houses along one road/);

  // Undo takes the last stroke back, and the wishes stay granted.
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(await kind(50)).toBe('grass');
  expect(await run<number>(page, '__town', 'return g.granted()')).toBe(2);

  await page.getByRole('button', { name: /Back/ }).first().click();
  await expect(canvas).toHaveCount(0);
  await openTile(page, /^Tiny Town$/);
  await expect(canvas).toBeVisible();
  await expect.poll(() => kind(40)).toBe('house');
  expect(errors).toEqual([]);
});
