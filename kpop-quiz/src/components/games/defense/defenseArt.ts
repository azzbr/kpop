// Quiz Tower Defense's drawings: the four landscapes, towers, critters and the castle.
// 1 unit = one tile, painted into sprites (see art/kit.ts).
import { TAU, ball, box, circle, dark, down, face, light, oval, paintAt, poly, shadow, star } from '../art/kit';
import type { Ctx } from '../art/kit';
import type { EnemyKind, MapDef, TowerKind } from '../towerDefenseLogic';

export interface Theme { grass: [string, string]; edge: string; road: string; roadEdge: string; dots: string; tree: 'round' | 'autumn' | 'willow' | 'pine'; flowers: string[] }
export const THEMES: Record<MapDef['theme'], Theme> = {
  meadow: { grass: ['#8edb7c', '#82d171'], edge: '#5fb45c', road: '#f6dfae', roadEdge: '#d2a868', dots: '#e6c487', tree: 'round', flowers: ['#fff', '#ff8fa8', '#ffd43b'] },
  autumn: { grass: ['#e3cf76', '#d9c269'], edge: '#b5973f', road: '#f0c99a', roadEdge: '#bb8652', dots: '#dba972', tree: 'autumn', flowers: ['#ff922b', '#e8590c', '#fff3bf'] },
  creek: { grass: ['#8fe0b4', '#82d5a8'], edge: '#4fae86', road: '#7ecdf5', roadEdge: '#f4dfa8', dots: '#b9e7ff', tree: 'willow', flowers: ['#fff', '#b197fc', '#ffa8c5'] },
  snow: { grass: ['#f3f9ff', '#e6f1fc'], edge: '#b5cfe8', road: '#c9b8ea', roadEdge: '#9c87cc', dots: '#dccff5', tree: 'pine', flowers: ['#74c0fc', '#a5d8ff', '#ff8787'] },
};

export function tree(c: Ctx, kind: Theme['tree'], n: number) {
  shadow(c, 0.06, 0.42, 0.42, 0.14, 0.2);
  c.fillStyle = '#8a5a3a'; box(c, -0.08, 0.05, 0.16, 0.38, 0.05); c.fill();
  if (kind === 'pine') {
    for (let i = 0; i < 3; i++) { const y = 0.22 - i * 0.24, w = 0.42 - i * 0.09; c.fillStyle = ['#2f8f77', '#37a185', '#41b295'][i]; poly(c, [[-w, y], [0, y - 0.44], [w, y]]); c.fill(); c.fillStyle = '#fff'; poly(c, [[-w * 0.5, y - 0.22], [0, y - 0.44], [w * 0.5, y - 0.22], [w * 0.18, y - 0.17], [0, y - 0.23], [-w * 0.2, y - 0.16]]); c.fill(); }
    return;
  }
  const tones = kind === 'round' ? ['#3fae62', '#4cbf6b', '#37a259'] : kind === 'autumn' ? ['#f2843b', '#f7a541', '#e2603a'] : ['#35a583', '#4ab895', '#2d9a78'], t = tones[n % 3];
  for (const [x, y, r] of [[-0.2, -0.02, 0.24], [0.2, 0, 0.23], [0, -0.22, 0.29]] as const) { c.fillStyle = ball(c, x, y, r, t, 0); circle(c, x, y, r); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.28)'; oval(c, -0.1, -0.34, 0.1, 0.06, -0.5); c.fill();
  if (kind === 'willow') { c.strokeStyle = t; c.lineWidth = 0.055; c.lineCap = 'round'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 0.11, -0.02); c.quadraticCurveTo(i * 0.15, 0.16, i * 0.135, 0.3 - Math.abs(i) * 0.03); c.stroke(); } }
  if (kind === 'round' && n % 3 === 0) for (const [x, y] of [[-0.18, 0], [0.16, -0.05], [0.02, -0.28]]) { c.fillStyle = '#ff5d5d'; circle(c, x, y, 0.045); c.fill(); }
}
export function tuft(c: Ctx, th: Theme, n: number) {
  const col = th.flowers[n % th.flowers.length];
  if (n % 2) { c.strokeStyle = th.edge; c.lineWidth = 0.035; c.lineCap = 'round'; for (const k of [-0.07, 0, 0.07]) { c.beginPath(); c.moveTo(k, 0.06); c.lineTo(k * 1.8, -0.07); c.stroke(); } return; }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; c.fillStyle = col; circle(c, Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.042); c.fill(); } c.fillStyle = col === '#ffd43b' ? '#fff' : '#ffc93c'; circle(c, 0, 0, 0.035); c.fill();
}

// ── castle and burrow ──
export function castle(c: Ctx, hearts: number) {
  shadow(c, 0.05, 0.52, 0.86, 0.2, 0.26);
  const wall = '#ffe9c9', roof = '#ff6f7d';
  const tower = (x: number, w: number, top: number, cone: number) => {
    c.fillStyle = down(c, top, 0.5, '#fff6e4', wall, '#e9c795'); box(c, x - w / 2, top, w, 0.52 - top, 0.05); c.fill(); c.strokeStyle = '#a5733e'; c.lineWidth = 0.035; c.stroke();
    c.fillStyle = down(c, top - cone, top, light(roof, 0.35), roof, dark(roof, 0.15)); poly(c, [[x - w * 0.7, top + 0.02], [x, top - cone], [x + w * 0.7, top + 0.02]]); c.fill(); c.strokeStyle = '#a02c49'; c.stroke();
    c.strokeStyle = '#7a4b22'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(x, top - cone); c.lineTo(x, top - cone - 0.2); c.stroke(); c.fillStyle = '#4dabf7'; poly(c, [[x, top - cone - 0.2], [x + 0.2, top - cone - 0.13], [x, top - cone - 0.07]]); c.fill();
  };
  tower(-0.52, 0.34, -0.22, 0.42); tower(0.52, 0.34, -0.22, 0.42); tower(0, 0.46, -0.5, 0.5);
  c.fillStyle = down(c, -0.06, 0.52, '#fff6e4', wall); box(c, -0.5, -0.02, 1, 0.54, 0.03); c.fill(); c.strokeStyle = '#a5733e'; c.lineWidth = 0.035; c.stroke();
  for (let i = 0; i < 5; i++) { c.fillStyle = wall; box(c, -0.5 + i * 0.215, -0.13, 0.14, 0.15, 0.02); c.fill(); c.stroke(); }
  c.fillStyle = '#7a4b22'; c.beginPath(); c.moveTo(-0.17, 0.52); c.lineTo(-0.17, 0.24); c.arc(0, 0.24, 0.17, Math.PI, 0); c.lineTo(0.17, 0.52); c.fill(); c.fillStyle = '#ffd43b'; circle(c, 0.09, 0.36, 0.025); c.fill();
  // The middle tower has a face: it looks worried when few hearts are left.
  face(c, 0, -0.29, 0.17, { mood: hearts > 6 ? 'happy' : hearts > 3 ? 'open' : 'worried', cheeks: 'rgba(255,110,130,.5)' });
  for (const x of [-0.52, 0.52]) { c.fillStyle = '#5b3a7a'; c.beginPath(); c.arc(x, 0.02, 0.06, Math.PI, 0); c.lineTo(x + 0.06, 0.13); c.lineTo(x - 0.06, 0.13); c.fill(); }
}
export function burrow(c: Ctx, th: Theme) {
  c.fillStyle = ball(c, 0, 0, 0.8, th.edge, 0.1); oval(c, 0, 0, 0.78, 0.66); c.fill();
  c.fillStyle = dark(th.edge, 0.55); oval(c, 0, 0.08, 0.5, 0.42); c.fill(); c.fillStyle = '#2a1b2e'; oval(c, 0, 0.14, 0.42, 0.34); c.fill();
  c.fillStyle = th.flowers[1]; for (const a of [-2.7, -2.1, -1.2, -0.5]) { circle(c, Math.cos(a) * 0.66, Math.sin(a) * 0.56, 0.07); c.fill(); }
  for (const x of [-0.12, 0.12]) { c.fillStyle = '#fff'; oval(c, x, 0.1, 0.055, 0.07); c.fill(); c.fillStyle = '#2a1440'; circle(c, x, 0.12, 0.03); c.fill(); }
}

// ── towers: a base that stands still and a top that turns or bobs ──
export function towerBase(c: Ctx, kind: TowerKind, level: number) {
  shadow(c, 0.05, 0.36, 0.42, 0.15, 0.28);
  const ink = '#3a2440'; c.lineWidth = 0.035; c.strokeStyle = ink; c.lineJoin = 'round';
  c.fillStyle = down(c, 0.14, 0.44, '#e3e6f2', '#aab1ca'); c.beginPath(); c.ellipse(0, 0.32, 0.41, 0.15, 0, 0, Math.PI); c.lineTo(-0.41, 0.2); c.ellipse(0, 0.2, 0.41, 0.15, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#f2f4fb'; oval(c, 0, 0.2, 0.41, 0.15); c.fill(); c.stroke();
  if (kind === 'archer') {
    c.fillStyle = down(c, -0.3, 0.2, '#d99a5b', '#a8683a'); c.beginPath(); c.moveTo(-0.24, 0.2); c.lineTo(-0.28, -0.2); c.lineTo(0.28, -0.2); c.lineTo(0.24, 0.2); c.quadraticCurveTo(0, 0.3, -0.24, 0.2); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(80,40,20,.4)'; for (const x of [-0.12, 0.02, 0.14]) { c.beginPath(); c.moveTo(x, -0.18); c.lineTo(x * 0.9, 0.22); c.stroke(); }
    c.strokeStyle = ink; c.fillStyle = level > 1 ? '#ffb020' : '#c98549'; oval(c, 0, -0.21, 0.35, 0.13); c.fill(); c.stroke(); c.fillStyle = '#f1c287'; oval(c, 0, -0.24, 0.27, 0.09); c.fill();
  } else if (kind === 'bubble') {
    c.fillStyle = down(c, -0.3, 0.24, '#ffc2dc', '#f0569c'); box(c, -0.27, -0.16, 0.54, 0.42, 0.14); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.55)'; box(c, -0.2, -0.08, 0.1, 0.24, 0.05); c.fill(); for (const [x, y, r] of [[0.06, 0.06, 0.05], [0.14, -0.04, 0.035], [0, -0.04, 0.03]]) { c.strokeStyle = '#fff'; c.lineWidth = 0.02; circle(c, x, y, r); c.stroke(); }
    if (level > 1) { c.fillStyle = '#ffd43b'; c.strokeStyle = ink; c.lineWidth = 0.03; box(c, -0.29, 0.15, 0.58, 0.07, 0.03); c.fill(); c.stroke(); }
  } else if (kind === 'freeze') {
    c.fillStyle = down(c, -0.1, 0.26, '#ffffff', '#a9dcff'); c.beginPath(); c.moveTo(-0.3, 0.2); c.quadraticCurveTo(-0.28, -0.12, 0, -0.14); c.quadraticCurveTo(0.28, -0.12, 0.3, 0.2); c.quadraticCurveTo(0, 0.32, -0.3, 0.2); c.fill(); c.stroke();
    c.fillStyle = '#fff'; for (const x of [-0.2, 0, 0.2]) { c.beginPath(); c.moveTo(x - 0.05, 0.13); c.lineTo(x, 0.28); c.lineTo(x + 0.05, 0.13); c.fill(); }
    if (level > 1) for (const s of [-1, 1]) { c.fillStyle = '#7cc8ff'; poly(c, [[s * 0.3, 0.2], [s * 0.42, -0.06], [s * 0.2, 0.08]]); c.fill(); c.stroke(); }
  } else {
    for (let i = 0; i < 3; i++) { const y = 0.14 - i * 0.14, w = 0.27 - i * 0.04; c.fillStyle = down(c, y - 0.1, y + 0.1, '#d6c6ff', '#7c55e6'); oval(c, 0, y, w, 0.1); c.fill(); c.stroke(); }
    if (level > 1) for (const s of [-1, 1]) { c.strokeStyle = '#ffd43b'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(s * 0.26, 0.2); c.quadraticCurveTo(s * 0.42, -0.05, s * 0.2, -0.26); c.stroke(); }
  }
  for (let i = 0; i < level; i++) { const x = (i - (level - 1) / 2) * 0.2; c.fillStyle = '#ffd43b'; c.strokeStyle = '#8a4b00'; c.lineWidth = 0.05; star(c, x, 0.36, 0.1, 0.05); c.stroke(); c.fill(); }
}
/** Looks to the right; the scene turns it towards the critters (archer and bubble) or lets it bob. */
export function towerTop(c: Ctx, kind: TowerKind, level: number) {
  const ink = '#3a2440'; c.lineWidth = 0.035; c.strokeStyle = ink; c.lineJoin = 'round'; c.lineCap = 'round';
  if (kind === 'archer') {
    const g = 0.2 + level * 0.03; c.strokeStyle = ink; c.lineWidth = 0.11; c.beginPath(); c.arc(-0.06, 0, g, -1.15, 1.15); c.stroke(); c.strokeStyle = level > 2 ? '#ffd43b' : '#8b4f2b'; c.lineWidth = 0.065; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(-0.06 + Math.cos(1.15) * g, -Math.sin(1.15) * g); c.lineTo(-0.16, 0); c.lineTo(-0.06 + Math.cos(1.15) * g, Math.sin(1.15) * g); c.stroke();
    c.save(); c.translate(-0.05, 0); arrow(c); c.restore();
  } else if (kind === 'bubble') {
    c.fillStyle = down(c, -0.15, 0.15, '#ffd0e4', '#ff7fb5', '#d83f86'); box(c, -0.18, -0.13, 0.4, 0.26, 0.12); c.fill(); c.stroke();
    c.fillStyle = level > 2 ? '#ffd43b' : '#fff'; box(c, 0.16, -0.17, 0.12, 0.34, 0.06); c.fill(); c.stroke(); c.fillStyle = '#7c2150'; oval(c, 0.25, 0, 0.03, 0.11); c.fill();
  } else if (kind === 'freeze') {
    const h = 0.34 + level * 0.04; c.fillStyle = down(c, -h, h * 0.5, '#f4fcff', '#8fd6ff', '#3fa4ee'); poly(c, [[0, -h], [0.17, -h * 0.3], [0.13, h * 0.42], [-0.13, h * 0.42], [-0.17, -h * 0.3]]); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; poly(c, [[-0.02, -h * 0.82], [-0.02, h * 0.3], [-0.1, h * 0.3], [-0.12, -h * 0.28]]); c.fill();
    face(c, 0.02, 0, 0.13, { mood: 'happy', cheeks: 'rgba(255,130,170,.5)' });
  } else {
    const r = 0.15 + level * 0.015; const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.2); g.addColorStop(0, 'rgba(214,190,255,.95)'); g.addColorStop(1, 'rgba(160,120,255,0)'); c.fillStyle = g; circle(c, 0, 0, r * 2.2); c.fill();
    c.fillStyle = ball(c, 0, 0, r, '#a87bff', 0.8); circle(c, 0, 0, r); c.fill(); c.stroke(); c.fillStyle = '#fff176'; c.strokeStyle = '#8a4b00'; c.lineWidth = 0.02; poly(c, [[0.03, -0.11], [-0.07, 0.02], [-0.005, 0.02], [-0.03, 0.11], [0.07, -0.025], [0.005, -0.025]]); c.fill(); c.stroke();
  }
}
export function arrow(c: Ctx) {
  c.strokeStyle = '#6b3d1e'; c.lineWidth = 0.05; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.16, 0); c.lineTo(0.2, 0); c.stroke();
  c.fillStyle = '#e9edf7'; c.strokeStyle = '#3a2440'; c.lineWidth = 0.02; poly(c, [[0.32, 0], [0.18, -0.07], [0.18, 0.07]]); c.fill(); c.stroke();
  c.fillStyle = '#ff6b6b'; poly(c, [[-0.2, 0], [-0.25, -0.07], [-0.12, -0.02]]); c.fill(); poly(c, [[-0.2, 0], [-0.25, 0.07], [-0.12, 0.02]]); c.fill();
}

// ── critters: they look to the right, about 1 unit wide ──
export function critter(c: Ctx, kind: EnemyKind, step: number, mood: 'happy' | 'worried' | 'dizzy' = 'happy') {
  const ink = '#33203f'; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = 0.05;
  if (kind !== 'balloon') shadow(c, 0, 0.4, 0.38, 0.1, 0.24);
  const foot = Math.sin(step * TAU) * 0.07;
  if (kind === 'slug') { // a snail
    const s = 1 + Math.sin(step * TAU) * 0.05;
    c.fillStyle = down(c, 0, 0.42, '#c9e98a', '#8fbf4d'); c.beginPath(); c.moveTo(-0.46 * s, 0.4); c.quadraticCurveTo(-0.2, 0.16, 0.14, 0.24); c.quadraticCurveTo(0.2, -0.08, 0.38, -0.08); c.quadraticCurveTo(0.56, 0, 0.48 * s, 0.4); c.closePath(); c.fill(); c.stroke();
    for (const x of [0.3, 0.46]) { c.beginPath(); c.moveTo(x, -0.06); c.lineTo(x + 0.04, -0.24); c.stroke(); c.fillStyle = '#c9e98a'; circle(c, x + 0.04, -0.26, 0.05); c.fill(); c.stroke(); }
    c.fillStyle = ball(c, -0.1, 0.02, 0.32, '#ff9f5a'); circle(c, -0.1, 0.02, 0.3); c.fill(); c.stroke(); c.strokeStyle = '#b4532a'; c.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.33, r = 0.25 - i * 0.0062; c.lineTo(-0.1 + Math.cos(a) * r, 0.02 + Math.sin(a) * r); } c.stroke();
    face(c, 0.39, 0.1, 0.14, { mood, look: [0.8, 0] });
  } else if (kind === 'ladybird') {
    for (const x of [-0.22, 0, 0.2]) { c.beginPath(); c.moveTo(x, 0.22); c.lineTo(x + (x ? foot : -foot), 0.4); c.stroke(); }
    c.fillStyle = '#3b2a4d'; circle(c, 0.32, 0.06, 0.2); c.fill(); for (const x of [0.3, 0.42]) { c.beginPath(); c.moveTo(x, -0.1); c.quadraticCurveTo(x + 0.04, -0.24, x + 0.12, -0.26); c.stroke(); }
    c.fillStyle = ball(c, -0.06, 0.02, 0.36, '#ff4f5e'); c.beginPath(); c.arc(-0.06, 0.16, 0.36, Math.PI, 0); c.quadraticCurveTo(-0.06, 0.34, -0.42, 0.16); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-0.06, -0.2); c.quadraticCurveTo(-0.02, 0, -0.06, 0.25); c.stroke(); c.fillStyle = ink; for (const [x, y, r] of [[-0.24, 0.02, 0.06], [0.1, 0.02, 0.06], [-0.22, 0.17, 0.045], [0.12, 0.17, 0.045]]) { circle(c, x, y, r); c.fill(); }
    face(c, 0.36, 0.06, 0.14, { mood, look: [0.8, 0], ink: '#1b1026' });
  } else if (kind === 'balloon') {
    c.save(); c.rotate(Math.sin(step * TAU) * 0.08); c.strokeStyle = 'rgba(51,32,63,.6)'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(0, 0.24); c.quadraticCurveTo(-0.08, 0.36, 0.02, 0.5); c.stroke();
    c.strokeStyle = ink; c.lineWidth = 0.045; c.fillStyle = ball(c, 0, -0.12, 0.38, '#5cb8ff', 0.6); c.beginPath(); c.ellipse(0, -0.12, 0.33, 0.38, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#5cb8ff'; poly(c, [[-0.06, 0.3], [0, 0.23], [0.06, 0.3]]); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; oval(c, -0.14, -0.3, 0.07, 0.11, 0.4); c.fill(); face(c, 0.05, -0.1, 0.2, { mood, look: [0.8, 0], cheeks: 'rgba(255,120,160,.55)' }); c.restore();
  } else if (kind === 'duck') {
    c.strokeStyle = '#ff922b'; c.lineWidth = 0.07; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.08 - 0.02, 0.28); c.lineTo(s * 0.08 - 0.02 + s * foot, 0.41); c.lineTo(s * 0.08 + 0.08 + s * foot, 0.41); c.stroke(); }
    c.strokeStyle = ink; c.lineWidth = 0.05; c.fillStyle = ball(c, -0.08, 0.1, 0.36, '#ffe066'); c.beginPath(); c.moveTo(-0.5, -0.04); c.quadraticCurveTo(-0.44, 0.34, -0.04, 0.34); c.quadraticCurveTo(0.32, 0.32, 0.28, 0.04); c.quadraticCurveTo(-0.1, -0.12, -0.5, -0.04); c.fill(); c.stroke();
    c.fillStyle = '#ffd43b'; c.beginPath(); c.moveTo(-0.26, 0.08); c.quadraticCurveTo(-0.14, 0.28, 0.08, 0.12); c.quadraticCurveTo(-0.06, 0, -0.26, 0.08); c.fill(); c.stroke();
    c.fillStyle = '#ff922b'; c.beginPath(); c.moveTo(0.36, -0.2); c.quadraticCurveTo(0.6, -0.2, 0.58, -0.12); c.quadraticCurveTo(0.5, -0.04, 0.34, -0.08); c.fill(); c.stroke();
    c.fillStyle = ball(c, 0.2, -0.18, 0.24, '#ffe066'); circle(c, 0.2, -0.18, 0.23); c.fill(); c.stroke();
    c.fillStyle = '#fff'; circle(c, 0.28, -0.22, 0.075); c.fill(); c.fillStyle = ink; circle(c, 0.3, -0.21, 0.045); c.fill(); c.strokeStyle = '#e8a600'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(0.16, -0.4); c.quadraticCurveTo(0.1, -0.5, 0.2, -0.5); c.stroke();
    if (mood === 'dizzy') { c.strokeStyle = ink; c.beginPath(); c.moveTo(0.22, -0.28); c.lineTo(0.34, -0.16); c.moveTo(0.34, -0.28); c.lineTo(0.22, -0.16); c.stroke(); }
  } else { // the big turtle, with a crown
    c.fillStyle = '#8bd17c'; for (const x of [-0.26, 0.14]) { box(c, x - 0.07 + (x > 0 ? foot : -foot), 0.18, 0.17, 0.24, 0.07); c.fill(); c.stroke(); }
    c.beginPath(); c.moveTo(-0.44, 0.18); c.lineTo(-0.56, 0.24); c.lineTo(-0.42, 0.26); c.fill(); c.stroke();
    c.fillStyle = ball(c, 0.42, -0.04, 0.2, '#9be08b'); circle(c, 0.42, -0.02, 0.19); c.fill(); c.stroke();
    c.fillStyle = ball(c, -0.06, 0, 0.46, '#2fae8a'); c.beginPath(); c.arc(-0.06, 0.2, 0.42, Math.PI, 0); c.quadraticCurveTo(-0.06, 0.36, -0.48, 0.2); c.fill(); c.stroke();
    c.fillStyle = '#ffd76b'; for (const [x, y, r] of [[-0.06, -0.02, 0.13], [-0.3, 0.1, 0.08], [0.18, 0.1, 0.08]]) { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos((i / 6) * TAU) * r, y + Math.sin((i / 6) * TAU) * r * 0.85); c.closePath(); c.fill(); c.stroke(); }
    face(c, 0.46, -0.04, 0.14, { mood, look: [0.7, 0] });
    paintAt(c, 0.4, -0.2, () => { c.fillStyle = '#ffd43b'; poly(c, [[-0.12, 0.03], [-0.14, -0.13], [-0.06, -0.06], [0, -0.17], [0.06, -0.06], [0.14, -0.13], [0.12, 0.03]]); c.fill(); c.stroke(); });
  }
}
