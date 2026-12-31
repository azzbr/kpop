import { test, expect } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { openApp, typeOnScreen, watchErrors, SAVE_KEY } from './helpers';

// Friends Arena in the look of the two worlds: a lobby of its own (src/looks/islands/arena). The rules of a
// room are the shared ones (newArena, partyNight, roomReliability); here is what this lobby shows of them.
test.setTimeout(150_000);

const CLUB = { code: 'FOX-RAINBOW-27', name: 'Rainbow Foxes', emoji: '🦊' };
async function player(context: BrowserContext, name: string, who: string, world = 'city', state: object = {}) {
  const p = await context.newPage(), errors = watchErrors(p);
  await openApp(p, '/?nosw&look=islands&localroom&flat', { seed: { [SAVE_KEY]: JSON.stringify({ version: 8, state: { userName: name, ...state } }), isle_hero: JSON.stringify({ who, coat: 'pink', world }) } });
  await p.getByRole('button', { name: 'Play', exact: true }).click();
  await p.getByRole('button', { name: /^Party Square/ }).click();
  return { p, errors };
}
const arena = (p: Page) => p.locator('[data-game="online_hub"]').click();
const makeRoom = async (p: Page) => { await p.getByRole('button', { name: 'Make a room' }).click(); return (await p.locator('.ar-letters strong').innerText()).trim(); };
const type = async (p: Page, code: string) => { await p.getByRole('button', { name: /Join with a code/ }).click(); await typeOnScreen(p, code); };
const heroes = (p: Page) => p.locator('.ar-who').evaluateAll(l => l.map(b => `${b.querySelector('b')!.textContent}: ${b.getAttribute('data-hero')}`).sort());

test('friends stand on the square as their own heroes, and a game starts and ends', async ({ context }) => {
  const mia = await player(context, 'Mia', 'dragon'), code = await makeRoom(mia.p);
  expect(code).toMatch(/^[A-Z]{4}$/);
  // The cover that grew out of the card has gone: it doesn't lie on the lobby.
  await expect(mia.p.locator('.isl-portal')).toHaveCount(0, { timeout: 2_500 });
  // Alone: the code is the big thing, and START waits.
  await expect(mia.p.getByText('Players in the room (1)')).toBeVisible();
  await expect(mia.p.getByRole('button', { name: /START/ })).toBeDisabled();
  // What goes over the air: a first name and an avatar, nothing else about her.
  const sent = mia.p.evaluate(c => new Promise<Record<string, unknown>[]>(done => { const got: Record<string, unknown>[] = [], bc = new BroadcastChannel(`kpoproom:${c}`); bc.onmessage = e => { if (e.data.meta) got.push(e.data.meta); if (got.length > 3) done(got); }; }), code);

  // Ada types a wrong code first: the letters go, the sheet stays.
  const ada = await player(context, 'Ada', 'fox', 'sky');
  await arena(ada.p);
  // Another avatar for the games, and back: the animal of her own hero is always one of them.
  await ada.p.getByRole('button', { name: 'Avatar', exact: true }).click();
  await ada.p.getByRole('button', { name: 'Avatar 🔥' }).click();
  await ada.p.getByRole('button', { name: 'Avatar 🦊' }).click();
  await type(ada.p, code === 'KATS' ? 'KATZ' : 'KATS');
  await expect(ada.p.getByRole('alert')).toContainText('Room not found', { timeout: 15_000 });
  await typeOnScreen(ada.p, code);
  await expect(ada.p.getByText('Players in the room (2)')).toBeVisible({ timeout: 15_000 });
  await expect(ada.p.getByText('Waiting for the host to start a game…')).toBeVisible();
  // Everybody sees the hero each of them chose.
  for (const x of [mia, ada]) expect(await heroes(x.p)).toEqual(['Ada: fox', 'Mia: dragon']);
  for (const m of await sent) expect(Object.keys(m).sort()).toEqual(['emoji', 'id', 'isHost', 'joinedAt', 'name']);

  // A reaction pops up over the one who sent it.
  await ada.p.getByRole('button', { name: 'React 🎉' }).dispatchEvent('pointerdown');
  await expect(mia.p.locator('.ar-who[data-hero="fox"] .ar-pop')).toHaveText('🎉');

  await mia.p.locator('button').filter({ hasText: /Rock Paper Scissors Showdown/ }).first().click();
  await expect(mia.p.getByRole('group', { name: 'Next game' })).toContainText('Rock Paper Scissors Showdown');
  await mia.p.getByRole('button', { name: /START ROCK PAPER SCISSORS SHOWDOWN/ }).click();
  for (const x of [mia, ada]) { await expect(x.p.getByRole('button', { name: 'Rock', exact: true })).toBeVisible({ timeout: 20_000 }); await expect(x.p.getByTestId('arena-bar')).toContainText(`Room ${code}`); }
  await ada.p.getByRole('button', { name: '✖ Leave' }).click();
  await ada.p.getByRole('button', { name: 'Tap again to leave' }).click();
  await expect(ada.p.getByRole('button', { name: /Create a Room/ })).toBeVisible();
  for (const x of [mia, ada]) expect(x.errors).toEqual([]);
});

test('a club, a locked room, an invite, a new host, and somebody sent out kindly', async ({ context }) => {
  const hana = await player(context, 'Hana', 'cat', 'sky', { clubs: [CLUB] }), code = await makeRoom(hana.p);
  const leo = await player(context, 'Leo', 'robot', 'city', { clubs: [CLUB] });
  await arena(leo.p);
  await expect(leo.p.getByText("Hana's room")).toBeVisible({ timeout: 15_000 });
  await leo.p.getByRole('button', { name: 'Ask to join' }).click();
  await hana.p.getByRole('button', { name: 'Let in' }).click({ timeout: 15_000 });
  await expect(leo.p.getByText('Players in the room (2)')).toBeVisible({ timeout: 15_000 });

  await hana.p.getByRole('button', { name: /Open — tap to lock/ }).click();
  await expect(leo.p.getByText('The host locked this room')).toBeVisible();
  const zoe = await player(context, 'Zoe', 'bear', 'sky', { clubs: [CLUB] });
  await arena(zoe.p);
  await type(zoe.p, code);
  await expect(zoe.p.getByRole('alert')).toContainText('This room is locked', { timeout: 15_000 });
  await zoe.p.getByRole('button', { name: 'Back', exact: true }).last().click();
  await hana.p.getByRole('button', { name: /Zoe/ }).filter({ hasText: 'Invite' }).click({ timeout: 15_000 });
  await zoe.p.getByRole('alertdialog').getByRole('button', { name: 'Join' }).click({ timeout: 15_000 });
  await expect(zoe.p.getByText('Players in the room (3)')).toBeVisible({ timeout: 15_000 });

  await hana.p.locator('.ar-who', { hasText: 'Leo' }).click();
  await hana.p.getByRole('button', { name: 'Remove from room' }).click();
  await hana.p.getByRole('button', { name: 'Tap again to remove' }).click();
  await expect(leo.p.getByRole('alertdialog', { name: 'Time for a new room!' })).toBeVisible({ timeout: 15_000 });
  await leo.p.getByRole('button', { name: 'OK' }).click();
  await expect(leo.p.getByRole('button', { name: /Create a Room/ })).toBeVisible();

  await hana.p.locator('.ar-who', { hasText: 'Zoe' }).click();
  await hana.p.getByRole('button', { name: 'Make host' }).click();
  await expect(zoe.p.getByText("You're the host now!")).toBeVisible({ timeout: 15_000 });
  await expect(zoe.p.getByRole('button', { name: /START/ })).toBeVisible();
  await expect(hana.p.getByText('Waiting for the host to start a game…')).toBeVisible();
  for (const x of [hana, leo, zoe]) expect(x.errors).toEqual([]);
});

for (const world of ['city', 'sky']) test(`the lobby fits every screen in the ${world}, with START always in reach`, async ({ context }) => {
  const mia = await player(context, 'Mia', 'rabbit', world), code = await makeRoom(mia.p);
  // Seven friends, as other devices would announce themselves.
  await mia.p.evaluate(c => { const bc = new BroadcastChannel(`kpoproom:${c}`), at = Date.now() + 1000, say = () => ['Ada', 'Ben', 'Layal', 'Omar', 'Superstar123', 'Zoe', 'Kai'].forEach((name, i) => bc.postMessage({ kind: 'presence', key: `f${i}`, meta: { id: `f${i}`, name, emoji: '🎤', isHost: false, joinedAt: at + i } })); say(); window.setInterval(say, 900); }, code);
  await expect(mia.p.getByText('Players in the room (8)')).toBeVisible();
  // After a game there are points on the plates too.
  await mia.p.evaluate(c => { const me = sessionStorage.getItem('kpop_player_id'); new BroadcastChannel(`kpoproom:${c}`).postMessage({ kind: 'msg', key: 'f0', payload: { t: 'session_result', from: 'f0', ranked: [me, 'f0', 'f1'] } }); }, code);
  await expect(mia.p.getByRole('region', { name: "Tonight's leaderboard" })).toContainText('Mia');
  const start = mia.p.getByRole('button', { name: /START/ });
  for (const [width, height] of [[834, 1194], [1194, 834], [744, 1133], [1366, 1024], [390, 844], [844, 390], [360, 740]]) {
    await mia.p.setViewportSize({ width, height });
    await mia.p.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done())))));
    const at = `${width}×${height}`;
    expect(await mia.p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `sideways scroll at ${at}`).toBeLessThanOrEqual(0);
    await expect(start, at).toBeInViewport({ ratio: 0.99 });
    await expect(mia.p.locator('.ar-letters strong'), at).toBeInViewport({ ratio: 0.99 });
    const small = await mia.p.locator('.ar-page button:visible').evaluateAll(l => l.map(b => ({ n: b.getAttribute('aria-label') ?? b.textContent ?? '', r: b.getBoundingClientRect() })).filter(b => b.r.width < 43.5 || b.r.height < 43.5).map(b => `${b.n.slice(0, 30)} ${Math.round(b.r.width)}×${Math.round(b.r.height)}`));
    expect(small, `small buttons at ${at}`).toEqual([]);
    // Everybody can be read: no short name is cut off, and none lies on another one.
    expect(await mia.p.locator('.ar-who b').evaluateAll(l => l.filter(b => b.textContent!.length < 6 && b.scrollWidth > b.clientWidth + 1).map(b => b.textContent)), `names cut off at ${at}`).toEqual([]);
    const plates = await mia.p.locator('.ar-name').evaluateAll(l => l.map(e => e.getBoundingClientRect()).map(r => [r.left, r.top, r.right, r.bottom]));
    expect(plates.some((a, i) => plates.some((b, j) => i < j && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1)), `names on top of each other at ${at}`).toBe(false);
  }
});
