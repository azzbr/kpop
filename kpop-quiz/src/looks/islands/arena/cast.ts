// Which hero stands for which player. A room only sends a first name and an avatar, so every device works
// the hero out for itself: an animal avatar is that animal (the look gives everybody the avatar of her own
// hero, see look.ts), any other avatar gets a hero from the player's id, always the same one everywhere.
import type { RoomPlayer } from '../../../online/useRoom';
import { ANIMALS } from '../look';
import { HEROES } from '../me';
import type { Hero } from '../me';

/** The light under each hero in the pictures. */
export const LIGHT: Record<Hero, string> = { cat: '#ff4f9f', fox: '#ff5a44', rabbit: '#ffb43a', bear: '#3fe08a', dragon: '#4f8dff', robot: '#a06bff' };
/** Avatars from the Locker that are nearly one of the six. */
const ALSO: Record<string, Hero> = { '🐯': 'cat', '🐈': 'cat', '🦁': 'cat', '🐼': 'bear', '🐨': 'bear', '🐉': 'dragon' };

/** The same number for the same text on every device. */
export const numberOf = (id: string) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); h ^= h >>> 15; return h >>> 0; };
export const heroOf = (p: Pick<RoomPlayer, 'id' | 'emoji'>): Hero => HEROES.find(h => ANIMALS[h] === p.emoji) ?? ALSO[p.emoji] ?? HEROES[numberOf(p.id) % HEROES.length];

/** How many stand side by side, for so many players on this shape of page. More than `FULL` are shown as faces. */
export const FULL = 8;
export const columns = (n: number, narrow: boolean) => (n <= 3 ? Math.max(1, n) : narrow ? (n <= 4 ? 4 : n <= 6 ? 3 : 4) : n <= 4 ? 4 : Math.ceil(n / 2));

/** Tonight's leaderboard, best first; the same points share a place. */
export interface Rank { id: string; pts: number; wins: number; place: number }
export function ranks(session: Record<string, { pts: number; wins: number }>, here: string[]): Rank[] {
  const l = Object.entries(session).filter(([id]) => here.includes(id)).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.pts - a.pts || b.wins - a.wins);
  return l.map(r => ({ ...r, place: 1 + l.filter(o => o.pts > r.pts).length }));
}
