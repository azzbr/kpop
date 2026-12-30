// Plays Ludo with the computer players to see how long games last and who wins. npx tsx scripts/ludoSim.ts [games]
import { createRng } from '../src/games/engine/rng';
import { STYLES, act, botAction, newGame, soloScore } from '../src/components/games/ludoLogic';
import type { Guest } from '../src/components/games/cloudCafeLogic';

const N = Number(process.argv[2] ?? 1500), all = Object.keys(STYLES) as Guest[];
/** Seconds a turn takes on the screen: the throw, the hops, a moment to look. */
const secs = (ev: { t: string; from?: number; to?: number }[]) => ev.reduce((s, e) => s + (e.t === 'roll' ? 1.1 : e.t === 'hop' ? 0.25 + 0.13 * Math.max(1, e.to! - Math.max(0, e.from!)) : e.t === 'bump' ? 0.7 : e.t === 'goodie' || e.t === 'ride' ? 0.6 : 0), 0.5);
for (const pieces of [2, 4] as const) for (const surprises of [true, false]) for (const n of [2, 3, 4]) {
  const wins: Record<string, number> = {}, seat = Array(n).fill(0), times: number[] = [], scores: number[] = [], bumps: number[] = [];
  for (let i = 0; i < N; i++) {
    const rng = createRng(i * 7919 + n), who = [...all].sort(() => rng() - 0.5).slice(0, n);
    let g = newGame(who.map(w => ({ who: w, name: w, human: false })), { pieces, surprises }, rng), t = 0, turns = 0;
    const first = g.turn;
    while (g.phase !== 'over' && turns++ < 6000) { const r = act(g, botAction(g, rng), rng); g = r.game; t += secs(r.events); }
    if (g.phase !== 'over') throw new Error('never ends');
    wins[who[g.winner]] = (wins[who[g.winner]] ?? 0) + 1; seat[(g.winner - first + n) % n]++; times.push(t / 60); scores.push(soloScore(g, 0)); bumps.push(g.players.reduce((s, p) => s + p.bumps, 0));
  }
  times.sort((a, b) => a - b); scores.sort((a, b) => a - b);
  const q = (l: number[], f: number) => l[Math.floor(l.length * f)];
  console.log(`${pieces} pieces ${surprises ? 'surprises' : 'plain    '} ${n} players: ${q(times, 0.1).toFixed(1)} / ${q(times, 0.5).toFixed(1)} / ${q(times, 0.9).toFixed(1)} min · bumps ${(bumps.reduce((a, b) => a + b, 0) / N).toFixed(1)} · first player ${(seat[0] / N * 100).toFixed(0)}% · score ${q(scores, 0.25)}/${q(scores, 0.5)}/${q(scores, 0.75)}/${q(scores, 0.9)} · ${all.map(w => `${w} ${((wins[w] ?? 0) / N * 6 / n * 100).toFixed(0)}`).join(' ')}`);
}
