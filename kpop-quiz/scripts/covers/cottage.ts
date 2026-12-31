// The little house on the cover of Tiny Town. Our own shape, written as distance functions.
import { any, ball, block, clamp, ring, rod, twin } from '../ludo/sculpt';
import type { Part, V } from '../ludo/sculpt';
import { blend } from '../ludo/places';
import { noise } from '../../src/components/games/ludo/three/hills';

const box = (lo: V, hi: V) => ({ lo, hi }), { abs, cos, floor, max, PI } = Math;
export const cottage: Part[] = [
  { f: any(block(0, 0.36, 0, 0.72, 0.46, 0.5, 0.03), (x, y, z) => max((abs(x) + (y - 0.8) * 1.05 - 0.7) * 0.7, abs(z) - 0.46, 0.75 - y)), color: '#fff3dd', rough: 0.6, grain: 0.6, ...box([-0.76, -0.12, -0.54], [0.76, 1.5, 0.54]), cell: 0.026 },
  { f: (x, y, z) => { const s = (abs(x) + (y - 0.82) * 1.05 - 0.84) * 0.69, row = (abs(x) * 0.72 - (y - 0.8) * 0.69) / 0.17, i = floor(row), tile = z / 0.17 + (((i % 2) + 2) % 2) * 0.5, lip = 0.024 * (row - i) + 0.014 * abs(cos(tile * PI)); return max(abs(s - 0.03) - 0.045 - lip, abs(z) - 0.62, 0.66 - y) * 0.8; }, color: '#ff6a4d', paint: (x, y, z) => blend('#e8452f', '#ff9068', clamp(noise(floor((abs(x) * 0.72 - (y - 0.8) * 0.69) / 0.17) * 5.1, floor(z / 0.17) * 3.3) * 1.1)), rough: 0.42, grain: 0.3, ...box([-1.06, 0.62, -0.66], [1.06, 1.78, 0.66]), cell: 0.022 },
  { f: any(block(0.4, 1.42, -0.14, 0.11, 0.34, 0.11, 0.015), block(0.4, 1.78, -0.14, 0.15, 0.045, 0.15, 0.015)), color: '#c9735a', rough: 0.8, grain: 1, ...box([0.22, 1.05, -0.32], [0.58, 1.85, 0.04]), cell: 0.02 },
  { f: any(block(0, 0.26, 0.5, 0.17, 0.3, 0.04, 0.02), rod([0, 0.54, 0.47], [0, 0.54, 0.54], 0.17)), color: '#3a9be8', rough: 0.25, ...box([-0.2, -0.06, 0.42], [0.2, 0.74, 0.58]), cell: 0.018 },
  { f: any(ball(0.1, 0.32, 0.555, 0.028), ring(0, 1.02, 0, 0, 0)), color: '#ffc64a', rough: 0.15, metal: 0.9, ...box([0.06, 0.28, 0.52], [0.14, 0.36, 0.6]), cell: 0.0095 },
  { f: any(twin(block(0.45, 0.42, 0.5, 0.13, 0.14, 0.02, 0.01)), rod([0, 1.03, 0.44], [0, 1.03, 0.475], 0.12), twin(block(0.725, 0.42, 0.02, 0.012, 0.14, 0.15, 0.005))), color: '#ffe08a', rough: 0.15, glow: 0.6, ...box([-0.76, 0.26, -0.16], [0.76, 1.18, 0.54]), cell: 0.0165 },
  { f: any(twin(any(block(0.45, 0.42, 0.52, 0.13, 0.012, 0.012), block(0.45, 0.42, 0.52, 0.012, 0.14, 0.012), block(0.45, 0.262, 0.54, 0.17, 0.022, 0.045, 0.01), block(0.45, 0.575, 0.52, 0.16, 0.018, 0.03, 0.008))), ring(0, 0, 0, 0, 0)), color: '#ffffff', rough: 0.35, ...box([-0.64, 0.22, 0.48], [0.64, 0.6, 0.6]), cell: 0.0125 },
  { f: any(...[-1, 1].flatMap(s => [0, 1, 2, 3].map(i => ball(s * (0.36 + i * 0.062), 0.315, 0.565, 0.036)))), color: '#ff5f9e', rough: 0.6, grain: 0.6, ...box([-0.6, 0.26, 0.5], [0.6, 0.37, 0.62]), cell: 0.014 },
  { f: any(block(0, 0.02, 0.68, 0.3, 0.07, 0.16, 0.02)), color: '#d9c3a2', rough: 0.8, grain: 1, ...box([-0.34, -0.08, 0.5], [0.34, 0.12, 0.88]), cell: 0.02 },
];
