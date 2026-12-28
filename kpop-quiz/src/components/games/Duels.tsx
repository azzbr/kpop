// 🤼 Duels (screen duels): the three games for two players on one device, behind one tile.
import { useState } from 'react';
import GameMenu from '../ui/GameMenu';
import type { MenuRoom } from '../ui/GameMenu';
import ReactionDuel from '../ReactionDuel';
import TriviaBattle from '../TriviaBattle';
import TugOfWar from '../TugOfWar';

type Room = 'tug' | 'reaction' | 'buzzer';
const ROOMS: MenuRoom<Room>[] = [
  { id: 'tug', icon: '🪢', title: 'Tug-of-War', text: 'Tap like crazy to pull the rope to your side. Best of 3!', colour: 'from-amber-500/40 to-pink-600/40', scoreKey: 'tug_of_war', best: n => `${n} pulls` },
  { id: 'reaction', icon: '👆', title: 'Reaction Duel', text: 'Tap first when it turns green. Watch out for decoys!', colour: 'from-emerald-500/40 to-teal-600/40', scoreKey: 'reaction_duel', best: n => `${n} points` },
  { id: 'buzzer', icon: '🛎️', title: 'Buzzer Battle', text: 'Race to tap the right answer, from any quiz topic.', colour: 'from-sky-500/40 to-indigo-600/40', scoreKey: 'trivia_battle', best: n => `${n} points` },
];

export default function Duels() {
  const [room, setRoom] = useState<Room | null>(null);
  const back = () => setRoom(null);
  if (room === 'tug') return <TugOfWar onBack={back} />;
  if (room === 'reaction') return <ReactionDuel onBack={back} />;
  if (room === 'buzzer') return <TriviaBattle onBack={back} />;
  return <GameMenu title="Duels" icon="🤼" intro="Two players, one screen. Sit face to face!" rooms={ROOMS} onPick={setRoom} />;
}
