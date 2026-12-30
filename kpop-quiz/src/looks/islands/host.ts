// Keeps the one 3D world behind the pages: it stays when the first screen turns into the home page (so
// the camera can fly there in one go), rests while a game runs, and is taken down for games that need
// the graphics chip themselves. Without 3D the pages show their drawn version (Flat.tsx).
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { flatOnly } from '../../components/games/ludo/load3d';
import { activeEvent } from '../../events/events';
import { useGameStore } from '../../store';
import { localDateKey } from '../../utils/dates';
import { coatOf, useMe } from './me';
import type { Me } from './me';
import type { Frame } from './frame';
import type { Room, Where } from './three/view';
import type { World } from './three/world';

/** These draw in 3D too: two worlds at once would be too much for an iPad. */
const HEAVY = ['ludo', 'kpop_rush'];
let layer: HTMLDivElement | null = null, world: World | null = null, coming = false, live = false, holders = 0, rest = 0, failed = 0;
interface Want { frame: Frame; where: Where; room: Room; me: Me; school: boolean }
let want: Want | null = null, shown: Want | null = null;
const all = new Set<() => void>();
const say = (v: boolean) => { if (live === v) return; live = v; if (layer) layer.style.opacity = v ? '1' : '0'; all.forEach(f => f()); };
/** The 3D world is on the screen. */
export const useLive = () => useSyncExternalStore(f => { all.add(f); return () => all.delete(f); }, () => live);
export const theWorld = () => world;
/** The camera still has to come here from the raft. */
export const farAway = () => live && shown?.where === 'door';

function drop(again: boolean) { const w = world; world = null; shown = null; say(false); w?.dispose(); w?.canvas.remove(); if (again && failed++ < 2) window.setTimeout(() => { if (holders) build(); }, 600); }
function build() {
  if (world || coming || flatOnly() || failed > 2) return;
  coming = true;
  import('./three/world').then(async m => {
    const models = await m.fetchWorld(); coming = false; if (!holders || !want || world) return;
    const canvas = document.createElement('canvas'); layer!.append(canvas);
    const w = world = new m.World(canvas, models, { snow: !!activeEvent(localDateKey())?.id.startsWith('winter'), school: want.school });
    w.onReady = () => say(true);
    // A chip that is too slow keeps the drawn version; one that was only taken away gets another try.
    w.onLost = () => drop(w.info().level < 3);
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __isles: World }).__isles = w;
    apply(); w.start();
  }).catch(() => { coming = false; failed++; });
}
function apply() {
  if (!world || !want) return;
  const w = world, a = want, b = shown, sized = !b || b.frame !== a.frame; shown = a;
  if (sized) { w.canvas.style.width = `${a.frame.w}px`; w.canvas.style.height = `${a.frame.h}px`; w.size(a.frame.w, a.frame.h, a.frame.sea, a.room); }
  if (!b || b.me !== a.me) w.hero(a.me.who, coatOf(a.me.coat).color, !!b);
  if (!b || b.where !== a.where || (sized && b.room !== a.room)) w.go(a.where, a.room, !b || (sized && b.where === a.where));
}
/** Shows the world behind this page. `covered` = something lies over it, so it can rest. */
export function useWorld(frame: Frame, where: Where, covered = false) {
  const me = useMe(), school = useGameStore(s => s.teacherOn), room = where === 'door' ? frame.door : where === 'sea' ? frame.sea : frame.isle;
  useEffect(() => { want = { frame, where, room, me, school }; apply(); }, [frame, where, room, me, school]);
  useEffect(() => { if (!world) return; if (covered) world.stop(); else world.start(); }, [covered]);
  // Before the first picture of the page, so no frame goes by without the sea.
  useLayoutEffect(() => {
    if (!layer) { layer = document.createElement('div'); layer.className = 'isl-world'; layer.setAttribute('aria-hidden', 'true'); document.body.prepend(layer); }
    holders++; window.clearTimeout(rest); layer.style.display = ''; if (world) world.start(); else build();
    return () => { holders--; rest = window.setTimeout(() => { if (holders) return; world?.stop(); if (layer) layer.style.display = 'none'; if (HEAVY.includes(useGameStore.getState().gameState)) drop(false); }, 700); };
  }, []);
}
