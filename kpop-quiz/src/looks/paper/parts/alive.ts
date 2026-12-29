// What makes the paper people alive: they look at the finger, blink now and then, and hop when they are
// tapped. Nothing here runs all the time, and nothing at all when the device asks for less movement.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { RefObject } from 'react';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Everybody inside `root` with the class pt-char. */
export function useAlive(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let frame = 0, x = 0, y = 0, blink = 0, open = 0;
    const look = () => {
      frame = 0;
      for (const g of el.querySelectorAll<SVGGElement>('.pt-char .pt-gaze')) {
        const r = g.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2;
        const far = Math.hypot(dx, dy) || 1, k = Math.min(1, far / 140);
        g.style.transform = `translate(${((dx / far) * k * 7).toFixed(1)}px, ${((dy / far) * k * 5).toFixed(1)}px)`;
      }
    };
    const onPoint = (e: PointerEvent) => {
      if (calm()) return;
      x = e.clientX; y = e.clientY;
      if (!frame) frame = requestAnimationFrame(look);
    };
    const next = () => {
      blink = window.setTimeout(() => {
        const all = [...el.querySelectorAll('.pt-char')], one = all[Math.floor(Math.random() * all.length)];
        if (one && !document.hidden && !calm()) {
          one.classList.add('pt-blink');
          open = window.setTimeout(() => one.classList.remove('pt-blink'), 150);
        }
        next();
      }, 1800 + Math.random() * 3200);
    };
    next();
    window.addEventListener('pointermove', onPoint, { passive: true });
    window.addEventListener('pointerdown', onPoint, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPoint);
      window.removeEventListener('pointerdown', onPoint);
      cancelAnimationFrame(frame); clearTimeout(blink); clearTimeout(open);
    };
  }, [root]);
}

/** A tap on somebody: `hopping` is on for a moment, and `line` is what they say, one after the other. */
export function useHop(lines: string[]) {
  const [hopping, setHopping] = useState(false), [said, setSaid] = useState(-1);
  const timers = useRef<number[]>([]), n = useRef(0);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const hop = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setHopping(false);
    setSaid(n.current++);
    timers.current = [window.setTimeout(() => setHopping(true), 20), window.setTimeout(() => setHopping(false), 700), window.setTimeout(() => setSaid(-1), 2600)];
  }, []);
  return { hopping, hop, line: said < 0 ? '' : lines[said % lines.length] };
}

export function useMedia(query: string): boolean {
  return useSyncExternalStore(cb => { const m = window.matchMedia(query); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); }, () => window.matchMedia(query).matches);
}
/** An iPad or a computer lying sideways: its own layout. */
export const WIDE = '(min-width: 1000px) and (orientation: landscape)';
