// Plays every Gem Match level many times with pretend players, to set and check the moves.
//   npx tsx scripts/gemSim.ts [tries] [c|f|k]
// `casual` looks at 3 random moves and takes the best, `keen` at 8. A good number of moves lets
// casual win about two times in three at the first try.
import { createRng } from '../src/games/engine/rng';
import { GEM_LEVELS } from '../src/data/gemLevels';
import { allMoves } from '../src/components/games/gemMatchLogic';
import { countStep, isWon, pretendMove, questMove, startQuest, starsFor } from '../src/components/games/gemQuestLogic';

const TRIES = Number(process.argv[2] ?? 120);
const ONLY = process.argv[3]; // e.g. k = Key Castle
for (const level of GEM_LEVELS.filter(l => !ONLY || l.id.startsWith(ONLY))) {
  const need = (eyes: number) => Array.from({ length: TRIES }, (_, i) => {
    const rng = createRng(i * 7919 + eyes), q = startQuest(level, rng);
    q.moves = 90;
    while (!isWon(q) && q.moves > 0) for (const s of questMove(q, ...pretendMove(q, allMoves(q.board.grid), rng, eyes)) ?? []) countStep(q.goals, s);
    return 90 - q.moves;
  }).sort((a, b) => a - b);
  const casual = need(3), keen = need(8);
  const win = (l: number[], extra = 0) => Math.round((l.filter(n => n <= level.moves + extra).length / TRIES) * 100);
  const three = Math.round((keen.filter(n => n <= level.moves && starsFor(level, level.moves - n) === 3).length / TRIES) * 100);
  console.log(level.id.padEnd(4), `moves ${String(level.moves).padStart(2)}`, `| casual needs ${casual[Math.floor(TRIES / 2)]} (two in three: ${casual[Math.floor(TRIES * 0.66)]}), wins ${win(casual)}%, with help ${win(casual, 6)}%`.padEnd(72), `| keen wins ${win(keen)}%, 3 stars ${three}%`);
}
