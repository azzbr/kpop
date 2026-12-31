// Who she is in the two worlds: a kind of ears, a colour, and the world she is in. Saved on the device
// (content key, so it travels with 🔁 Move progress).
import { useSyncExternalStore } from 'react';
import { WORLDS } from './three/view';
import type { WorldId } from './three/view';

export const HEROES = ['cat', 'fox', 'rabbit', 'bear', 'dragon', 'robot'] as const;
export type Hero = (typeof HEROES)[number];
export const HERO_NAMES: Record<Hero, string> = { cat: 'Cat', fox: 'Fox', rabbit: 'Rabbit', bear: 'Bear', dragon: 'Dragon', robot: 'Robot' };
export const COATS = [{ id: 'pink', name: 'Pink', color: '#ff3d8b' }, { id: 'red', name: 'Red', color: '#f0412c' }, { id: 'yellow', name: 'Gold', color: '#f7a81b' }, { id: 'green', name: 'Green', color: '#1fae62' }, { id: 'blue', name: 'Blue', color: '#2a6bf2' }, { id: 'violet', name: 'Violet', color: '#7d4df0' }] as const;
export type Coat = (typeof COATS)[number]['id'];
export interface Me { who: Hero; coat: Coat; world: WorldId }

const KEY = 'isle_hero';
export const readMe = (raw: string | null): Me => { let m: Partial<Me> | null = null; try { m = JSON.parse(raw ?? '') as Partial<Me>; } catch { /* nothing saved, or broken */ } return { who: HEROES.find(a => a === m?.who) ?? 'cat', coat: COATS.find(c => c.id === m?.coat)?.id ?? 'pink', world: WORLDS.find(w => w === m?.world) ?? 'city' }; };
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let me = readMe(stored());
const all = new Set<() => void>();
/** The colours and letters of the page follow the world she is in. */
const tell = () => { if (typeof document !== 'undefined') document.documentElement.dataset.world = me.world; };
tell();
export function setMe(next: Partial<Me>) { me = { ...me, ...next }; try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* storage blocked */ } tell(); all.forEach(f => f()); }
export const useMe = () => useSyncExternalStore(f => { all.add(f); return () => all.delete(f); }, () => me);
export const coatOf = (id: Coat) => COATS.find(c => c.id === id)!;
export const faceOf = (m: Pick<Me, 'who' | 'world'>) => `/models/islands/pictures/${m.world}-${m.who}-face.webp`;

/** Names for somebody who would rather not type. Not real names, and nobody has to be a boy or a girl. */
export const FUN_NAMES = ['Comet', 'Pixel', 'Breeze', 'Nova', 'Rocket', 'Maple', 'Orbit', 'Ziggy', 'Pepper', 'Coral', 'Flint', 'Indigo', 'Quartz', 'Sparky', 'Mango', 'Jet', 'Tango', 'Vega', 'Echo', 'Skipper', 'Dash', 'Banjo', 'Onyx', 'Turbo'];
export const funName = (not: string) => { const l = FUN_NAMES.filter(n => n !== not); return l[Math.floor(Math.random() * l.length)]; };
