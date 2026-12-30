import { test, expect } from '@playwright/test';
import { openApp, enterName, openTile, watchErrors } from './helpers';

// 🚀 My Future Projects: plan something, draw it, tick the steps, launch it into the sky.
const saved = (page: import('@playwright/test').Page) => page.evaluate(() => JSON.parse(localStorage.getItem('my_plans') ?? '[]') as { title: string; drawn: boolean; finished?: string; steps: { text: string; done: boolean }[] }[]);

test('her own idea: steps, a drawing, the launch, and it is all still there after a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await openApp(page, '/?nosw');
  await enterName(page, 'Mia');
  await openTile(page, /^My Future Projects$/);
  await expect(page.getByText('Every plan you finish becomes a planet up here.')).toBeVisible();
  await page.getByRole('button', { name: '＋ New project' }).click();
  await page.getByRole('button', { name: 'Art', exact: true }).click();
  await page.getByRole('button', { name: /I have my own idea/ }).click();

  await page.getByLabel('My project', { exact: true }).fill('A dragon kite');
  await page.getByLabel('Step 1', { exact: true }).fill('Draw the dragon');
  await page.getByRole('button', { name: '＋ Add a step' }).click();
  await page.getByLabel('Step 2', { exact: true }).fill('Fly it in the park with a grown-up on a windy day');
  await page.getByRole('button', { name: 'In the holidays' }).click();
  const launch = page.getByRole('button', { name: '🚀 Launch it!' });
  await expect(launch).toBeDisabled();

  // Her own picture takes the place of the drawn cover.
  await page.getByRole('button', { name: /Draw it/ }).click();
  const paper = (await page.getByRole('dialog', { name: 'Draw my project' }).locator('canvas').first().boundingBox())!;
  await page.mouse.move(paper.x + paper.width * 0.3, paper.y + paper.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(paper.x + paper.width * 0.7, paper.y + paper.height * 0.45, { steps: 6 });
  await page.mouse.up();
  await page.getByRole('button', { name: '✓ Done' }).click();
  await expect(page.locator('img[src^="blob:"]')).toBeVisible();

  await page.getByRole('checkbox', { name: 'Step 1 done' }).click();
  await expect(page.getByRole('img', { name: '1 of 2 steps done' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Step 2 done' }).click();
  await launch.click();
  await page.getByRole('button', { name: 'See my sky' }).click();
  await expect(page.getByRole('region', { name: 'My sky' }).getByRole('button', { name: 'A dragon kite' })).toBeVisible();

  await page.reload();
  await page.locator('button[type="submit"]').click();
  await openTile(page, /^My Future Projects$/);
  await page.getByRole('region', { name: 'My sky' }).getByRole('button', { name: 'A dragon kite' }).click();
  await expect(page.getByText(/^Finished on /)).toBeVisible();
  await expect(page.locator('img[src^="blob:"]')).toBeVisible();
  const [plan] = await saved(page);
  expect([plan.title, plan.drawn, plan.steps.length, plan.steps.every(s => s.done)]).toEqual(['A dragon kite', true, 2, true]);
  expect(errors).toEqual([]);
});

test('an idea from the list comes with its steps; deleting asks first', async ({ page }) => {
  await openApp(page, '/?nosw');
  await enterName(page, 'Mia');
  await openTile(page, /^My Future Projects$/);
  await page.getByRole('button', { name: '＋ New project' }).click();
  await page.getByRole('button', { name: 'Science', exact: true }).click();
  await page.getByRole('button', { name: /A fizzing volcano/ }).click();
  await expect(page.getByLabel('Step 5', { exact: true })).toHaveValue('Try more vinegar: what changes?');
  // Back goes to the launch pad, where the plan waits with its next step.
  await page.locator('[data-back]').click();
  await expect(page.getByRole('button', { name: /A fizzing volcano/ })).toContainText('Build a mountain around a cup');
  await page.getByRole('button', { name: /A fizzing volcano/ }).click();
  await page.getByRole('button', { name: '🗑️ Delete this project' }).click();
  expect(await saved(page)).toHaveLength(1);
  await page.getByRole('button', { name: 'Tap again to delete it' }).click();
  await expect(page.getByText('What do you want to make one day?')).toBeVisible();
  expect(await saved(page)).toHaveLength(0);
});
