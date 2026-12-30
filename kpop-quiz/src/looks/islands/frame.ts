// The page's own measures: which layout, and which part of the screen is free for the world.
import { useMemo, useSyncExternalStore } from 'react';
import { planFor } from './three/view';
import type { Plan, Room } from './three/view';

export type Shape = 'side' | 'up' | 'phone' | 'flat';
export interface Frame { w: number; h: number; shape: Shape; /** The space for the bar on top and the cards at the bottom. */ top: number; dock: number; /** Free for the six islands, for one island, and for the raft. */ sea: Room; isle: Room; door: Room; /** Where the cards of an island go. */ cards: Room; plan: Plan; safe: { t: number; b: number; l: number; r: number } }

const edge = (n: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;
let now = '';
const read = () => { const e = document.documentElement, s = [e.clientWidth, window.innerHeight, edge('--isl-t'), edge('--isl-b'), edge('--isl-l'), edge('--isl-r')].join(); return (now = s === now ? now : s); };
const follow = (f: () => void) => { window.addEventListener('resize', f); window.addEventListener('orientationchange', f); return () => { window.removeEventListener('resize', f); window.removeEventListener('orientationchange', f); }; };

export function frameFor(w: number, h: number, t = 0, b = 0, l = 0, r = 0): Frame {
  const shape: Shape = h < 520 && w > h ? 'flat' : w < 640 ? 'phone' : w >= h ? 'side' : 'up';
  const top = t + { side: 84, up: 88, phone: 104, flat: 58 }[shape], dock = b + { side: 132, up: 242, phone: 118, flat: 84 }[shape], pad = shape === 'phone' ? 8 : shape === 'flat' ? 30 : 26;
  const sea: Room = { x: l + pad, y: top + (shape === 'flat' ? 0 : 6), w: w - l - r - pad * 2, h: h - top - dock - (shape === 'flat' ? 18 : 34) };
  const cards: Room = shape === 'side' || shape === 'flat' ? { x: l + (w - l - r) * (shape === 'flat' ? 0.36 : 0.4), y: top, w: (w - l - r) * (shape === 'flat' ? 0.64 : 0.6), h: h - top } : { x: 0, y: top + (h - top) * (shape === 'phone' ? 0.26 : 0.33), w, h: (h - top) * (shape === 'phone' ? 0.74 : 0.67) };
  const isle: Room = shape === 'side' || shape === 'flat' ? { x: l + 18, y: top + 10, w: cards.x - l - 40, h: h - top - b - 40 } : { x: 20, y: top + (shape === 'phone' ? 34 : 44), w: w - 40, h: cards.y - top - (shape === 'phone' ? 48 : 66) };
  const door: Room = shape === 'side' ? { x: l + w * 0.05, y: h * 0.36, w: w * 0.42, h: h * 0.56 - b } : shape === 'flat' ? { x: l + w * 0.06, y: h * 0.4, w: w * 0.34, h: h * 0.56 } : shape === 'up' ? { x: w * 0.2, y: t + h * 0.245, w: w * 0.6, h: h * 0.24 } : { x: w * 0.17, y: t + h * 0.2, w: w * 0.66, h: h * 0.24 };
  return { w, h, shape, top, dock, sea, isle, door, cards, plan: planFor(w, h, sea), safe: { t, b, l, r } };
}
export function useFrame(): Frame { const s = useSyncExternalStore(follow, read); return useMemo(() => { const [w, h, t, b, l, r] = s.split(',').map(Number); return frameFor(w, h, t, b, l, r); }, [s]); }
