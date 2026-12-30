// Who plays, how long, and what the end is worth. Kept on the device, so the same family can play again at once.
import { CORNERS, STYLES, ranking, soloScore } from '../ludoLogic';
import type { Game, Guest, Seat } from '../ludoLogic';
import { cleanName } from '../wouldYouRatherLogic';

export interface Chair { who: Guest; human: boolean; name: string }
export interface Setup { players: 2 | 3 | 4; chairs: Chair[]; long: boolean; surprises: boolean; /** Some sit on the other side of the iPad. */ opposite: boolean }
export const ANIMALS = Object.keys(STYLES) as Guest[];
/** The picture of an animal in the colour of a corner, taken from the 3D figures. */
export const faceOf = (who: Guest, corner: number) => `/models/ludo/faces/${who}-${corner}.webp`;
export const animalName = (a: Guest) => a[0].toUpperCase() + a.slice(1);
/** A family game always gives the same: the prize is winning against each other. */
export const FAMILY_SCORE = 200;

export const freshSetup = (): Setup => ({ players: 4, chairs: (['cat', 'fox', 'panda', 'frog'] as Guest[]).map((who, i) => ({ who, human: i === 0, name: '' })), long: false, surprises: true, opposite: false });
export function readSetup(raw: string | null): Setup {
  const d = freshSetup();
  try {
    const s = JSON.parse(raw ?? 'null') as Partial<Setup> | null;
    if (!s || !Array.isArray(s.chairs) || s.chairs.length !== 4) return d;
    const chairs = s.chairs.map((c, i) => ({ who: ANIMALS.includes(c?.who) ? c.who : d.chairs[i].who, human: !!c?.human, name: cleanName(String(c?.name ?? '')) }));
    if (new Set(chairs.map(c => c.who)).size !== 4) return d;
    return { players: s.players === 2 || s.players === 3 ? s.players : 4, chairs, long: !!s.long, surprises: s.surprises !== false, opposite: !!s.opposite };
  } catch { return d; }
}
/** The next animal nobody at the table has. A chair that isn't used right now swaps, so all four stay different. */
export function nextAnimal(s: Setup, i: number): Setup {
  const old = s.chairs[i].who, taken = s.chairs.slice(0, s.players).filter((_, k) => k !== i).map(c => c.who), at = ANIMALS.indexOf(old);
  const who = ANIMALS.map((_, n) => ANIMALS[(at + 1 + n) % ANIMALS.length]).find(a => !taken.includes(a))!;
  return { ...s, chairs: s.chairs.map((c, k) => (k === i ? { ...c, who } : c.who === who ? { ...c, who: old } : c)) };
}
/** What stands on somebody's plate: the typed name, her own name for the first player, or the animal. */
export function nameOf(s: Setup, i: number, me: string): string {
  const c = s.chairs[i];
  if (!c.human) return animalName(c.who);
  return c.name || (s.chairs.findIndex(q => q.human) === i && cleanName(me)) || `Player ${i + 1}`;
}
export const seatsOf = (s: Setup, me: string): Seat[] => s.chairs.slice(0, s.players).map((c, i) => ({ who: c.who, human: c.human, name: nameOf(s, i, me) }));
export const cornerOf = (s: Setup, i: number) => CORNERS[s.players][i];
export const people = (s: { human: boolean }[]) => s.filter(c => c.human).length;

const PLACE = ['1st', '2nd', '3rd', '4th'];
export interface Ending { score: number; family: boolean; title: string; rows: { name: string; who: Guest; corner: number; place: string; home: number; bumps: number; sixes: number }[] }
export function endingOf(g: Game): Ending {
  const order = ranking(g), humans = people(g.players), me = g.players.findIndex(p => p.human), first = g.players[order[0]], family = humans !== 1;
  const rows = order.map((p, n) => { const q = g.players[p]; return { name: q.name, who: q.who, corner: q.corner, place: PLACE[n], home: q.at.filter(a => a === 56).length, bumps: q.bumps, sixes: q.rolls[5] }; });
  return { score: family ? FAMILY_SCORE : soloScore(g, me), family, title: !family && order[0] === me ? 'You won!' : `${first.name} won!`, rows };
}
