import { lazy } from 'react';
import type { Look } from '../types';

const look: Look = {
  name: 'Night Market',
  tagline: 'Lanterns, striped awnings and a stall for every game',
  ready: false,
  themeColor: '#12143a',
  swatch: ['#12143a', '#ffc56b', '#e5484d'],
  Welcome: lazy(() => import('./Welcome')),
  Home: lazy(() => import('./Home')),
  skin: () => import('./skin.css'),
};
export default look;
