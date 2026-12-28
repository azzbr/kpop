import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, enterName, openTile } from './helpers';

// The start card fades away over the game. In swipe games the first swipe must already reach the
// game underneath; in tap games the card still catches the second tap of a double tap on Start.

/** Taps Start, then looks on every frame at what a finger in the middle of the screen would touch. */
async function touchedWhileFading(page: Page) {
  await expect(page.getByTestId('game-card')).toBeVisible();
  return page.evaluate(async () => {
    const card = document.querySelector<HTMLElement>('[data-testid="game-card"]')!;
    const start = [...card.querySelectorAll('button')].find(b => /start|play/i.test(b.textContent ?? '') && b.className.includes('gradient'))!;
    start.click();
    const seen: string[] = [];
    for (let i = 0; i < 600 && card.isConnected; i++) {
      await new Promise(r => requestAnimationFrame(r));
      if (!card.isConnected) break;
      const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      seen.push(card.contains(el) ? 'card' : 'game');
    }
    return seen;
  });
}

test('swipe games: the first swipe after Start reaches the game', async ({ page }) => {
  await openApp(page);
  await enterName(page, 'Mia');
  await openTile(page, /^2048$/);
  const seen = await touchedWhileFading(page);
  expect(seen.length).toBeGreaterThan(0);
  // The first frame may still belong to the tap itself.
  expect(seen.slice(1)).not.toContain('card');
});

test('tap games: a double tap on Start is not a move', async ({ page }) => {
  await openApp(page);
  await enterName(page, 'Mia');
  await openTile(page, /^Stack Lab$/);
  const seen = await touchedWhileFading(page);
  expect(seen.length).toBeGreaterThan(1);
  expect(seen).not.toContain('game');
});
