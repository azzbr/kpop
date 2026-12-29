// Characters that look at the finger, and a small jump when they are tapped.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

/** Sets --lx and --ly (−1…1) on the element: where the finger or the mouse is, seen from it. */
export function useLookAt<T extends Element>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    let frame = 0;
    const look = (e: PointerEvent) => {
      const { clientX, clientY } = e;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = ref.current as unknown as (HTMLElement | null);
        const r = el?.getBoundingClientRect();
        if (!el || !r || r.bottom < -200 || r.top > innerHeight + 200) return;
        const dx = clientX - (r.left + r.width / 2), dy = clientY - (r.top + r.height / 2), far = Math.max(160, Math.hypot(dx, dy));
        el.style.setProperty('--lx', (dx / far).toFixed(2));
        el.style.setProperty('--ly', (dy / far).toFixed(2));
      });
    };
    window.addEventListener('pointermove', look, { passive: true });
    window.addEventListener('pointerdown', look, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', look); window.removeEventListener('pointerdown', look); };
  }, []);
  return ref;
}

/** `on` for as long as the little movement lasts; tapping again starts it over. */
export function useMoment(ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!n) return;
    const t = window.setTimeout(() => setN(0), ms);
    return () => window.clearTimeout(t);
  }, [n, ms]);
  return { on: n > 0, key: n, start: useCallback(() => setN(x => x + 1), []) };
}

/** Now and then everybody on the page blinks: `data-blink` for a second, nothing in between. */
export function useBlink(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let off = 0;
    const id = window.setInterval(() => {
      if (document.hidden || !ref.current) return;
      ref.current.dataset.blink = '';
      off = window.setTimeout(() => { if (ref.current) delete ref.current.dataset.blink; }, 1000);
    }, 4600);
    return () => { window.clearInterval(id); window.clearTimeout(off); };
  }, [ref]);
}
