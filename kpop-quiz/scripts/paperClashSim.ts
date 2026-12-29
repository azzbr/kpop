import { playNew, stats } from '../src/components/games/paperClashSim';

const N = Number(process.argv[2] ?? 200);
for (const diff of ['easy', 'normal', 'hard'] as const) {
  const t0 = Date.now();
  const x = stats(Array.from({ length: N }, (_, i) => playNew(1000 + i, diff)));
  console.log(`${diff.padEnd(6)} median ${x.median.toFixed(2)}%  p90 ${x.p90.toFixed(2)}%  ≥10%: ${(x.over10 * 100).toFixed(0)}%  (${Date.now() - t0} ms)`);
}
