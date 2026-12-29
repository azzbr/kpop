// One picture for every game and room, by its id.
import type { GameState } from '../../../store';
import { ARCADE } from './picturesArcade';
import { MORE } from './picturesMore';
import { PUZZLE } from './picturesPuzzle';
import { N, face, lamp, sky, star } from './draw';

export const PICTURES: Partial<Record<GameState, string>> = { ...ARCADE, ...PUZZLE, ...MORE };
/** A game that joins the market before its picture is drawn still gets a friendly stall. */
export const ANY_PICTURE = sky(N.dusk) + lamp(120, 86, 80) + star(120, 90, 3, N.lamp, '#8a4a12') + face(120, 90, 1.6, '#5a2a12');
