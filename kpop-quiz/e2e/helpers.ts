import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { challengeFor } from '../src/utils/dailyChallenge';

export const SAVE_KEY = 'funquest-save';

/**
 * Opens the app with a clean localStorage (plus optional seeded keys). The reset runs before any
 * app script, only on the tab's first load — later reloads keep what the app saved.
 * Pass `clear: false` for extra pages in the same browser context (they share localStorage).
 *
 * The games are tested from the classic page (its grid is quick to find a game in). Give `look: null` for a
 * device where nobody chose a look, or put ?look=… in the path. Each look has its own spec, and
 * looks.spec.ts opens every game from every look.
 */
export async function openApp(page: Page, path = '/', opts: { seed?: Record<string, string>; clear?: boolean; look?: null } = {}) {
  const { clear = true } = opts;
  const seed = { ...(opts.look === null ? {} : { look: 'classic' }), ...opts.seed };
  // The test machines have no graphics chip. Every page here says so at once, instead of being timed (which came out
  // differently from run to run in Safari's engine): the drawn versions show. ?level=… still asks for 3D.
  await page.context().addInitScript(() => {
    const p = window.WebGL2RenderingContext?.prototype as (WebGL2RenderingContext & { __told?: boolean }) | undefined; if (!p || p.__told) return;
    const ask = p.getParameter; p.__told = true;
    p.getParameter = function (this: WebGL2RenderingContext, k: number) { return k === 0x9246 ? 'software (test machine)' : ask.call(this, k); };
  });
  await page.addInitScript(({ seed, clear }) => {
    try {
      if (sessionStorage.getItem('__e2e_init')) return;
      sessionStorage.setItem('__e2e_init', '1');
      if (clear) localStorage.clear();
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    } catch { /* storage blocked */ }
  }, { seed, clear });
  await page.goto(path);
}

/** Collects uncaught page errors and console errors, ignoring offline noise (fonts, certs, network). */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  const ignore = /font|fonts\.(googleapis|gstatic)|CERT|net::ERR|Failed to load resource|ERR_INTERNET|ERR_NAME|ERR_PROXY|ERR_TUNNEL|supabase|websocket/i;
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const text = m.text();
    const url = m.location()?.url ?? '';
    if (ignore.test(text) || ignore.test(url)) return;
    errors.push(`console: ${text}`);
  });
  return errors;
}

/** The first day from 10 January 2027 on whose daily challenge is this game (the days shift when a game joins). */
export function challengeDay(gameId: string): { time: Date; key: string } {
  for (let d = 10; d < 400; d++) {
    const time = new Date(2027, 0, d, 17, 0), key = `${time.getFullYear()}-${String(time.getMonth() + 1).padStart(2, '0')}-${String(time.getDate()).padStart(2, '0')}`;
    if (challengeFor(key).gameId === gameId) return { time, key };
  }
  throw new Error(`No day with a challenge for ${gameId}`);
}

export const grid = (page: Page) => page.getByText('Pick a game.');

/** Types a name on the Welcome screen and goes to the game grid. */
export async function enterName(page: Page, name = 'Tester') {
  const input = page.locator('#player-name');
  await expect(input).toBeVisible();
  await input.fill(name);
  await page.locator('button[type="submit"]').click();
  await expect(grid(page)).toBeVisible();
}

/** Clicks a game tile on the grid by its title. */
export async function openTile(page: Page, title: string | RegExp) {
  const tile = page.locator('section button').filter({ has: page.locator('h3', { hasText: title }) }).first();
  await tile.scrollIntoViewIfNeeded();
  await tile.click();
}

export interface SaveState {
  userName?: string;
  xp?: number;
  userCurrency?: number;
  highScores?: Record<string, number>;
  inventory?: string[];
  wordGuess?: { daily: { date: string; guesses: string[]; done: boolean } | null };
  [key: string]: unknown;
}

/** Parsed persisted store state (`funquest-save`), or null. */
export async function readSave(page: Page): Promise<{ version: number; state: SaveState } | null> {
  return page.evaluate(key => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, SAVE_KEY);
}

/** Taps the app's on-screen keyboard keys for a word (letters, digits, spaces). */
export async function typeOnScreen(page: Page, text: string) {
  for (const ch of text.toUpperCase()) {
    const label = ch === ' ' ? 'space' : ch;
    if (!/^[A-Z0-9 ]$/.test(ch)) continue;
    await page.locator(`button[aria-label="${label}"]`).first().click();
  }
}

/** Friends Arena: creates a room (as the name entered on the Welcome screen) and returns its code. */
export async function arenaCreate(page: Page): Promise<string> {
  await page.getByRole('button', { name: /Create a Room/ }).click();
  const codeEl = page.locator('.tracking-\\[0\\.35em\\]');
  await expect(codeEl).toHaveText(/^[A-Z]{4}$/, { timeout: 15_000 });
  return (await codeEl.innerText()).trim();
}

/** Friends Arena: joins a room by typing its code on the on-screen keyboard. */
export async function arenaJoin(page: Page, code: string) {
  await page.getByRole('button', { name: /Join with a code/ }).click();
  await typeOnScreen(page, code);
  await page.locator('button[aria-label="Enter"]').click();
  await expect(page.locator('.tracking-\\[0\\.35em\\]')).toHaveText(code, { timeout: 15_000 });
}

export const TEACHER_PIN = '1234';
/** A save with a teacher set up (Grown-ups corner → Teacher setup), PIN TEACHER_PIN. */
export async function teacherSeed(name = 'Ms Patel'): Promise<Record<string, string>> {
  const { hashPin } = await import('../src/utils/pin');
  return { [SAVE_KEY]: JSON.stringify({ state: { teacher: { name, pinHash: await hashPin(TEACHER_PIN) } }, version: 5 }) };
}

/** On the game grid: 🍎 Teacher → PIN → teacher mode on (skips the splash). */
export async function teacherOn(page: Page) {
  await page.getByRole('button', { name: '🍎 Teacher' }).click();
  for (const d of TEACHER_PIN) await page.getByRole('button', { name: `Digit ${d}` }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  // The splash closes on a tap, or by itself after a moment: on a slow machine it may go first.
  const splash = page.getByRole('dialog', { name: 'Teacher mode' });
  await splash.click({ timeout: 5_000 }).catch(() => { /* already gone */ });
  await expect(splash).toBeHidden();
  await expect(page.getByRole('button', { name: '🍎 End lesson' })).toBeVisible();
}
