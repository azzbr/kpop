import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, readSave, teacherSeed, watchErrors, SAVE_KEY, TEACHER_PIN } from './helpers';
import { SHOWPIECES } from '../src/components/home/homeLogic';
import { TILES } from '../src/components/home/tiles';

// What is special to Paper Town (?look=paper). What every look must do is in looks.spec.ts.

const save = (state: Record<string, unknown> = {}) => JSON.stringify({ version: 7, state: { userName: 'Mia', ...state } });
const PET = { species: 'puppy', name: 'Biscuit', growth: 8, happiness: 80, lastSeen: '2027-02-01', decor: [] };
/** A plain day without a season, and a winter day. Set the clock once per test: the second page load under a fixed clock can stop the screens from changing. */
const FEBRUARY = new Date(2027, 1, 10, 15), DECEMBER = new Date(2026, 11, 29, 15);

async function town(page: Page, state: Record<string, unknown> = {}, when = FEBRUARY, path = '/?nosw&look=paper') {
  await page.clock.setFixedTime(when);
  await openApp(page, path, { seed: { [SAVE_KEY]: save(state) } });
  await page.locator('button[type="submit"]').click();
  await expect(page.getByTestId('home')).toBeVisible();
}
const heading = (page: Page, name: string | RegExp) => page.getByRole('heading', { name });

test('Main Street: through a door, on to the house next door, and back out to the right door', async ({ page }) => {
  const errors = watchErrors(page);
  await town(page);
  const door = (id: string) => page.locator(`[data-room="${id}"]`);
  await expect(door('puzzle')).toContainText(`${TILES.filter(t => t.category === 'puzzle').length} games`);
  await door('arcade').click();
  await expect(heading(page, 'Arcade').first()).toBeVisible();
  await expect(page.locator('[data-game]')).toHaveCount(TILES.filter(t => t.category === 'arcade').length);
  // The other houses stand at the end of the room, this one doesn't.
  await expect(door('arcade')).toHaveCount(0);
  await door('create').click();
  await expect(heading(page, 'Create & Music')).toBeInViewport();
  await page.locator('[data-back]').click();
  await expect(door('create')).toBeInViewport();
  await expect(heading(page, 'Hello, Mia!')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Bop, the cloud cat and her own pet answer a tap', async ({ page }) => {
  await town(page, { pet: PET });
  await page.getByRole('button', { name: 'Bop', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Hi, Mia!' })).toBeVisible();
  await page.getByRole('button', { name: 'The cloud cat' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Meow?' })).toBeVisible();
  await expect(page.getByText('Finish a game to help Biscuit grow')).toBeVisible();
  await page.getByRole('button', { name: 'Biscuit, your pet' }).click();
  await expect(page.getByText('Biscuit loves that!')).toBeVisible();
  await page.getByRole('button', { name: 'Visit Biscuit' }).click();
  await expect(heading(page, /Pet Pal|Biscuit/).first()).toBeVisible();
});

test('a new player finds good first games and three sleeping pets', async ({ page }) => {
  await town(page);
  await expect(heading(page, 'Start here')).toBeVisible();
  await expect(heading(page, 'Carry on')).toHaveCount(0);
  await expect(heading(page, 'My favourites')).toHaveCount(0);
  await expect(page.getByText('Tap the heart on a game to keep it here.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Three sleeping pets' })).toBeVisible();
  await expect(page.getByTestId('event-banner'), 'no season in February').toHaveCount(0);
  await page.getByRole('button', { name: 'Choose your pet' }).click();
  await expect(page.getByTestId('home')).toHaveCount(0);
});

test('the heart on a card fills the favourites shelf; a long shelf opens all the way', async ({ page }) => {
  const all = TILES.filter(t => t.category !== 'me' && t.category !== 'teacher').map(t => t.id);
  await town(page, { favourites: all.slice(0, 19) });
  await expect(heading(page, 'My favourites')).toBeVisible();
  await page.getByRole('button', { name: 'Show all 19' }).click();
  await expect(page.locator('.pt-shelf [data-game]')).toHaveCount(19);
  await page.locator('[data-room="create"]').click();
  await page.getByRole('button', { name: 'Add Beat Maker to favourites' }).click();
  expect((await readSave(page))?.state.favourites).toHaveLength(20);
  await page.locator('[data-back]').click();
  await expect(page.locator('.pt-shelf [data-game="beat_maker"]')).toBeVisible();
});

// Which game it is changes every day; art/scenes.test.ts checks that each of them has a large picture.
test('the big game has its own picture, says its name, and starts with Play', async ({ page }) => {
  await town(page);
  const big = page.getByRole('region', { name: 'Today’s big game' });
  const id = await big.locator('[data-game]').getAttribute('data-game');
  expect(SHOWPIECES).toContain(id);
  await expect(big.locator('.pt-stage svg').first().locator('path').nth(8)).toBeAttached();
  await expect(big.getByRole('heading', { level: 2 })).toHaveText(TILES.find(t => t.id === id)!.title);
  await big.getByRole('button', { name: /^Play/ }).click();
  await expect(page.getByTestId('home')).toHaveCount(0);
});

test('sideways, today’s notes hang next to the big game; upright they come later', async ({ page }) => {
  await town(page, { userName: 'Maximiliana-Alexandra', userCurrency: 128450 });
  // Measured in the page and polled: on a turn the notes move to another part of the page.
  const place = () => page.evaluate(() => {
    const big = document.querySelector('.pt-view')?.getBoundingClientRect(), daily = document.querySelector('[data-testid="home-daily"]')?.getBoundingClientRect();
    return big && daily ? { beside: daily.left > big.right - 2 && daily.top < big.bottom, below: daily.top > big.bottom } : 'turning';
  });
  await page.setViewportSize({ width: 1194, height: 834 });
  await expect.poll(place).toEqual({ beside: true, below: false });
  await page.setViewportSize({ width: 834, height: 1194 });
  await expect.poll(place).toEqual({ beside: false, below: true });
  // The tags with coins, stars and days, and her name, stay on the screen and apart from each other.
  // (Polled: right after a turn there is one frame before the page has its new layout.)
  const faults = () => page.locator('.pt-tag, .pt-hello h1, .pt-logo').evaluateAll(els => {
    const boxes = els.map(e => ({ e: e.className || e.tagName, r: e.getBoundingClientRect() }));
    const off = boxes.filter(({ r }) => r.left < 0 || r.right > innerWidth).map(b => `${b.e} is off the screen`);
    const over = boxes.flatMap(({ e, r }, i) => boxes.slice(i + 1).filter(o => r.left < o.r.right - 6 && o.r.left < r.right - 6 && r.top < o.r.bottom - 6 && o.r.top < r.bottom - 6).map(o => `${e} lies over ${o.e}`));
    return [...off, ...over];
  });
  for (const [width, height] of [[1194, 834], [834, 1194], [360, 740]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(faults, `${width}×${height}`).toEqual([]);
  }
});

test('winter has a layer of its own, with the season’s banner', async ({ page }) => {
  await town(page, {}, DECEMBER);
  await expect(page.getByRole('region', { name: 'Winter Wonderland' }).getByTestId('event-banner')).toBeVisible();
});

test('drawn, not emoji, and big enough to read', async ({ page }) => {
  await town(page, { recent: ['duels', 'online_hub'], favourites: ['kpop_rush'], pet: PET, highScores: { game_2048: 6000 } });
  const check = async (where: string) => {
    const found = await page.getByTestId('home').evaluate(root => {
      const bad: string[] = [];
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const t = walk.currentNode.textContent!.trim(), el = walk.currentNode.parentElement!;
        if (!t || el.closest('.sr-only') || !el.getClientRects().length) continue;
        if (/\p{Extended_Pictographic}/u.test(t)) bad.push(`emoji: ${t}`);
        if (parseFloat(getComputedStyle(el).fontSize) < 16) bad.push(`small: ${t}`);
      }
      return bad;
    });
    expect(found, where).toEqual([]);
  };
  await check('home');
  for (const room of ['arcade', 'puzzle', 'quiz', 'party', 'create']) {
    await page.locator(`[data-room="${room}"]`).click();
    await check(room);
    await page.locator('[data-back]').click();
  }
  await page.setViewportSize({ width: 360, height: 740 });
  await check('phone');
});

test('with less movement asked for, nothing moves and everybody still answers', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await town(page, { pet: PET }, DECEMBER);
  const moving = () => page.evaluate(() => document.getAnimations().filter(a => (a.effect as KeyframeEffect | null)?.target?.closest('.pt')).length);
  await expect.poll(moving).toBe(0);
  await page.getByRole('button', { name: 'Bop', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Hi, Mia!' })).toBeVisible();
  expect(await moving()).toBe(0);
});

test('the teacher finds the classroom tools on the page', async ({ page }) => {
  const seed = await teacherSeed();
  const state = JSON.parse(seed[SAVE_KEY]).state as Record<string, unknown>;
  await town(page, state);
  await page.getByRole('button', { name: 'Teacher', exact: true }).click();
  for (const d of TEACHER_PIN) await page.getByRole('button', { name: `Digit ${d}` }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  const splash = page.getByRole('dialog', { name: 'Teacher mode' });
  await splash.click({ timeout: 5_000 }).catch(() => { /* it closes by itself too */ });
  await expect(splash).toBeHidden();
  await expect(heading(page, 'Classroom')).toBeVisible();
  await expect(page.locator('[data-game="team_maker"]')).toBeVisible();
  await page.getByRole('button', { name: 'End lesson' }).click();
  await expect(heading(page, 'Classroom')).toHaveCount(0);
});

test('the welcome screen: the cat talks, and Bop holds the card for her name', async ({ page }) => {
  const errors = watchErrors(page);
  await page.clock.setFixedTime(FEBRUARY);
  await openApp(page, '/?nosw&look=paper');
  const play = page.getByRole('button', { name: 'Let’s play!' });
  await expect(play).toBeDisabled();
  await page.getByRole('button', { name: 'The cloud cat' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Meow!' })).toBeVisible();
  for (const [width, height] of [[834, 1194], [1194, 834], [1366, 1024], [390, 844], [360, 740]]) {
    await page.setViewportSize({ width, height });
    await expect(play).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    // Nothing lies over the button, the name box or Secret HQ.
    for (const el of ['#player-name', '.pt-namecard .pt-play', '.pt-hatch']) {
      expect(await page.locator(el).evaluate(e => { const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === hit || e.contains(hit); }), `${el} at ${width}×${height}`).toBe(true);
    }
  }
  await page.getByLabel('What’s your player name?').fill('Mia');
  await play.click();
  await expect(heading(page, 'Hello, Mia!')).toBeVisible();
  expect(errors).toEqual([]);
});
