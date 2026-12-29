import { test, expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { openApp, readSave, teacherSeed, watchErrors, SAVE_KEY, TEACHER_PIN } from './helpers';
import { TILES } from '../src/components/home/tiles';
import { MASTERY } from '../src/data/mastery';

// What is special to the Night Market (src/looks/market). What every look must do is in looks.spec.ts.

const save = (state: object) => ({ [SAVE_KEY]: JSON.stringify({ version: 7, state }) });
const MIA = {
  userName: 'Mia', userCurrency: 240, highScores: { game_2048: 6000 }, recent: ['bridges'],
  pet: { species: 'kitty', name: 'Mochi', growth: 8, happiness: 80, lastVisitDate: '2026-12-01', lastFedDate: '', decor: [] },
};
/** Everything at its longest and fullest. */
const FULL = {
  ...MIA, userName: 'Maximiliana-Alexandra', userCurrency: 128450, highScores: Object.fromEntries(Object.keys(MASTERY).map(k => [k, 128450])),
  recent: ['kpop_rush', 'crossword_mini', 'chess_academy', 'heads_up'], favourites: TILES.filter(t => t.category !== 'me' && t.category !== 'teacher').slice(0, 20).map(t => t.id),
  equipped: { avatar: '🦊', color: '#f97316', trail: '', title: 'Snowflake Catcher', theme: 'default' },
};

async function market(page: Page, state: object) {
  await openApp(page, '/?nosw&look=market', { seed: save(state) });
  await expect(page.locator('#player-name')).not.toHaveValue('');
  await page.locator('button[type="submit"]').click();
  const home = page.getByTestId('home');
  await expect(home).toBeVisible();
  // The welcome screen has left: only then is the page the only one.
  await expect(page.locator('#player-name')).toHaveCount(0);
  return home;
}
const boxOf = async (l: Locator) => (await l.boundingBox())!;

test('the gate is shut until there is a name, then its doors swing open', async ({ page }) => {
  const errors = watchErrors(page);
  await openApp(page, '/?nosw&look=market');
  const doors = page.locator('.nm-doors'), go = page.locator('button[type="submit"]');
  await expect(go).toBeDisabled();
  await expect(doors).not.toHaveClass(/nm-doors-open/);
  await page.locator('#player-name').fill('Zed');
  await expect(doors).toHaveClass(/nm-doors-open/);
  await expect(go).toBeEnabled();
  await expect(page.getByRole('heading', { name: 'Fun Quest Arcade' })).toBeVisible();
  await page.getByRole('button', { name: 'Wake the cloud cat up' }).click();
  await expect(page.getByRole('button', { name: 'Pat the cloud cat' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a new player finds places to begin, and the cloud cat on the crate', async ({ page }) => {
  await openApp(page, '/?nosw&look=market');
  await page.locator('#player-name').fill('Zed');
  await page.locator('button[type="submit"]').click();
  const home = page.getByTestId('home');
  await expect(home.getByRole('heading', { name: 'New here? Try these first' })).toBeVisible();
  await expect(home.getByText('Tap the heart on a stall')).toBeVisible();
  await expect(home.getByRole('button', { name: 'Wake The cloud cat up' })).toBeVisible();
  await home.getByRole('button', { name: 'Adopt a pet of your own' }).click();
  await expect(home).toHaveCount(0);
  await expect(page.locator('[data-back]').first()).toBeVisible();
});

test('Bop answers, the pet wakes up, and the signpost walks to a block of the street', async ({ page }) => {
  const home = await market(page, MIA);
  await expect(home.getByRole('heading', { name: 'Hi, Mia!' })).toBeVisible();
  await expect(home.getByRole('heading', { name: 'Carry on' })).toBeVisible();
  await home.getByRole('button', { name: 'Bop, the shopkeeper' }).click();
  await expect(home.locator('.nm-say')).toBeVisible();

  await home.getByRole('button', { name: 'Wake Mochi up' }).click();
  await expect(home.getByRole('button', { name: 'Pat Mochi' })).toBeVisible();

  // The lights of a stall come on when she walks up to it, and stay on.
  const chess = home.locator('.nm-row .nm-stall').filter({ has: page.locator('[data-game="chess_academy"]') });
  await expect(chess).toHaveAttribute('data-dark', '');
  await chess.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  await expect(chess).not.toHaveAttribute('data-dark');

  for (const [sign, block] of [['My stuff', 'My Stuff'], ['Puzzles', 'Puzzle Lane'], ['Party', 'Party Square']]) {
    await home.getByRole('navigation', { name: 'Walk to' }).getByRole('button', { name: sign, exact: true }).click();
    await expect(home.getByRole('heading', { name: block })).toBeInViewport();
    // The walk may still be going on: ask again until it stands still at the top.
    await expect.poll(() => page.evaluate(() => { window.scrollTo(0, 0); return window.scrollY; })).toBe(0);
  }
});

test('every stall has a drawing of its own, and nothing on it is an emoji', async ({ page }) => {
  const home = await market(page, MIA);
  const pictures = await home.locator('.nm-row [data-game]').evaluateAll(list => list.map(b => ({ id: b.getAttribute('data-game'), svg: b.querySelector('svg')?.innerHTML ?? '', text: b.textContent ?? '' })));
  expect(pictures).toHaveLength(TILES.filter(t => t.category !== 'teacher').length);
  expect(new Set(pictures.map(p => p.svg)).size).toBe(pictures.length);
  for (const p of pictures) {
    expect(p.svg.length, p.id!).toBeGreaterThan(300);
    expect(p.text, p.id!).not.toMatch(/\p{Extended_Pictographic}/u);
  }
});

test('a mastered game stands in gold, and the longest names and numbers fit', async ({ page }) => {
  const home = await market(page, FULL);
  const gold = home.locator('.nm-row .nm-gold').first();
  await expect(gold).toContainText('Mastered');
  await expect(gold).toContainText('128,450');
  await expect(home).toContainText('78 / 78');
  await expect(home.locator('.nm-mini')).toHaveCount(20);
  for (const [width, height] of [[834, 1194], [1194, 834], [1024, 1366], [1366, 1024], [390, 844], [360, 740]]) {
    await page.setViewportSize({ width, height });
    const out = await home.locator('h1, h2, .nm-name, .nm-mini-name, .nm-best, .nm-pill, .nm-chalk > span, .nm-week-text, .nm-pet-sign, .nm-play, .nm-surprise, .nm-together, .nm-signpost button, .nm-about').evaluateAll(list => list
      .filter(e => e.getClientRects().length && getComputedStyle(e).clipPath !== 'inset(50%)')
      .filter(e => { const r = e.getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || r.left < -1 || r.right > innerWidth + 1; })
      .map(e => (e.textContent ?? '').slice(0, 40)));
    expect(out, `cut off at ${width}×${height}`).toEqual([]);
  }
});

test('sideways, today stands beside the featured stall; upright, below it', async ({ page }) => {
  await page.setViewportSize({ width: 1194, height: 834 });
  const home = await market(page, MIA);
  const stall = home.getByRole('region', { name: 'Featured game' }), board = home.getByTestId('home-daily');
  let [a, b] = [await boxOf(stall), await boxOf(board)];
  expect(b.x).toBeGreaterThan(a.x + a.width - 1);
  // The whole stall and today's board are on the first screen.
  expect(a.y + a.height).toBeLessThan(834);
  expect(b.y + b.height).toBeLessThan(834);
  await page.setViewportSize({ width: 834, height: 1194 });
  [a, b] = [await boxOf(stall), await boxOf(board)];
  expect(b.y).toBeGreaterThan(a.y + a.height);
});

test('with less motion nothing moves and everything is lit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const home = await market(page, MIA);
  await expect(home.locator('[data-dark]')).toHaveCount(0);
  await home.getByRole('button', { name: 'Bop, the shopkeeper' }).click();
  const moving = await home.evaluate(el => el.getAnimations({ subtree: true }).filter(a => a instanceof CSSAnimation).length);
  expect(moving).toBe(0);
});

test('the frame: a wooden card with dark ground, and the letters of the market', async ({ page }) => {
  const home = await market(page, MIA);
  await home.locator('.nm-row [data-game="untangle"]').click();
  const card = page.locator('.fq-card');
  await expect(card).toBeVisible();
  await expect(card).toHaveCSS('background-color', 'rgb(23, 25, 63)');
  await expect(page.locator('.fq-title')).toHaveCSS('font-family', /Bungee/);
  await page.locator('.fq-play').click();
  await expect(page.locator('[data-testid="game-card"]')).toHaveCount(0);
});

test('the classroom opens at the end of the street with the teacher’s PIN', async ({ page }) => {
  await openApp(page, '/?nosw&look=market', { seed: await teacherSeed() });
  await page.locator('#player-name').fill('Mia');
  await page.locator('button[type="submit"]').click();
  const home = page.getByTestId('home');
  await home.getByRole('button', { name: 'Teacher', exact: true }).click();
  for (const d of TEACHER_PIN) await page.getByRole('button', { name: `Digit ${d}` }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  const splash = page.getByRole('dialog', { name: 'Teacher mode' });
  await splash.click({ timeout: 5_000 }).catch(() => { /* already gone */ });
  await expect(splash).toBeHidden();
  await expect(home.getByRole('heading', { name: 'Classroom' })).toBeAttached();
  await expect(home.locator('[data-game="freeze_dance"]')).toBeAttached();
  await home.getByRole('button', { name: 'End lesson' }).click();
  await expect(home.locator('[data-game="freeze_dance"]')).toHaveCount(0);
  expect((await readSave(page))?.state.userName).toBe('Mia');
});

test('in winter there is snow on the awnings; in February there is none', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T12:00:00'));
  await market(page, MIA);
  await expect(page.locator('html[data-event="winter"]')).toHaveCount(1);
  const snow = () => page.locator('.nm-row .nm-awning').first().evaluate(e => getComputedStyle(e, '::after').content);
  expect(await snow()).toBe('""');
  await expect(page.getByTestId('event-banner')).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-02-08T12:00:00'));
  await page.goto('/?nosw&look=market');
  await page.locator('button[type="submit"]').click();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('html[data-event]')).toHaveCount(0);
  await expect(page.getByTestId('event-banner')).toHaveCount(0);
  expect(await snow()).toBe('none');
});
