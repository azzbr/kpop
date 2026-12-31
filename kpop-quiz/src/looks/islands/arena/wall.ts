// What the wall of games needs to know about each of them.
import type { CSSProperties } from 'react';
import type { ArenaGameInfo, ArenaGroup } from '../../../components/online/arenaGames';
import type { Hub } from '../../../components/online/hub';

/** One colour for each group of games. */
export const TONE: Record<ArenaGroup, string> = { party: '#ff4f9f', draw: '#4df0a0', brain: '#4fc3ff', duel: '#ffc247' };
export const toneOf = (g: ArenaGameInfo) => ({ '--c': TONE[g.group] }) as CSSProperties;
/** Why a game can't start with these players, or null. (On a big screen the host only watches: one more.) */
export const lacks = (g: ArenaGameInfo, { players, canStart }: Pick<Hub['games'], 'players' | 'canStart'>) => (canStart(g.id) ? null : players < g.min ? `Needs ${g.min}+` : players > g.max ? `Up to ${g.max}` : `Needs ${g.min + 1}+`);
