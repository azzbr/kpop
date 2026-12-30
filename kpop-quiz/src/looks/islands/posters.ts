// A picture of every game, taken in the game itself (scripts/makePosters.mjs).
const files = import.meta.glob<string>('./posters/*.webp', { eager: true, import: 'default', query: '?url' });
const byId = Object.fromEntries(Object.entries(files).map(([k, url]) => [k.replace(/^.*\/|\.webp$/g, ''), url]));
export const posterOf = (id: string): string | null => byId[id] ?? null;
export const POSTER_IDS = Object.keys(byId);
