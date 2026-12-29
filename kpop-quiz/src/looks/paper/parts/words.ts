import type { HomeSection } from '../../../components/home/useHome';
import type { Category } from '../../../components/home/tiles';

const PICTURES = /(?:\p{Extended_Pictographic}|\u200d|\ufe0f|\u20e3)+ ?/gu;
/** Shared texts come with emoji and dashes for the classic pages; here the pictures do that job. */
export const plain = (s: string) => s.replace(PICTURES, '').replace(/ — (\p{L})/gu, (_, l: string) => `. ${l.toUpperCase()}`).trim();

/** On the signs in the street there is room for one word. */
const SIGN: Partial<Record<Category, string>> = { puzzle: 'Puzzles', create: 'Create' };
export const signOf = (s: HomeSection) => SIGN[s.id] ?? s.name;
/** Behind doors of their own; My Stuff and the Classroom lie open on the page. */
export const isRoom = (s: HomeSection) => s.id !== 'me' && s.id !== 'teacher';
