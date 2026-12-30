import { lazy } from 'react';
import type { Look } from '../types';

const look: Look = {
  name: 'Islands',
  tagline: 'A living 3D sea with an island for every kind of game',
  ready: false,
  themeColor: '#0c93c9',
  swatch: ['#0c93c9', '#ffc531', '#ff5b4d'],
  Welcome: lazy(() => import('./Welcome')),
  Home: lazy(() => import('./Home')),
  warm: () => import('./Home'),
  skin: () => import('./skin.css'),
};
export default look;
