// The picture of a game or a room: always decoration, the name next to it says what it is.
import type { GameState } from '../../../store';
import { arcade, create, quiz } from './scenesArcade';
import { puzzle } from './scenesPuzzle';
import { me, party, teacher } from './scenesTown';
import { hasScene } from './sceneList';

export default function Scene({ id }: { id: GameState }) {
  const art = arcade[id] ?? puzzle[id] ?? quiz[id] ?? party[id] ?? create[id] ?? me[id] ?? teacher[id];
  return (
    <svg viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className="pt-scene" data-scene={hasScene(id) ? id : 'none'}>
      {art ?? <path d="M0 0h240v150H0z" fill="#ffc83d" />}
    </svg>
  );
}
