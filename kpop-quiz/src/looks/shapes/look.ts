import { lazy } from 'react';
import type { Look } from '../types';

const look: Look = {
  name: 'Big Shapes',
  tagline: 'Bold blocks, big letters and bright colours',
  ready: true,
  themeColor: '#ffffff',
  swatch: ['#2743e3', '#ffd400', '#ff5a1f'],
  Welcome: lazy(() => import('./Welcome')),
  Home: lazy(() => import('./Home')),
  warm: () => import('./Home'),
  skin: () => import('./skin.css'),
};
export default look;
