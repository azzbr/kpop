import { test } from '@playwright/test';
import { openApp, enterName, openTile } from './helpers';
interface Hook { open: (id: string) => void; load: (p: unknown[]) => void; levelId: string }
test('shelf', async ({ page }, info) => {
  const seen: string[] = [];
  page.on('pageerror', e => seen.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() !== 'log' && m.type() !== 'debug') seen.push(m.type() + ' ' + m.text().slice(0, 300)); });
  page.on('framenavigated', f => seen.push('NAV ' + f.url()));
  await openApp(page, '/?debug&nosw');
  await enterName(page, 'Mia');
  await openTile(page, /^Robo Quest$/);
  await page.getByRole('button', { name: /^▶ Play:/ }).click();
  const tap = (re: RegExp) => page.locator('.blocklyFlyout .blocklyText').filter({ hasText: re }).first().click({ timeout: 15000 });
  const state = () => page.evaluate(() => ({
    level: (window as unknown as { __robo?: Hook }).__robo?.levelId,
    flyouts: document.querySelectorAll('.blocklyFlyout').length,
    labels: [...document.querySelectorAll('.blocklyFlyout .blocklyText')].map(t => (t.textContent ?? '').replace(/\s/g, ' ')),
    text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300),
  }));
  let where = 'start';
  try {
    where = 'left'; await tap(/turn\sleft/);
    where = 'fwd1'; await tap(/forward/);
    where = 'run'; await page.getByRole('button', { name: '▶ Run' }).click({ timeout: 15000 });
    where = 'bonk'; await page.getByText(/Bonk!/).first().waitFor({ timeout: 15000 });
    where = 'fwd2'; await tap(/forward/);
    where = 'open'; await page.evaluate(() => (window as unknown as { __robo: Hook }).__robo.open('f11'));
    seen.push('after open ' + JSON.stringify(await state()));
    await page.evaluate(() => (window as unknown as { __robo: Hook }).__robo.load([]));
    where = 'repeat'; await tap(/repeat/);
    where = 'fwd3'; await tap(/forward/);
  } catch (e) {
    console.log(`#${info.repeatEachIndex} FAILED at ${where}: ${(e as Error).message.split('\n')[0]}\n   now ${JSON.stringify(await state().catch(x => String(x)))}\n   seen ${seen.join('\n        ')}`);
    throw e;
  }
});
