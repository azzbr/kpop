import { lazy } from 'react';
import type { Look } from '../types';

const look: Look = {
  name: 'Two Worlds',
  tagline: 'Neon City and Sky Islands: two living 3D worlds, and a hero of your own',
  ready: false,
  themeColor: '#130d3a',
  swatch: ['#ff4f9f', '#130d3a', '#f6c662'],
  Welcome: lazy(() => import('./Welcome')),
  Home: lazy(() => import('./Home')),
  warm: () => import('./Home'),
  skin: () => import('./skin.css'),
};
export default look;
