import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, enterName, openTile, arenaCreate, arenaJoin, typeOnScreen, watchErrors } from './helpers';

// ⚡ Brain Blitz end to end over ?localroom: the host plays too, and one friend joins.
// The host's ?debug hook (window.__blitz) gives the test the answer.

interface Round { n: number; phase: string; options?: { label: string }[]; correctIndex?: number; type?: 'words' | 'digits'; answer?: string }
const round = (host: Page) => host.evaluate(() => (window as unknown as { __blitz?: { round: () => Round | null } }).__blitz?.round() ?? null);

async function arena(page: Page, name: string, clear: boolean) {
  await openApp(page, '/?localroom&debug', { clear });
  await enterName(page, name);
  await openTile(page, 'Friends Arena');
}

test('Brain Blitz: five mixed rounds, right answers win, and the bar never covers the round counter', async ({ context, page: host }) => {
  test.setTimeout(180_000);
  const errors = watchErrors(host);
  await arena(host, 'Host', true);
  const code = await arenaCreate(host);
  const mia = await context.newPage();
  watchErrors(mia);
  await arena(mia, 'Mia', false);
  await arenaJoin(mia, code);
  await expect(host.getByText('Players in the room (2)')).toBeVisible();

  await host.getByRole('button', { name: /^⚡ ?Brain Blitz/ }).first().click();
  await host.getByRole('button', { name: '⚡ 5 rounds' }).click();
  await host.getByRole('button', { name: /START BRAIN BLITZ/ }).click();

  for (let n = 0; n < 5; n++) {
    await expect.poll(async () => { const r = await round(host); return r ? `${r.n} ${r.phase}` : ''; }, { timeout: 45_000 }).toBe(`${n} play`);
    const r = (await round(host))!;
    if (n === 0) {
      const bar = (await host.getByTestId('arena-bar').boundingBox())!;
      const counter = (await host.getByText('Round 1/5').boundingBox())!;
      expect(counter.y).toBeGreaterThanOrEqual(bar.y + bar.height);
      expect(await host.evaluate(() => window.scrollY)).toBe(0);
    }
    // The host answers right; Mia gets the tap rounds wrong.
    if (r.options) {
      const answers = (p: Page) => p.locator('.game-surface button');
      await answers(host).nth(r.correctIndex!).dispatchEvent('pointerdown');
      await answers(mia).nth((r.correctIndex! + 1) % r.options.length).dispatchEvent('pointerdown');
    } else {
      // The host is quicker than Mia, so gets more points.
      for (const p of [host, mia]) {
        for (const ch of r.answer!) {
          if (r.type === 'digits') await p.getByRole('group', { name: 'Number pad' }).getByRole('button', { name: ch, exact: true }).dispatchEvent('pointerdown');
          else await typeOnScreen(p, ch);
        }
        if (p === mia) await mia.waitForTimeout(700);
        await p.getByRole('group', { name: r.type === 'digits' ? 'Number pad' : 'Keyboard' }).getByRole('button', { name: 'Enter' }).dispatchEvent('pointerdown');
        if (p === host) await expect(host.getByTestId('blitz-answer')).toContainText(/You got it|Locked in/);
      }
    }
  }
  for (const p of [host, mia]) await expect(p.getByTestId('race-final')).toBeVisible({ timeout: 60_000 });
  await expect(host.getByTestId('race-final')).toContainText('Host wins!');
  await host.getByRole('button', { name: /Back to Lobby/ }).click();
  await expect(mia.getByText('Players in the room (2)')).toBeVisible();
  expect(errors).toEqual([]);
});
