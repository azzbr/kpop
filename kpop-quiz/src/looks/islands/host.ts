// Keeps the one 3D world behind the pages: it stays when the first screen turns into the home page (so
// the camera can fly there in one go), rests while a game runs, and is taken down for games that need
// the graphics chip themselves. Without 3D the pages show their drawn version (Flat.tsx).
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { flatOnly } from '../../components/games/ludo/load3d';
import { useGameStore } from '../../store';
import { standFor } from './frame';
import type { Frame } from './frame';
import { useMe } from './me';
import type { Me } from './me';
import type { Room, Where, WorldId } from './three/view';
import type { World } from './three/world';

/** These draw in 3D too: two worlds at once would be too much for an iPad. */
const HEAVY = ['ludo', 'kpop_rush', 'billiards', 'online_hub']; // Friends Arena has Ludo inside
let layer: HTMLDivElement | null = null, world: World | null = null, coming = false, live = false, holders = 0, rest = 0, failed = 0, ready: WorldId | null = null;
interface Want { frame: Frame; where: Where; room: Room; me: Me }
let want: Want | null = null, shown: Want | null = null;
const all = new Set<() => void>();
const say = (v: boolean) => { if (live === v) return; live = v; if (layer) layer.style.opacity = v ? '1' : '0'; all.forEach(f => f()); };
/** The 3D world is on the screen. */
export const useLive = () => useSyncExternalStore(f => { all.add(f); return () => all.delete(f); }, () => live);
export const theWorld = () => (live ? world : null);
/** The camera still has to come here from the front door. */
export const farAway = () => live && shown?.where === 'door';

function drop(again: boolean) { const w = world; world = null; shown = null; ready = null; say(false); try { w?.dispose(); } catch { /* the chip is gone already */ } w?.canvas.remove(); if (again && failed++ < 2) window.setTimeout(() => { if (holders) void build(); }, 600); if (!again) failed = 9; }
async function build() {
  if (world || coming || flatOnly() || failed > 2) return;
  coming = true; let canvas: HTMLCanvasElement | null = null;
  try {
    const m = await import('./three/world'); if (!holders || !want || world) return;
    canvas = document.createElement('canvas'); layer!.append(canvas); const w = (world = new m.World(canvas));
    w.onReady = () => say(true);
    // A chip that is too slow keeps the drawn version for this visit; one that was only taken away gets another try.
    w.onLost = () => { if (world !== w) return; if (w.tooSlow) failed = 9; drop(!w.tooSlow); };
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __isles: World }).__isles = w;
    const me = want.me; await w.enter(me.world, me); if (world !== w) return; ready = me.world; apply(); w.start();
  } catch { if (world) drop(true); else { failed++; canvas?.remove(); } } finally { coming = false; }
}
function apply() {
  if (!world || !want || !ready) return;
  const w = world, a = want, b = shown;
  if (a.me.world !== ready) { travel(w, a); return; }
  const sized = !b || b.frame !== a.frame, stand = standFor(a.frame, a.where); shown = a;
  if (sized) { w.canvas.style.width = `${a.frame.w}px`; w.canvas.style.height = `${a.frame.h}px`; w.size(a.frame.plan, a.room, stand); }
  if (b && b.me !== a.me && b.me.world === a.me.world) w.wear(a.me).catch(() => { if (world === w) drop(true); });
  if (!b || b.where !== a.where || (sized && b.room !== a.room)) w.go(a.where, a.room, stand, !b || (sized && b.where === a.where));
}
/** To the other world. The page covers the screen with light while it is built (Journey.tsx). */
function travel(w: World, a: Want) {
  const to = a.me.world; ready = null; w.stop();
  window.setTimeout(() => { void w.enter(to, a.me, true).then(() => { if (world !== w) return; ready = to; shown = null; apply(); if (holders) w.start(); arrived.forEach(f => f()); arrived.clear(); }).catch(() => { drop(true); arrived.forEach(f => f()); arrived.clear(); }); }, 30);
}
const arrived = new Set<() => void>();
/** Calls back when the new world is there (at once without 3D). */
export function whenThere(f: () => void) { if (!world) window.setTimeout(f, 420); else arrived.add(f); }

/** Shows the world behind this page. `covered` = something lies over it, so it can rest. */
export function useWorld(frame: Frame, where: Where, covered = false) {
  const me = useMe(), room = where === 'door' ? frame.door : where === 'sea' ? frame.sea : frame.isle;
  useEffect(() => { want = { frame, where, room, me }; apply(); }, [frame, where, room, me]);
  useEffect(() => { if (!world || !ready) return; if (covered) world.stop(); else world.start(); }, [covered]);
  // Before the first picture of the page, so no frame goes by without the world.
  useLayoutEffect(() => {
    if (!layer) { layer = document.createElement('div'); layer.className = 'isl-world'; layer.setAttribute('aria-hidden', 'true'); document.body.prepend(layer); }
    holders++; window.clearTimeout(rest); layer.style.display = ''; if (world) { if (ready) world.start(); } else void build();
    return () => { holders--; rest = window.setTimeout(() => { if (holders) return; world?.stop(); if (layer) layer.style.display = 'none'; if (HEAVY.includes(useGameStore.getState().gameState) && world) { const f = failed; drop(true); failed = f; } }, 700); };
  }, []);
}
