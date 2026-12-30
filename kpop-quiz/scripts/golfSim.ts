// Pocket Golf: the fewest hits a careful pretend player needs on every hole, next to its par.
//   npx tsx scripts/golfSim.ts
import { COURSES } from '../src/data/golfHoles';
import { fewestHits } from '../src/components/games/pocketGolfLogic';

for (const c of COURSES) for (const h of c.holes) { const t = Date.now(), n = fewestHits(h, 6); console.log(`${c.id} ${h.id} ${h.name.padEnd(20)} par ${h.par}  best ${n}  (${Date.now() - t} ms)`); }

// What a round is worth: a player who sees a good shot but doesn't hit it exactly.
import { aimLine, createRound, distances, holeOf, nextHole, shoot, step } from '../src/components/games/pocketGolfLogic';
const PLAYERS = { 'first tries': { looks: 7, turn: 0.2, force: 0.25 }, casual: { looks: 16, turn: 0.09, force: 0.14 }, good: { looks: 40, turn: 0.04, force: 0.07 }, expert: { looks: 120, turn: 0.012, force: 0.025 } };
const wobble = (n: number) => (Math.random() + Math.random() - 1) * n;
for (const [name, p] of Object.entries(PLAYERS)) for (const c of COURSES) {
  const scores: number[] = [];
  for (let g = 0; g < 40; g++) {
    const r = createRound(c.holes);
    while (r.phase !== 'over') {
      if (r.phase === 'done') { nextHole(r); continue; }
      const hole = holeOf(r), d = distances(hole);
      let best = { a: 0, v: 0.5, d: Infinity };
      for (let i = 0; i < p.looks; i++) {
        const a = Math.random() * Math.PI * 2, v = 0.2 + Math.random() * 0.8, line = aimLine(r, a, v, 40), e = line[line.length - 1] ?? r.ball;
        const far = (d[Math.floor(e.y)]?.[Math.floor(e.x)] ?? 99) + Math.hypot(e.x - hole.cup.x, e.y - hole.cup.y) * 0.3;
        if (far < best.d) best = { a, v, d: far };
      }
      shoot(r, best.a + wobble(p.turn), best.v * (1 + wobble(p.force)));
      while (r.phase === 'roll') step(r);
    }
    scores.push(r.points);
  }
  scores.sort((a, b) => a - b);
  console.log(`${name.padEnd(12)} ${c.id.padEnd(7)} low ${scores[4]}  middle ${scores[20]}  high ${scores[36]}`);
}
