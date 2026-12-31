import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, readSave, watchErrors, SAVE_KEY } from './helpers';
import { LOOK_IDS } from '../src/looks/lookRules';
import { CATEGORIES, TILES } from '../src/components/home/tiles';
import { MASTERY_IDS } from '../src/data/mastery';

// What every look must do, whatever it looks like (design/looks/README.md). The classic page passes the
// same checks. A look's own details go in its own spec: e2e/look-<id>.spec.ts.

const SAVE = JSON.stringify({
  version: 7,
  state: {
    userName: 'Mia', userCurrency: 240, highScores: { game_2048: 6000, paper_clash: 60 }, recent: ['ninja_slice', 'game_2048'],
    pet: { species: 'kitty', name: 'Mochi', growth: 8, happiness: 80, lastSeen: '2026-12-01', decor: [] },
  },
});

async function home(page: Page, look: string) {
  await openApp(page, `/?nosw&look=${look}`, { seed: { [SAVE_KEY]: SAVE } });
  await expect(page.locator('#player-name')).toHaveValue('Mia');
  await page.locator('button[type="submit"]').click();
  await expect(page.getByTestId('home')).toBeVisible();
}

/** Opens the room a section lives in, when this look shows it as a room. */
async function show(page: Page, category: string, game: string) {
  const button = page.locator(`[data-game="${game}"]`).first();
  if (!(await button.count())) {
    // In another room: out of that one first (a look where every section is a room).
    if (!(await page.locator(`[data-room="${category}"]`).count())) await closeRoom(page);
    await page.locator(`[data-room="${category}"]`).first().click();
  }
  await expect(button, `${game} can be reached`).toBeVisible();
  return button;
}
const closeRoom = async (page: Page) => {
  const back = page.getByTestId('home').locator('[data-back]');
  if (await back.count()) { await back.first().click(); await expect(back).toHaveCount(0); }
};

for (const look of ['classic', ...LOOK_IDS]) {
  test.describe(`${look} look`, () => {
    test('shows her things, reaches every game, and Back returns to the same place', async ({ page, baseURL }) => {
      // A long walk: every game, and every room in and out. Safari's engine needed 49 of the usual 60 s for
      // the look with the most rooms, and more on a slow test machine.
      test.setTimeout(120_000);
      const errors = watchErrors(page);
      const away: string[] = [];
      page.on('request', r => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.host !== new URL(baseURL!).host) away.push(u.host); });
      await home(page, look);
      expect(await page.evaluate(() => document.documentElement.dataset.look ?? 'classic')).toBe(look);
      const root = page.getByTestId('home');
      for (const text of [/Mia/, new RegExp(`4 ?(/|of) ?${MASTERY_IDS.length * 3}`), /Mochi/]) await expect(root).toContainText(text);
      for (const id of ['home-daily', 'weekly-card', 'home-surprise']) await expect(root.getByTestId(id)).toBeVisible();

      for (const c of CATEGORIES.filter(x => x.id !== 'teacher')) {
        for (const t of TILES.filter(x => x.category === c.id)) await show(page, c.id, t.id);
        await closeRoom(page);
      }

      // Favourites: the same button puts a game in and takes it out.
      await show(page, 'arcade', 'snake_arena');
      await page.getByRole('button', { name: 'Add Snake Arena to favourites' }).first().click();
      expect((await readSave(page))?.state.favourites).toEqual(['snake_arena']);
      await page.getByRole('button', { name: 'Remove Snake Arena from favourites' }).first().click();
      expect((await readSave(page))?.state.favourites).toEqual([]);

      // Into a game and back: the button she pressed is on the screen again.
      const tile = await show(page, 'puzzle', 'untangle');
      await tile.click();
      await expect(page.getByTestId('game-card')).toBeVisible();
      await page.locator('[data-back]').first().click();
      await expect(page.getByTestId('home')).toBeVisible();
      await expect(page.locator('[data-game="untangle"]').first()).toBeInViewport();
      await closeRoom(page);

      await page.getByRole('button', { name: /Grown-ups/ }).click();
      await expect(page.getByRole('heading', { name: /Parent corner/ })).toBeVisible();
      expect(errors).toEqual([]);
      expect(away.filter(h => !/supabase/.test(h))).toEqual([]);
    });

    test('fits an iPad both ways and a phone, with buttons big enough for a finger', async ({ page }) => {
      await home(page, look);
      for (const [width, height] of [[834, 1194], [1194, 834], [1366, 1024], [390, 844], [360, 740]]) {
        await page.setViewportSize({ width, height });
        // A look may switch to another layout here: that is drawn in the next frame or two.
        await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done())))));
        const at = `${width}×${height}`;
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `sideways scroll at ${at}`).toBeLessThanOrEqual(0);
        const small = await page.getByTestId('home').locator('button:visible').evaluateAll(list => list.map(b => ({ name: b.getAttribute('aria-label') ?? b.textContent ?? '', r: b.getBoundingClientRect() })).filter(b => b.r.width < 43.5 || b.r.height < 43.5).map(b => `${b.name.slice(0, 40)} ${Math.round(b.r.width)}×${Math.round(b.r.height)}`));
        expect(small, `small buttons at ${at}`).toEqual([]);
      }
    });

    test('nothing sticks out sideways while one screen turns into the next', async ({ page }) => {
      await openApp(page, `/?nosw&look=${look}`, { seed: { [SAVE_KEY]: SAVE } });
      await expect(page.locator('#player-name')).toHaveValue('Mia');
      // Every frame from here on: how far is anything past the right edge?
      await page.evaluate(() => {
        const w = window as unknown as { __out: number };
        w.__out = 0;
        const look = () => { const d = document.documentElement; w.__out = Math.max(w.__out, d.scrollWidth - d.clientWidth); requestAnimationFrame(look); };
        look();
      });
      await page.locator('button[type="submit"]').click();
      await expect(page.getByTestId('home')).toBeVisible();
      await (await show(page, 'puzzle', 'untangle')).click();
      await expect(page.getByTestId('game-card')).toBeVisible();
      await page.locator('[data-back]').first().click();
      await expect(page.getByTestId('home')).toBeVisible();
      await page.getByRole('button', { name: /Back to Welcome/ }).or(page.getByTestId('home').locator('[data-back]')).first().click();
      expect(await page.evaluate(() => (window as unknown as { __out: number }).__out)).toBe(0);
      // Between two screens the page itself shows: it has the look's own colour, so nothing flashes.
      const between = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(between).toBe({ classic: 'rgb(30, 27, 75)', paper: 'rgb(191, 230, 236)', market: 'rgb(13, 15, 48)', shapes: 'rgb(255, 255, 255)', islands: 'rgb(19, 13, 58)' }[look]);
    });

    test('keeps the secrets on the welcome screen', async ({ page }) => {
      await openApp(page, `/?nosw&look=${look}`);
      await page.getByRole('button', { name: 'Q', exact: true }).click();
      await expect(page.getByText(/Secret found! \(1\/7\)/)).toBeVisible();
      for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Joystick' }).click();
      await expect(page.getByText(/DJ mode/i).first()).toBeVisible();
      await page.getByRole('button', { name: 'A', exact: true }).click();
      await expect(page.getByRole('heading', { name: /Secret Club/ })).toBeVisible();
      expect((await readSave(page))?.state.secretsFound).toEqual(['q_fact', 'dj_mode', 'a_club']);
      // Superstar mode still answers to the band's name.
      await page.goto(`/?nosw&look=${look}`);
      await page.locator('#player-name').fill('HUNTR/X');
      await page.locator('button[type="submit"]').click();
      await expect.poll(async () => (await readSave(page))?.state.secretsFound).toContain('huntrx');
    });
  });
}

test('a look stays on after a restart, and classic comes back', async ({ page }) => {
  await openApp(page, '/?nosw&look=market');
  await page.goto('/?nosw');
  await expect(page.locator('html[data-look="market"]')).toHaveCount(1);
  await page.goto('/?nosw&look=classic');
  await expect(page.locator('#player-name')).toBeVisible();
  await expect(page.locator('html[data-look]')).toHaveCount(0);
  await page.goto('/?nosw');
  await expect(page.locator('#player-name')).toBeVisible();
  await expect(page.locator('html[data-look]')).toHaveCount(0);
});

test('a grown-up picks a look in the Grown-ups corner, and picks classic again', async ({ page }) => {
  await home(page, 'classic');
  const pick = async (name: RegExp) => {
    await page.getByRole('button', { name: /Grown-ups/ }).click();
    const [, a, b] = /(\d+) × (\d+)/.exec((await page.getByText(/^\d+ × \d+ = \?$/).textContent())!)!;
    for (const d of String(Number(a) * Number(b))) await page.getByRole('button', { name: d, exact: true }).click();
    await page.getByRole('button', { name: 'OK', exact: true }).click();
    const choice = page.getByRole('group', { name: 'Look' }).getByRole('button', { name });
    await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-back]').first().click();
    await expect(page.getByTestId('home')).toBeVisible();
  };
  for (const [name, id] of [[/Paper Town/, 'paper'], [/Night Market/, 'market'], [/Big Shapes/, 'shapes'], [/Two Worlds/, 'islands']] as const) {
    await pick(name);
    await expect(page.locator(`html[data-look="${id}"]`)).toHaveCount(1);
  }
  await pick(/Classic/);
  await expect(page.locator('html[data-look]')).toHaveCount(0);
  await expect(page.getByText('Pick a game.')).toBeVisible();
});
