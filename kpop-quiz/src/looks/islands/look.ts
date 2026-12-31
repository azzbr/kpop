import { lazy } from 'react';
import type { Look } from '../types';

/** Her hero as an avatar: friends in a room get an avatar and a first name, nothing else, and see the same hero. */
export const ANIMALS = { cat: '🐱', fox: '🦊', rabbit: '🐰', bear: '🐻', dragon: '🐲', robot: '🤖' } as const;
const animal = () => { try { return ANIMALS[(JSON.parse(localStorage.getItem('isle_hero') ?? '') as { who: keyof typeof ANIMALS }).who] ?? ANIMALS.cat; } catch { return ANIMALS.cat; } };

const look: Look = {
  name: 'Two Worlds',
  tagline: 'Neon City and Sky Islands: two living 3D worlds, and a hero of your own',
  ready: false,
  themeColor: '#130d3a',
  swatch: ['#ff4f9f', '#130d3a', '#f6c662'],
  Welcome: lazy(() => import('./Welcome')),
  Home: lazy(() => import('./Home')),
  Arena: lazy(() => import('./arena/Arena')),
  avatar: animal,
  warm: () => import('./Home'),
  skin: () => import('./skin.css'),
};
export default look;
