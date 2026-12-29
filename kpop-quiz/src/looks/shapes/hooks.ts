// What the pages of Big Shapes share, without any looks: the screen's shape, and eyes that follow the finger.
import { useEffect, useSyncExternalStore } from 'react';
import type { RefObject } from 'react';
import { localDateKey } from '../../utils/dates';
import { activeEvent } from '../../events/events';

/** Layouts of their own: a phone, an iPad upright, an iPad (or a computer) sideways, and a phone lying on its side. */
export type Screen = 'phone' | 'upright' | 'sideways' | 'flat';
const FLAT = '(orientation: landscape) and (max-height: 500px)', PHONE = '(max-width: 699px)', SIDEWAYS = '(min-width: 960px) and (orientation: landscape)';
const screenNow = (): Screen => (matchMedia(FLAT).matches ? 'flat' : matchMedia(PHONE).matches ? 'phone' : matchMedia(SIDEWAYS).matches ? 'sideways' : 'upright');
/** The classes of the page: the flat phone is a small sideways one. */
export const screenClass = (s: Screen) => (s === 'flat' ? 'is-sideways is-flat' : `is-${s}`);
const follow = (changed: () => void) => {
  const list = [FLAT, PHONE, SIDEWAYS].map(q => matchMedia(q));
  list.forEach(m => m.addEventListener('change', changed));
  return () => list.forEach(m => m.removeEventListener('change', changed));
};
export const useScreen = (): Screen => useSyncExternalStore(follow, screenNow);

/** "Friends Arena — Online" is too long for a poster. */
export const shortTitle = (game: { title: string }) => game.title.replace(/ — .*/, '');

/** "winter", "halloween" or nothing. */
export const seasonNow = () => activeEvent(localDateKey())?.id ?? null;

/**
 * Everybody marked .k-watch on the page looks at the finger (or the mouse), and looks ahead again a
 * moment after it has gone. Only two CSS variables change, at most once a frame.
 */
export function useWatch(page: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0, rest = 0, x = 0, y = 0;
    const each = (look: (el: HTMLElement) => [number, number]) => page.current?.querySelectorAll<HTMLElement>('.k-watch').forEach(el => {
      const [lx, ly] = look(el);
      el.style.setProperty('--lx', lx.toFixed(2));
      el.style.setProperty('--ly', ly.toFixed(2));
    });
    const turn = () => {
      frame = 0;
      each(el => {
        const r = el.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
        const far = Math.max(Math.hypot(dx, dy), 90);
        return [dx / far, dy / far];
      });
    };
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      if (!frame) frame = requestAnimationFrame(turn);
      clearTimeout(rest);
      rest = window.setTimeout(() => each(() => [0, 0]), 1600);
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
    };
  }, [page]);
}
