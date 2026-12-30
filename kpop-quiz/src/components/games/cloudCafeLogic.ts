// Cloud Café — the rules. Pure, no React or canvas.
//
// The cloud cat's café sells bubble tea. Friends come to the counter and show the drink they'd like:
// one flavour, or two on top of each other, maybe pearls, maybe something on top. She holds a tap to
// pour (the cup has two marks), adds the rest, and taps the friend to serve.
// - Close to the mark is fine, right on it is a perfect pour. Too much runs over and the cup starts again.
// - A wrong drink is never punished: the friend shakes their head and the picture shows what's different.
// - Friends wait a while. Quick, right drinks give bigger tips; happy friends in a row give a bonus.
// - Every day that goes well brings something new for the menu.

import type { Rng } from '../../games/engine/rng';

export const TICK_HZ = 30;
export const DAY_SECONDS = 100;
export const SEATS = 3;
/** The two marks on the cup: half way (first of two flavours) and the top. */
export const MARKS = [0.42, 0.82] as const;
export const NEAR = 0.13;
export const EXACT = 0.045;

export const FLAVOURS = ['strawberry', 'mango', 'melon', 'blueberry', 'grape'] as const;
export const PEARLS = ['tapioca', 'stars', 'rainbow'] as const;
export const TOPPINGS = ['cream', 'cherry', 'cookie'] as const;
export const GUESTS = ['cat', 'fox', 'frog', 'panda', 'monkey', 'unicorn'] as const;
export type Guest = (typeof GUESTS)[number];

/** What is on the menu on each day (index 0 = day 1) and how the day goes. From the last line on it stays the same. */
export interface Day { flavours: number; pearls: number; toppings: number; two: number; patience: number; gap: number; pour: number; goal: number }
export const DAYS: Day[] = [
  { flavours: 2, pearls: 1, toppings: 0, two: 0, patience: 30, gap: 5.4, pour: 0.6, goal: 5 },
  { flavours: 3, pearls: 1, toppings: 1, two: 0, patience: 28, gap: 5, pour: 0.64, goal: 6 },
  { flavours: 3, pearls: 2, toppings: 1, two: 0.3, patience: 27, gap: 4.8, pour: 0.68, goal: 7 },
  { flavours: 4, pearls: 2, toppings: 2, two: 0.4, patience: 26, gap: 4.5, pour: 0.72, goal: 8 },
  { flavours: 4, pearls: 3, toppings: 2, two: 0.45, patience: 25, gap: 4.2, pour: 0.76, goal: 9 },
  { flavours: 5, pearls: 3, toppings: 3, two: 0.5, patience: 24, gap: 4, pour: 0.8, goal: 10 },
];
export const dayOf = (day: number): Day => DAYS[Math.min(DAYS.length, Math.max(1, day)) - 1];

export interface Order { flavours: number[]; pearls: number; topping: number } // −1 = none
export interface Cup { layers: { flavour: number; to: number }[]; pearls: number; topping: number }
export interface Friend { id: number; guest: Guest; order: Order; patience: number; full: number; wrong: Part | null; wrongFor: number; asked: number }
export type Part = 'empty' | 'flavour' | 'more' | 'less' | 'pearls' | 'topping';
export type CafeEvent =
  | { type: 'arrive'; seat: number }
  | { type: 'leave'; seat: number; guest: Guest }
  | { type: 'served'; seat: number; guest: Guest; points: number; perfect: boolean; streak: number }
  | { type: 'wrong'; seat: number; part: Part }
  | { type: 'pour'; exact: boolean }
  | { type: 'spill' };

export interface Cafe {
  rng: Rng; day: number; menu: Day; tick: number; seats: (Friend | null)[]; nextAt: number; nextId: number;
  cup: Cup; pouring: number; score: number; served: number; lost: number; perfect: number; streak: number; bestStreak: number; over: boolean; events: CafeEvent[];
}

export const emptyCup = (): Cup => ({ layers: [], pearls: -1, topping: -1 });
export const levelOf = (cup: Cup) => cup.layers[cup.layers.length - 1]?.to ?? 0;
export const secondsLeft = (c: Cafe) => Math.max(0, Math.ceil(DAY_SECONDS - c.tick / TICK_HZ));

export function createCafe(rng: Rng, day = 1): Cafe {
  return { rng, day, menu: dayOf(day), tick: 0, seats: Array(SEATS).fill(null), nextAt: 12, nextId: 1, cup: emptyCup(), pouring: -1, score: 0, served: 0, lost: 0, perfect: 0, streak: 0, bestStreak: 0, over: false, events: [] };
}

function newOrder(c: Cafe): Order {
  const { rng, menu: m } = c, pick = (n: number) => Math.floor(rng() * n), first = pick(m.flavours), flavours = [first];
  if (rng() < m.two) flavours.push((first + 1 + pick(m.flavours - 1)) % m.flavours);
  // The first friend of the first day keeps it simple; later about three in four want pearls.
  const plain = c.day === 1 && c.nextId <= 2;
  return { flavours, pearls: !plain && rng() < 0.75 ? pick(m.pearls) : -1, topping: !plain && m.toppings && rng() < 0.65 ? pick(m.toppings) : -1 };
}
export const priceOf = (o: Order) => 10 + 8 * o.flavours.length + (o.pearls >= 0 ? 5 : 0) + (o.topping >= 0 ? 5 : 0);

/** Is this what they asked for? `null` = yes. */
export function whatsWrong(cup: Cup, o: Order): Part | null {
  if (!cup.layers.length) return 'empty';
  if (cup.layers.some((l, i) => l.flavour !== o.flavours[i])) return 'flavour';
  const marks = o.flavours.length === 2 ? MARKS : [MARKS[1]];
  for (let i = 0; i < marks.length; i++) { const l = cup.layers[i]; if (!l || l.to < marks[i] - NEAR) return 'more'; if (l.to > marks[i] + NEAR) return 'less'; }
  if (cup.pearls !== o.pearls) return 'pearls';
  if (cup.topping !== o.topping) return 'topping';
  return null;
}
export function isPerfect(cup: Cup) {
  const marks = cup.layers.length === 2 ? MARKS : [MARKS[1]];
  return cup.layers.length > 0 && cup.layers.every((l, i) => Math.abs(l.to - marks[i]) <= EXACT);
}

// ── what she does ──
export function startPour(c: Cafe, flavour: number): boolean {
  if (c.over || flavour >= c.menu.flavours) return false;
  const last = c.cup.layers[c.cup.layers.length - 1];
  if (last?.flavour !== flavour) { if (c.cup.layers.length >= 2) return false; c.cup.layers.push({ flavour, to: last?.to ?? 0 }); }
  c.pouring = flavour;
  return true;
}
export function stopPour(c: Cafe) {
  if (c.pouring < 0) return;
  c.pouring = -1;
  const last = c.cup.layers[c.cup.layers.length - 1];
  // A quick tap that poured nothing isn't a layer.
  if (last && last.to - (c.cup.layers[c.cup.layers.length - 2]?.to ?? 0) < 0.02) c.cup.layers.pop();
  else if (last) c.events.push({ type: 'pour', exact: MARKS.some(m => Math.abs(last.to - m) <= EXACT) });
}
/** Tapping the same pearls or topping again takes them out. */
export function addPearls(c: Cafe, n: number) { if (!c.over && n < c.menu.pearls) c.cup.pearls = c.cup.pearls === n ? -1 : n; }
export function addTopping(c: Cafe, n: number) { if (!c.over && n < c.menu.toppings) c.cup.topping = c.cup.topping === n ? -1 : n; }
export function newCup(c: Cafe) { c.cup = emptyCup(); c.pouring = -1; }

export function serve(c: Cafe, seat: number): boolean {
  const f = c.seats[seat];
  if (!f || c.over) return false;
  stopPour(c);
  const part = whatsWrong(c.cup, f.order);
  if (part) { f.wrong = part; f.wrongFor = TICK_HZ * 1.4; c.events.push({ type: 'wrong', seat, part }); return false; }
  const perfect = isPerfect(c.cup), happy = f.patience / f.full;
  c.streak++; c.bestStreak = Math.max(c.bestStreak, c.streak);
  const points = priceOf(f.order) + Math.round(15 * happy) + (perfect ? 10 : 0) + Math.min(5, c.streak - 1) * 2;
  c.score += points; c.served++; if (perfect) c.perfect++;
  c.events.push({ type: 'served', seat, guest: f.guest, points, perfect, streak: c.streak });
  c.seats[seat] = null; c.nextAt = Math.min(c.nextAt, c.tick + TICK_HZ * 1.6);
  newCup(c);
  return true;
}

export function step(c: Cafe) {
  c.events = [];
  if (c.over) return;
  c.tick++;
  if (c.pouring >= 0) {
    const l = c.cup.layers[c.cup.layers.length - 1];
    l.to += c.menu.pour / TICK_HZ;
    if (l.to > 1) { newCup(c); c.events.push({ type: 'spill' }); }
  }
  c.seats.forEach((f, seat) => {
    if (!f) return;
    if (f.wrongFor > 0 && --f.wrongFor <= 0) f.wrong = null;
    f.patience--;
    if (f.patience <= 0) { c.seats[seat] = null; c.lost++; c.streak = 0; c.events.push({ type: 'leave', seat, guest: f.guest }); }
  });
  const end = DAY_SECONDS * TICK_HZ;
  if (c.tick >= c.nextAt && c.tick < end - TICK_HZ * 6) {
    const free = c.seats.map((f, i) => (f ? -1 : i)).filter(i => i >= 0);
    if (free.length) {
      const seat = free[Math.floor(c.rng() * free.length)], here = new Set(c.seats.map(f => f?.guest)), who = GUESTS.filter(g => !here.has(g)), full = c.menu.patience * TICK_HZ;
      c.seats[seat] = { id: c.nextId++, guest: who[Math.floor(c.rng() * who.length)], order: newOrder(c), patience: full, full, wrong: null, wrongFor: 0, asked: c.tick };
      c.events.push({ type: 'arrive', seat });
      c.nextAt = c.tick + Math.round(c.menu.gap * TICK_HZ * (0.75 + c.rng() * 0.5));
    }
  }
  if (c.tick >= end) { stopPour(c); c.over = true; }
}

/** Did the day go well enough for the next one? */
export const dayDone = (c: Cafe) => c.served >= c.menu.goal;
/** What the next day adds to the menu, in words. */
export function newsFor(day: number): string {
  const a = dayOf(day - 1), b = dayOf(day), out: string[] = [];
  if (b.flavours > a.flavours) out.push(`${FLAVOURS[b.flavours - 1]} tea`);
  if (b.two && !a.two) out.push('two flavours in one cup');
  if (b.pearls > a.pearls) out.push(`${PEARLS[b.pearls - 1] === 'stars' ? 'star jelly' : 'rainbow pearls'}`);
  if (b.toppings > a.toppings) out.push({ cream: 'whipped cream', cherry: 'cherries', cookie: 'cookies' }[TOPPINGS[b.toppings - 1]]);
  return out.join(' and ');
}
