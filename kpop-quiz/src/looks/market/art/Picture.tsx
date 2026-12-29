import type { GameState } from '../../../store';
import { ANY_PICTURE, PICTURES } from './pictures';

/** The drawing on a stall. The game's name is written on the stall itself, so the drawing is decoration. */
export default function Picture({ id }: { id: GameState }) {
  return <svg aria-hidden viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice" className="nm-picture" dangerouslySetInnerHTML={{ __html: PICTURES[id] ?? ANY_PICTURE }} />;
}
