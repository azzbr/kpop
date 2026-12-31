// What the Friends Arena lobby shows and does, for a look that has a lobby of its own (Look.Arena).
// All of it is worked out in OnlineHub.tsx: a look only draws it, so the rules of a room are in one place.
import type { ComponentProps, ReactNode } from 'react';
import type { useReactions } from '../../online/useReactions';
import type { GameId, RoomPlayer, useRoom } from '../../online/useRoom';
import type { useClassroom } from '../../online/useClassroom';
import type ClubPanel from './ClubPanel';
import type GamePicker from './GamePicker';

export type HubScreen = 'menu' | 'join' | 'lobby';
export interface Hub {
  screen: HubScreen;
  show: (s: 'menu' | 'join') => void;
  /** Exit room, back to the menu, or back to the home page: whatever Back means here. */
  back: () => void;
  room: ReturnType<typeof useRoom>;
  /** She is in the room now (not still connecting). */
  inRoom: boolean;
  /** Connecting: creating a room or getting into one. */
  busy: boolean;
  /** Why the last try didn't work. */
  error: string;
  create: () => void;
  /** Resolves to a message when it didn't work. */
  join: (code: string) => Promise<string | null>;

  name: string;
  teacher: boolean;
  emoji: string;
  emojis: string[];
  setEmoji: (e: string) => void;
  /** The name box is open (nobody comes in without a name). */
  naming: boolean;
  editName: (on: boolean) => void;
  saveName: (t: string) => string | null;

  /** What this host may do with one player. */
  makeHost: (p: RoomPlayer) => void;
  remove: (p: RoomPlayer) => void;
  giveStar: (p: RoomPlayer) => void;

  club: ComponentProps<typeof ClubPanel>;
  games: ComponentProps<typeof GamePicker>;
  gameTitle: (id?: string) => string | undefined;
  /** A game that is still going on without her. */
  waitingFor: GameId | null;
  /** Points of tonight, by player. */
  session: Record<string, { pts: number; wins: number }>;
  reactions: ReturnType<typeof useReactions>;
  cls: ReturnType<typeof useClassroom>;
  /** The teacher's panel, or the Class Cup for everybody else (null without them). */
  classroom: ReactNode;
  /** Messages, knocks and invites on top of everything. */
  overlay: ReactNode;
}
