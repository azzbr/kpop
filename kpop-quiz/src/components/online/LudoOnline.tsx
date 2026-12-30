// 🎲 Ludo online: everybody at their own device, round the same 3D table (components/games/ludo/).
// The host keeps the game: it throws the dice, plays for the computer animals and for anybody who
// takes too long or has left. A device only says what its player wants.
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { GameConfig, RoomApi } from '../../online/useRoom';
import { useHostGame } from '../../online/useHostGame';
import type { HostTools } from '../../online/useHostGame';
import { useArenaFinish } from '../../online/helloGate';
import LudoTable from '../games/ludo/LudoTable';
import type { Wanted } from '../games/ludo/LudoTable';
import { ANIMALS, animalName } from '../games/ludo/ludoSetup';
import { act, botAction, newGame, ranking, soloScore } from '../games/ludoLogic';
import type { Action, Game, LudoEvent, Seat } from '../games/ludoLogic';
import { showMs } from './ludoOnlineLogic';
import { FinalCard } from './RaceParts';
import { Waiting } from './ArenaParts';

/** So long somebody may think before the table plays for them. */
const PATIENCE = 25000;
interface State { n: number; game: Game; events: LudoEvent[]; seats: (string | null)[] }
type View = State;

export default function LudoOnline({ room, config }: { room: RoomApi; config?: GameConfig }) {
  const { finish, reward } = useArenaFinish(room);
  const here = useMemo(() => new Set(room.players.map(p => p.id)), [room.players]);

  const next = (t: HostTools<State>, s: State, a: Action): State => {
    const { game, events } = act(s.game, a, Math.random); if (!events.length) return s;
    const n = { ...s, n: s.n + 1, game, events }; plan(t, n); return n;
  };
  /** Computers play when the others have seen what happened; people get time to think. */
  const plan = (t: HostTools<State>, s: State) => {
    if (s.game.phase === 'over') { t.cancel('turn'); return; }
    const id = s.seats[s.game.turn], show = showMs(s.events, !id), gone = id !== null && !here.has(id);
    t.after('turn', show + (id && !gone ? PATIENCE : 480), () => { const c = t.get(); t.set(next(t, c, botAction(c.game, Math.random))); });
  };
  const { view, input, paused } = useHostGame<State, View>(room, 'ludo', {
    start: (ids, t) => {
      const people = ids.slice(0, 4), fill = config?.fill !== '0', count = fill ? 4 : Math.max(2, people.length), animals = [...ANIMALS].sort(() => Math.random() - 0.5);
      const seats = Array.from({ length: count }, (_, i): string | null => people[i] ?? null);
      const chairs: Seat[] = seats.map((id, i) => ({ who: animals[i], human: !!id, name: id ? (room.players.find(p => p.id === id)?.name ?? 'Player').slice(0, 10) : animalName(animals[i]) }));
      const s: State = { n: 0, events: [], seats, game: newGame(chairs, { pieces: config?.pieces === '4' ? 4 : 2, surprises: config?.surprises !== '0' }, Math.random) };
      plan(t, s); return s;
    },
    onInput: (s, from, m, t) => {
      if (m.n !== s.n || s.seats[s.game.turn] !== from) return;
      const a: Action | null = m.do === 'roll' ? { do: 'roll', value: 1 + Math.floor(Math.random() * 6) } : m.do === 'wish' ? { do: 'wish', value: Number(m.value) } : m.do === 'move' ? { do: 'move', piece: Number(m.piece) } : null;
      if (!a) return; const n = next(t, s, a); return n === s ? undefined : n;
    },
    onSkip: (s, t) => next(t, s, botAction(s.game, Math.random)),
    view: s => s,
  });

  const feed = useMemo(() => (view ? { n: view.n, events: view.events, game: view.game } : null), [view]);
  const [shown, setShown] = useState(-1);
  const over = !!view && view.game.phase === 'over' && shown >= view.n;
  const ranked = useMemo(() => (view && over ? ranking(view.game).map(p => view.seats[p]).filter((id): id is string => !!id) : null), [view, over]);
  useEffect(() => { if (ranked) finish(ranked); }, [ranked, finish]);
  const mine = useCallback((p: number) => !!view && view.seats[p] === room.myId, [view, room.myId]);
  const want = useCallback((a: Wanted) => { if (view) input({ n: view.n, ...a }); }, [view, input]);
  const note = useCallback((p: number) => (view && view.seats[p] === room.myId && view.game.phase === 'roll' && !view.game.tries ? 'Your turn!' : undefined), [view, room.myId]);

  if (!feed || !view) return <div className="arena-game arcade-bg min-h-screen-d text-white"><Waiting /></div>;
  const scores = Object.fromEntries(view.seats.flatMap((id, p) => (id ? [[id, soloScore(view.game, p)]] : [])));
  return (
    <div className="arcade-bg fixed inset-x-0 bottom-0 text-white" style={{ top: 'calc(56px + env(safe-area-inset-top))' }}>
      <LudoTable feed={feed} mine={mine} paused={paused} onAct={want} onShown={setShown} note={note} />
      {ranked && <FinalCard room={room} ranked={ranked.map(id => [id])} scores={scores} reward={reward} />}
    </div>
  );
}
