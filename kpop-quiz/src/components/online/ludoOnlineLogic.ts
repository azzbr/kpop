// How long the table needs to show what happened (see play() in games/ludo/ludoShow.ts). The host waits
// that long before a computer goes on, so nobody falls behind.
import type { LudoEvent } from '../games/ludoLogic';

const MS: Record<LudoEvent['t'], number> = { roll: 1500, hop: 155, ride: 850, bump: 620, pop: 350, goodie: 500, spawn: 120, home: 600, again: 600, stuck: 900, turn: 300, win: 2400 };
/** Computers' turns are shown half as fast again. */
export function showMs(events: LudoEvent[], quick = false): number {
  const ms = events.reduce((n, e) => n + (e.t === 'hop' ? (e.from < 0 ? 420 : MS.hop * (e.to - e.from)) : MS[e.t]), 0);
  return Math.round(quick ? ms / 1.5 : ms);
}
