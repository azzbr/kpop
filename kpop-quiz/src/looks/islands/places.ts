// The islands on the page: which section of the games lives where, and in which colour.
import type { Category } from '../../components/home/tiles';
import type { Isle } from './three/view';

export interface Place { isle: Isle; name: string; line: string; color: string; deep: string; note: number }
export const PLACES: Record<Category, Place> = {
  arcade: { isle: 'arcade', name: 'Arcade Harbour', line: 'Quick hands, big scores', color: '#f0552e', deep: '#a8300f', note: 392 },
  puzzle: { isle: 'puzzle', name: 'Puzzle Peak', line: 'Think it through', color: '#2f78ee', deep: '#1a4fb4', note: 440 },
  quiz: { isle: 'quiz', name: 'Quiz Observatory', line: 'How much do you know?', color: '#7b5cff', deep: '#4c2fd0', note: 494 },
  party: { isle: 'party', name: 'Party Square', line: 'Together, here or online', color: '#e93a86', deep: '#ae1c5c', note: 587 },
  create: { isle: 'create', name: 'Studio Grove', line: 'Make something of your own', color: '#14964a', deep: '#0a6630', note: 659 },
  me: { isle: 'me', name: 'My House', line: 'Your pet, your prizes, your plans', color: '#d97200', deep: '#9c4d00', note: 784 },
  teacher: { isle: 'quiz', name: 'Classroom', line: 'Teacher tools', color: '#e0532f', deep: '#a5300f', note: 523 },
};
export const ORDER: Category[] = ['arcade', 'puzzle', 'quiz', 'party', 'create', 'me'];
/** "Friends Arena — Online" is too long for a card. */
export const short = (t: string) => t.replace(/ — .*/, '');
/** A tone for each of the six heroes. */
export const NOTES = [392, 440, 494, 587, 659, 784];
/** A small picture of a whole world. */
export const thumbOf = (world: string) => `/models/islands/pictures/${world}.webp`;
