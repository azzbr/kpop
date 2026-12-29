import { lazy } from 'react';
import type { Look } from '../types';

const look: Look = {
  name: 'Paper Town',
  tagline: 'Cut paper, soft shadows and a sunny little town',
  ready: true,
  themeColor: '#bfe6ec',
  swatch: ['#bfe6ec', '#ffc83d', '#ee6a4d'],
  Welcome: lazy(() => import('./Welcome')),
  Home: lazy(() => import('./Home')),
  warm: () => import('./Home'),
  skin: () => import('./skin.css'),
};
export default look;
