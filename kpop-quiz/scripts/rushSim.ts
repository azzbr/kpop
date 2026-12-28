// How far pretend players get in Rush Runner 3D, to set stars, xpScale and the daily target.
//   npx tsx scripts/rushSim.ts
import { TICK_HZ, createRush, pilot, scoreOf, stepRush } from '../src/components/games/rushLogic';

const RUNS = 200, CAP_S = 300;
for (const care of [0.6, 0.75, 0.85, 0.92, 0.96, 0.985]) {
  const rounds = Array.from({ length: RUNS }, (_, seed) => {
    const w = createRush(seed + 1), seen = new Map<number, boolean>();
    while (!w.over && w.tick < CAP_S * TICK_HZ) { pilot(w, care, seen); stepRush(w); }
    return { score: scoreOf(w), seconds: w.tick / TICK_HZ, coins: w.coins };
  }).sort((a, b) => a.score - b.score);
  const at = (p: number) => rounds[Math.floor((RUNS - 1) * p)];
  console.log(`notices ${Math.round(care * 100)}% of rows: score ${at(0.1).score} / ${at(0.5).score} / ${at(0.9).score} · ${Math.round(at(0.5).seconds)} s · ${at(0.5).coins} coins`);
}
