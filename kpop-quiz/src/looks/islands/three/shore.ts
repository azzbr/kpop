// The outline of every island: where its beach ends. Used twice, so the foam lies where the sand meets
// the sea: when the islands are sculpted (scripts/islands/islands.ts) and by the water in the browser.
export const ISLES = ['arcade', 'puzzle', 'quiz', 'party', 'create', 'me'] as const;
export type Isle = (typeof ISLES)[number];
/** How far the beach reaches, one number per bump: the size, then how strong and how turned the 2, 3 and 5 bumps are. */
export const SHORE: Record<Isle, [number, number, number, number, number, number, number]> = {
  arcade: [2.62, 0.07, 0.4, 0.05, 1.2, 0.03, 0.5],
  puzzle: [2.55, 0.05, 2.1, 0.06, 0.2, 0.035, 2.0],
  quiz: [2.42, 0.06, 1.0, 0.05, 2.6, 0.03, 1.1],
  party: [2.6, 0.06, 2.8, 0.045, 0.7, 0.035, 0.2],
  create: [2.5, 0.08, 1.7, 0.05, 3.0, 0.03, 2.9],
  me: [2.45, 0.06, 0.1, 0.06, 1.9, 0.03, 1.7],
};
export const reach = (isle: Isle, a: number) => { const [r, a2, p2, a3, p3, a5, p5] = SHORE[isle]; return r * (1 + a2 * Math.sin(a * 2 + p2) + a3 * Math.sin(a * 3 + p3) + a5 * Math.sin(a * 5 + p5)); };
/** Where her hero stands on every island, from its middle. */
export const SPOT: [number, number] = [0.05, 1.42];
