import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, readSave, watchErrors, SAVE_KEY } from './helpers';
import { TILES } from '../src/components/home/tiles';
import { MASTERY_IDS } from '../src/data/mastery';

// 🟦 Big Shapes (?look=shapes): what is special to this look. What every look must do is in looks.spec.ts.

const save = (state: Record<string, unknown>) => ({ [SAVE_KEY]: JSON.stringify({ version: 7, state: { userName: 'Mia', ...state } }) });
/** The longest name, every star, and as many favourites as fit. */
const FULL = {
  userName: 'Maximiliana-Alexandra', userCurrency: 128450, equipped: { avatar: '🦊', color: '#22d3ee', trail: 'none', title: 'Snowflake Catcher', skin: 'none' },
  highScores: Object.fromEntries(MASTERY_IDS.map(id => [id, 16500])),
  favourites: TILES.slice(0, 20).map(t => t.id), recent: ['zip_game', 'online_hub', 'would_you_rather', 'chess_academy'],
  pet: { species: 'dragon', name: 'Bubbles-the-Great', growth: 40, happiness: 80, lastVisitDate: '2026-12-01', lastFedDate: '', decor: [], born: '2026-10-01' },
};
const SIZES = [[834, 1194], [1194, 834], [1024, 1366], [390, 844], [360, 740], [844, 390]] as const;

async function home(page: Page, state: Record<string, unknown> = {}, path = '/?nosw&look=shapes') {
  await openApp(page, path, { seed: save(state) });
  await page.locator('button[type="submit"]').click();
  await expect(page.getByTestId('home')).toBeVisible();
}

/** Text that is cut off, and blocks that lie on top of each other. */
const trouble = (page: Page) => page.getByTestId('home').evaluate(root => {
  const out: string[] = [];
  const name = (el: Element) => (el.textContent ?? '').trim().slice(0, 30);
  for (const block of root.querySelectorAll('.shp-block')) {
    const b = block.getBoundingClientRect();
    for (const t of block.querySelectorAll('.shp-name, .shp-text, .shp-marks, strong')) {
      const r = t.getBoundingClientRect();
      if (r.width && (r.bottom > b.bottom + 1 || r.right > b.right + 1 || t.scrollWidth > t.clientWidth + 1 && getComputedStyle(t).display !== 'inline')) out.push(`cut off: ${name(t)}`);
    }
    const heart = block.parentElement?.querySelector('.shp-heart')?.getBoundingClientRect();
    const last = [...block.querySelectorAll('.shp-name, .shp-text, .shp-marks')].filter(e => e.getBoundingClientRect().height).pop()?.getBoundingClientRect();
    if (heart && last && last.bottom > heart.top + 1) out.push(`under the heart: ${name(block)}`);
  }
  const games = [...root.querySelectorAll('.shp-mosaic .shp-game')].map(el => ({ el, r: el.getBoundingClientRect() }));
  games.forEach((a, i) => games.slice(i + 1).forEach(b => {
    if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) out.push(`overlap: ${name(a.el)} and ${name(b.el)}`);
  }));
  return out;
});

/** Texts with less contrast to their own block than they need (WCAG: 4.5 : 1, large letters 3 : 1). */
const pale = (page: Page, root: string) => page.locator(root).evaluate(el => {
  const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
  const light = (c: number[]) => { const [r, g, b] = c.map(v => { const x = v / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const behind = (e: Element | null): number[] => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length && (c[3] ?? 1) > .9) return c.slice(0, 3); } return [255, 255, 255]; };
  const out: string[] = [];
  for (const e of [el, ...el.querySelectorAll('*')]) {
    const own = [...e.childNodes].filter(n => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent ?? '')).map(n => n.textContent).join('');
    if (!own || !(e as HTMLElement).offsetParent) continue;
    const st = getComputedStyle(e), px = parseFloat(st.fontSize);
    const a = light(rgb(st.color).slice(0, 3)), b = light(behind(e)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (ratio < (px >= 24 ? 3 : 4.5)) out.push(`${own.trim().slice(0, 30)} ${ratio.toFixed(1)}`);
    if (px < 15.9) out.push(`${own.trim().slice(0, 30)} is only ${px}px`);
  }
  return out;
});

for (const [width, height] of SIZES) {
  test(`everything fits at ${width}×${height}, with a long name, every star and 20 favourites`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width, height });
    await home(page, FULL);
    const root = page.getByTestId('home');
    await expect(root).toHaveClass(new RegExp(width < 700 ? 'is-phone' : height < 500 ? 'is-flat' : width > height ? 'is-sideways' : 'is-upright'));
    for (const text of ['Hey, Maximiliana-Alexandra!', '128,450', `${MASTERY_IDS.length * 3} / ${MASTERY_IDS.length * 3}`]) await expect(root).toContainText(text);
    await expect(page.getByRole('region', { name: 'My favourites' }).locator('.shp-game')).toHaveCount(20);
    expect(await trouble(page), 'the page').toEqual([]);
    for (const room of ['puzzle', 'party', 'quiz', 'create', 'me']) {
      await page.locator(`[data-room="${room}"]`).click();
      expect(await trouble(page), room).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${room}: sideways scroll`).toBeLessThanOrEqual(0);
      await page.locator('[data-back]').click();
    }
    expect(errors).toEqual([]);
  });
}

test('the letters can be read on every colour, and are never small', async ({ page }) => {
  await home(page, FULL);
  expect(await pale(page, '[data-testid="home"]')).toEqual([]);
  for (const room of ['puzzle', 'party', 'quiz', 'create', 'me']) {
    await page.locator(`[data-room="${room}"]`).click();
    expect(await pale(page, '[data-testid="home"]'), room).toEqual([]);
    await page.locator('[data-back]').click();
  }
  // The frame round a game: its card, its button and its bar.
  await page.locator('[data-game="stack_lab"]').first().click();
  await expect(page.getByTestId('game-card')).toBeVisible();
  for (const part of ['.fq-card h2', '.fq-play', '.fq-back', '.fq-title']) expect(await pale(page, part), part).toEqual([]);
});

test('every game has its own drawing, and no emoji stands in for a picture', async ({ page }) => {
  await home(page);
  const drawings = new Map<string, string>();
  const read = async () => {
    for (const { id, art } of await page.locator('.shp-mosaic [data-game]').evaluateAll(list => list.map(b => ({ id: (b as HTMLElement).dataset.game!, art: b.querySelector('.shp-stage svg')?.innerHTML ?? '' })))) drawings.set(id, art);
  };
  await read();
  for (const room of ['puzzle', 'party', 'quiz', 'create', 'me']) {
    await page.locator(`[data-room="${room}"]`).click();
    await read();
    await page.locator('[data-back]').click();
  }
  const ids = TILES.filter(t => t.category !== 'teacher').map(t => t.id);
  expect([...drawings.keys()].sort()).toEqual([...ids].sort());
  expect(ids.filter(id => (drawings.get(id) ?? '').length < 200)).toEqual([]);
  expect(new Set(drawings.values()).size).toBe(ids.length);
  const names = await page.locator('.shp-name, .shp-block strong, .shp-pill, h1, h2').allTextContents();
  expect(names.filter(n => /\p{Extended_Pictographic}/u.test(n))).toEqual([]);
});

test('a new player gets good games to start with, and a pet to choose', async ({ page }) => {
  await home(page, { userName: 'Leo' });
  const start = page.getByRole('region', { name: 'Good ones to start with' });
  await expect(start.locator('[data-game]')).toHaveCount(4);
  await expect(page.getByRole('region', { name: 'My favourites' })).toContainText('Tap a heart on any game');
  await expect(page.getByText('Start a streak')).toBeVisible();
  await expect(page.locator('.shp-pet')).toContainText('Who will be your pet?');
  // One game later, "Carry on" stands in the same place.
  await start.locator('[data-game]').first().click();
  await expect(page.getByTestId('game-card')).toBeVisible();
  await page.locator('[data-back]').first().click();
  await expect(page.getByRole('region', { name: 'Carry on' }).locator('[data-game]')).toHaveCount(1);
  await page.locator('.shp-pet').click();
  await expect(page.getByRole('heading', { level: 1, name: /Pet Pal/ })).toBeVisible();
});

test('stars she has just earned pop in when she comes back', async ({ page }) => {
  await home(page, {}, '/?nosw&debug&look=shapes');
  await page.locator('[data-room="puzzle"]').click();
  const block = page.locator('.shp-game', { has: page.locator('[data-game="untangle"]') });
  await expect(block.getByRole('img', { name: '0 of 3 stars' })).toBeVisible();
  await expect(page.locator('.is-fresh')).toHaveCount(0);
  await block.locator('[data-game]').click();
  await page.getByRole('button', { name: '▶ Play' }).click();
  await page.evaluate(() => (window as unknown as { __puzzle: { solve(): void } }).__puzzle.solve());
  await expect(page.getByTestId('round-stars')).toBeVisible();
  await page.getByRole('button', { name: 'Pick another game' }).click();
  await expect(block.getByRole('img', { name: /[123] of 3 stars/ })).toBeVisible();
  await expect(block.locator('.is-fresh').first()).toBeAttached();
  await expect(block).toContainText('Best');
});

test('a heart makes the page longer, but the block stays under her finger', async ({ page }) => {
  await home(page, { favourites: ['untangle', 'bridges', 'zip_game', 'game_2048'] });
  const heart = page.getByRole('button', { name: 'Add Tower Defense to favourites' });
  await heart.scrollIntoViewIfNeeded();
  await expect.poll(async () => { const a = (await heart.boundingBox())!.y; await page.waitForTimeout(150); return Math.abs((await heart.boundingBox())!.y - a); }).toBeLessThan(1);
  const before = (await heart.boundingBox())!.y;
  await heart.click();
  await expect(page.getByRole('region', { name: 'My favourites' }).locator('.shp-game')).toHaveCount(5);
  const after = (await page.getByRole('region', { name: 'Arcade' }).getByRole('button', { name: 'Remove Tower Defense from favourites' }).boundingBox())!.y;
  expect(Math.abs(after - before)).toBeLessThan(3);
  expect((await readSave(page))?.state.favourites).toContain('tower_defense');
});

test('a room opens at its top, keeps Back in reach, and returns to the same place', async ({ page }) => {
  await home(page);
  const door = page.locator('[data-room="puzzle"]');
  await door.scrollIntoViewIfNeeded();
  // Where the page is at the tap itself: Playwright may still scroll when a hidden snowflake lies over the door.
  await door.evaluate(el => el.addEventListener('click', () => { document.body.dataset.at = String(scrollY); }, { capture: true }));
  await door.click();
  const at = Number(await page.evaluate(() => document.body.dataset.at));
  expect(at).toBeGreaterThan(200);
  await expect(page.getByRole('heading', { level: 1, name: 'Puzzles & Brain' })).toBeInViewport();
  await page.locator('[data-game="sparkle_match"]').scrollIntoViewIfNeeded();
  const back = page.locator('[data-back]');
  await expect(back).toBeInViewport({ ratio: 1 });
  await back.click();
  await expect(door).toBeInViewport();
  expect(Math.abs(await page.evaluate(() => scrollY) - at)).toBeLessThan(3);
});

test('turning the iPad gives the page another layout, not a stretched one', async ({ page }) => {
  await page.setViewportSize({ width: 834, height: 1194 });
  await home(page);
  const box = async (sel: string) => (await page.locator(sel).first().boundingBox())!;
  expect((await box('[data-testid="home-daily"]')).y).toBeGreaterThan((await box('.shp-hero')).y + 300);
  await page.setViewportSize({ width: 1194, height: 834 });
  await expect(page.getByTestId('home')).toHaveClass(/is-sideways/);
  await expect.poll(async () => (await box('[data-testid="home-daily"]')).x).toBeGreaterThan((await box('.shp-hero')).x + 500);
  // Hero, challenge, friends, the last games and the pet: all on the first screen.
  for (const sel of ['.shp-hero', '[data-testid="home-daily"]', '[data-room="party"]', '.shp-carry', '.shp-pet']) await expect(page.locator(sel)).toBeInViewport({ ratio: .9 });
});

test('the Grown-ups corner offers this look, and the classic one is one tap away', async ({ page }) => {
  await home(page);
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  const [, a, b] = /(\d+) × (\d+)/.exec((await page.getByText(/^\d+ × \d+ = \?$/).textContent())!)!;
  for (const d of String(Number(a) * Number(b))) await page.getByRole('button', { name: d, exact: true }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  const looks = page.getByRole('group', { name: 'Look' });
  await expect(looks.getByRole('button', { name: /Big Shapes/ })).toHaveAttribute('aria-pressed', 'true');
  await looks.getByRole('button', { name: /Classic/ }).click();
  await expect(page.locator('html[data-look]')).toHaveCount(0);
  await page.locator('[data-back]').first().click();
  await expect(page.getByText('Pick a game.')).toBeVisible();
});

test('the cloud cat wakes up, Bop says hello, and eyes follow the finger', async ({ page }) => {
  await home(page);
  await page.mouse.move(700, 500);
  await expect.poll(() => page.locator('.shp-hello').evaluate(e => Number(e.style.getPropertyValue('--lx')))).toBeGreaterThan(.5);
  await page.getByRole('button', { name: 'Bop says hello' }).click();
  await expect(page.locator('.shp-hello')).toHaveClass(/is-hopping/);
  await page.getByRole('button', { name: /asleep\. Wake it up/ }).click();
  await expect(page.getByRole('heading', { name: 'Oh, hello!' })).toBeVisible();
});

test('the seasons: a snowman with the banner, snow behind the blocks, and neither in February', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 29, 15, 0));
  await home(page);
  await expect(page.locator('.shp-season .shp-snowman')).toBeVisible();
  await expect(page.getByTestId('event-banner')).toContainText('Winter Wonderland');
  expect(await page.getByTestId('winter-snow').evaluate(e => getComputedStyle(e).zIndex)).toBe('0');
  await page.getByTestId('event-banner').getByRole('button', { name: /Snow Catch/ }).click();
  await expect(page.getByTestId('game-card')).toBeVisible();
  await page.clock.setFixedTime(new Date(2027, 1, 10, 15, 0));
  await page.goto('/?nosw');
  await page.locator('button[type="submit"]').click();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.locator('.shp-season')).toHaveCount(0);
  await expect(page.getByTestId('winter-snow')).toHaveCount(0);
});

test('with "reduce motion" on, everything stands still and is all there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await home(page, { pet: FULL.pet });
  expect(await page.getByTestId('home').evaluate(el => el.getAnimations({ subtree: true }).filter(a => a.playState === 'running' && !(a.effect as KeyframeEffect).target?.closest('[data-testid="event-banner"]')).length)).toBe(0);
  await expect(page.locator('.shp-hero')).toBeVisible();
  await expect(page.getByTestId('winter-snow')).toHaveCount(0);
});

test('welcome: a fact, DJ mode with everybody dancing, and the F opens the sticker board', async ({ page }) => {
  const errors = watchErrors(page);
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await openApp(page, '/?nosw&look=shapes');
    await expect(page.locator('.shp-title')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}×${height}`).toBeLessThanOrEqual(0);
    await expect(page.getByRole('button', { name: /Let’s play/ })).toBeInViewport({ ratio: 1 });
  }
  expect(await pale(page, '.shapes-page')).toEqual([]);
  await page.getByRole('button', { name: 'Q', exact: true }).click();
  await expect(page.locator('.shp-fact')).toHaveText(/^[A-Z]/);
  await page.getByRole('button', { name: 'Joystick' }).click();
  await expect(page.getByText('4 more…')).toBeVisible();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Joystick' }).click();
  await expect(page.locator('.shp-welcome')).toHaveClass(/is-dj/);
  await page.getByRole('button', { name: 'F', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Sticker/ }).first()).toBeVisible();
  expect(errors).toEqual([]);
});
