// The page's own measures: which layout, and which part of the screen is free for the world.
import { useMemo, useSyncExternalStore } from 'react';
import { planFor } from './three/view';
import { useMe } from './me';
import type { Plan, Room, Shape, Where, WorldId } from './three/view';

export interface Frame { w: number; h: number; shape: Shape; /** The space for the bar on top and the cards at the bottom. */ top: number; dock: number; /** Free for the six islands, and for one island. */ sea: Room; isle: Room; /** Where the hero stands: at the front door, at home, and beside one island. */ door: Room; hero: Room; mini: Room; /** Where the cards of an island go. */ cards: Room; plan: Plan; safe: { t: number; b: number; l: number; r: number } }

const edge = (n: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;
let now = '';
const read = () => { const e = document.documentElement, s = [e.clientWidth, window.innerHeight, edge('--isl-t'), edge('--isl-b'), edge('--isl-l'), edge('--isl-r')].join(); return (now = s === now ? now : s); };
const follow = (f: () => void) => { window.addEventListener('resize', f); window.addEventListener('orientationchange', f); return () => { window.removeEventListener('resize', f); window.removeEventListener('orientationchange', f); }; };

export function frameFor(w: number, h: number, t = 0, b = 0, l = 0, r = 0, world: WorldId = 'city'): Frame {
  const shape: Shape = h < 520 && w > h ? 'flat' : w < 640 ? 'phone' : w >= h ? 'side' : 'up';
  const top = t + { side: 84, up: 90, phone: 106, flat: 60 }[shape], dock = b + { side: 122, up: 226, phone: 112, flat: 78 }[shape], W = w - l - r;
  const sea: Room = { x: l, y: top, w: W, h: h - top - dock };
  const cards: Room = shape === 'side' || shape === 'flat' ? { x: l + W * (shape === 'flat' ? 0.36 : 0.4), y: top, w: W * (shape === 'flat' ? 0.64 : 0.6), h: h - top } : { x: 0, y: top + (h - top) * (shape === 'phone' ? 0.27 : 0.33), w, h: (h - top) * (shape === 'phone' ? 0.73 : 0.67) };
  const wide = shape === 'side' || shape === 'flat', isle: Room = wide ? { x: l + 16, y: top + (h - top) * 0.06, w: cards.x - l - 34, h: (h - top - b) * (shape === 'flat' ? 0.86 : 0.62) } : { x: w * 0.3, y: top + 8, w: w * 0.64, h: cards.y - top - (shape === 'phone' ? 26 : 44) };
  const door: Room = shape === 'side' ? { x: l + w * 0.09, y: h * 0.235, w: w * 0.36, h: h * 0.66 - b } : shape === 'flat' ? { x: l + w * 0.08, y: h * 0.28, w: w * 0.3, h: h * 0.6 } : shape === 'up' ? { x: w * 0.2, y: t + h * 0.165, w: w * 0.6, h: h * 0.262 } : { x: w * 0.17, y: t + h * 0.125, w: w * 0.66, h: h * 0.235 };
  const hero: Room = shape === 'side' ? { x: l + W * 0.02, y: top + sea.h * 0.1, w: W * 0.27, h: sea.h * 0.87 } : shape === 'flat' ? { x: l + W * 0.005, y: top + sea.h * 0.06, w: W * 0.17, h: sea.h * 0.9 } : { x: w * 0.01, y: top + sea.h * 0.585, w: w * 0.36, h: sea.h * 0.39 };
  const mini: Room = shape === 'side' ? { x: l + W * 0.03, y: h * 0.64, w: W * 0.13, h: h * 0.28 - b } : shape === 'flat' ? { x: l + W * 0.01, y: h * 0.55, w: W * 0.1, h: h * 0.38 } : { x: w * 0.05, y: top + (cards.y - top) * 0.22, w: w * 0.22, h: (cards.y - top) * 0.62 };
  return { w, h, shape, top, dock, sea, isle, door, hero, mini, cards, plan: planFor(w, h, shape, world, sea), safe: { t, b, l, r } };
}
/** The free part for the hero on this page. */
export const standFor = (f: Frame, where: Where): Room => (where === 'door' ? f.door : where === 'sea' ? f.hero : f.mini);
export function useFrame(): Frame { const s = useSyncExternalStore(follow, read), { world } = useMe(); return useMemo(() => { const [w, h, t, b, l, r] = s.split(',').map(Number); return frameFor(w, h, t, b, l, r, world); }, [s, world]); }
