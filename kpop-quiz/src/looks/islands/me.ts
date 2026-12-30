// Who she is on the islands: an animal and a colour. Saved on the device (content key, so it travels
// with 🔁 Move progress).
import { useSyncExternalStore } from 'react';

export const ANIMALS = ['cat', 'fox', 'frog', 'panda', 'monkey', 'unicorn'] as const;
export type Animal = (typeof ANIMALS)[number];
export const ANIMAL_NAMES: Record<Animal, string> = { cat: 'Cat', fox: 'Fox', frog: 'Frog', panda: 'Panda', monkey: 'Monkey', unicorn: 'Unicorn' };
/** Coats to choose from, and the portrait that fits best (public/models/ludo/faces/<animal>-<n>.webp). */
export const COATS = [{ id: 'pink', name: 'Pink', color: '#ff4f9a', face: 2 }, { id: 'red', name: 'Red', color: '#ff4a3d', face: 2 }, { id: 'yellow', name: 'Yellow', color: '#ffb01f', face: 1 }, { id: 'green', name: 'Green', color: '#2fb95c', face: 3 }, { id: 'blue', name: 'Blue', color: '#3a8bff', face: 0 }, { id: 'violet', name: 'Violet', color: '#8a5cff', face: 0 }] as const;
export type Coat = (typeof COATS)[number]['id'];
export interface Me { who: Animal; coat: Coat }

const KEY = 'isle_hero';
export const readMe = (raw: string | null): Me => { try { const m = JSON.parse(raw ?? '') as Partial<Me>; return { who: ANIMALS.find(a => a === m.who) ?? 'cat', coat: COATS.find(c => c.id === m.coat)?.id ?? 'pink' }; } catch { return { who: 'cat', coat: 'pink' }; } };
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let me = readMe(stored());
const all = new Set<() => void>();
export function setMe(next: Partial<Me>) { me = { ...me, ...next }; try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* storage blocked */ } all.forEach(f => f()); }
export const useMe = () => useSyncExternalStore(f => { all.add(f); return () => all.delete(f); }, () => me);
export const coatOf = (id: Coat) => COATS.find(c => c.id === id)!;
export const faceOf = (m: Me) => `/models/ludo/faces/${m.who}-${coatOf(m.coat).face}.webp`;

/** Names for somebody who would rather not type. Not real names, and nobody has to be a boy or a girl. */
export const FUN_NAMES = ['Comet', 'Pixel', 'Breeze', 'Sunny', 'Rocket', 'Maple', 'Bubbles', 'Ziggy', 'Pepper', 'Coral', 'Biscuit', 'Nova', 'Pebble', 'Sparky', 'Mango', 'Cloudy', 'Tango', 'Peanut', 'Echo', 'Skipper', 'Doodle', 'Banjo', 'Muffin', 'Turbo'];
export const funName = (not: string) => { const l = FUN_NAMES.filter(n => n !== not); return l[Math.floor(Math.random() * l.length)]; };
