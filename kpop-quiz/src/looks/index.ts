// The looks of the site. Classic is the one everybody has; the others are switched on with
// ?look=paper | market | shapes | islands (?look=classic goes back), or in the Grown-ups corner once they are
// ready. Each look is a folder of its own: see design/looks/README.md.
import { useLayoutEffect, useSyncExternalStore } from 'react';
import { LOOK_KEY, startLook } from './lookRules';
import type { LookId } from './lookRules';
import type { Look } from './types';
import paper from './paper/look';
import market from './market/look';
import shapes from './shapes/look';
import islands from './islands/look';

export const LOOKS: Record<LookId, Look> = { paper, market, shapes, islands };

const save = (id: LookId | null) => {
  try { if (id) localStorage.setItem(LOOK_KEY, id); else localStorage.removeItem(LOOK_KEY); } catch { /* storage blocked */ }
};
const read = () => { try { return localStorage.getItem(LOOK_KEY); } catch { return null; } };

const first = startLook(location.search, read());
if (first.save) save(first.look);
let current = first.look;
const listeners = new Set<() => void>();

export function setLook(id: LookId | null) {
  if (id === current) return;
  current = id;
  save(id);
  listeners.forEach(l => l());
}

/** The look that is on (null = classic). */
export const useLookId = () => useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => current);

const CLASSIC_COLOR = '#1e1b4b';

/** Once, in App: loads the look's fonts and frame, and marks the page with <html data-look>. */
export function useLook(): Look | null {
  const id = useLookId();
  const look = id && LOOKS[id];
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (id) root.dataset.look = id; else delete root.dataset.look;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', look ? look.themeColor : CLASSIC_COLOR);
    // Offline or a file missing after an update: the look's pages bring the same file, and tell her.
    look?.skin().catch(() => { /* see above */ });
    if (!look) return;
    const t = window.setTimeout(() => { look.warm().catch(() => { /* tried again when she goes there */ }); }, 400);
    return () => window.clearTimeout(t);
  }, [id, look]);
  return look;
}
