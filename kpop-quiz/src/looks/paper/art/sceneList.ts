import { arcade, create, quiz } from './scenesArcade';
import { puzzle } from './scenesPuzzle';
import { me, party, teacher } from './scenesTown';

export const SCENE_IDS = [arcade, puzzle, quiz, party, create, me, teacher].flatMap(o => Object.keys(o));
/** Is there a picture for this game? A new game needs one (scenes.test.ts checks). */
export const hasScene = (id: string) => SCENE_IDS.includes(id);
