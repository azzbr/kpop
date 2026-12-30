import { describe, expect, it } from 'vitest';
import { createRng } from '../../games/engine/rng';
import { act, botAction, newGame } from '../games/ludoLogic';
import { showMs } from './ludoOnlineLogic';

describe('Ludo online', () => {
  it('waits as long as the table needs, and never forever', () => {
    expect(showMs([])).toBe(0);
    expect(showMs([{ t: 'hop', p: 0, k: 0, from: 3, to: 7 }])).toBe(620);
    const rng = createRng(4); let g = newGame((['cat', 'fox', 'frog', 'panda'] as const).map(who => ({ who, name: who, human: false })), { pieces: 2, surprises: true }, rng), sum = 0, n = 0;
    while (g.phase !== 'over' && n < 3000) { const r = act(g, botAction(g, rng), rng); const ms = showMs(r.events, true); expect(ms).toBeGreaterThan(0); expect(ms).toBeLessThan(6500); sum += ms; n++; g = r.game; }
    expect(sum / n).toBeLessThan(1600);
  });
  it('a game fits easily into a message', () => { const rng = createRng(1), g = newGame((['cat', 'fox', 'frog', 'panda'] as const).map(who => ({ who, name: 'Alexandria', human: true })), { pieces: 4, surprises: true }, rng); expect(JSON.stringify(g).length).toBeLessThan(2500); });
});
