// Stall pictures, 240 × 150: the puzzle lane.
import type { GameState } from '../../../store';
import { N, at, ball, box, cut, dot, face, fill, gem, glyph, lamp, line, oval, sky, slab, spark, star, stars } from './draw';
import type { GemName } from './draw';

/** Letter tile. */
const tile = (x: number, y: number, s: number, t: string, c: string, ink = '#fff', turn = 0) => at(x, y, box(-s / 2, -s / 2 + 3, s, s, 'rgba(11,12,43,.45)', s * 0.17) + box(-s / 2, -s / 2, s, s, c, s * 0.17) + (t ? glyph(0, 0, s * 0.62, t, ink) : ''), 1, turn);
const cube = (x: number, y: number, s: number, c: string, light: string) => box(x, y, s, s, c, 4) + fill(`M${x + 3} ${y + 3}h${s - 6}l-4 5H${x + 7}v${s - 14}l-4 4z`, light, 'opacity=".75"');
const pencil = (x: number, y: number, turn: number, s = 1) => at(x, y, box(-6, -58, 12, 46, '#ffb74d') + box(-2, -58, 4, 46, '#ffd68f') + box(-6, -66, 12, 9, N.pink, 3) + fill('M-6-12H6L0 4z', '#ffe9c9') + fill('M-2.400-2h4.800L0 4z', N.ink), s, turn);

const bitmap = (x: number, y: number, s: number, rows: string[], colours: Record<string, string>, blank: string) => rows.map((row, r) => [...row].map((k, c) => box(+(x + c * s).toFixed(1), +(y + r * s).toFixed(1), s - 1.6, s - 1.6, colours[k] ?? blank, 1.5)).join('')).join('');

const isle = (x: number, y: number, n: number, r = 17) => oval(x, y + 5, r + 6, r + 1, '#0f3a66') + ball(x, y, r, '#ffe2a0', '#8a5a2a') + oval(x, y + r - 5, r - 6, 3, '#e8b86a') + glyph(x, y, 19, n, '#5a2a12');
const bridge = (x1: number, y1: number, x2: number, y2: number, two = false) => {
  const flat = y1 === y2, o = two ? 5 : 0;
  return (two ? [-o, o] : [0]).map(d => line(flat ? `M${x1} ${y1 + d}H${x2}` : `M${x1 + d} ${y1}V${y2}`, '#6b3a1c', 8) + line(flat ? `M${x1} ${y1 + d}H${x2}` : `M${x1 + d} ${y1}V${y2}`, '#d99a5c', 4.6, 'stroke-dasharray="3 6"')).join('');
};
const lightbulb = (x: number, y: number, s = 1) => at(x, y, lamp(0, 0, 32) + dot(0, -2, 10, '#fff3c4') + dot(0, -2, 10, 'none', 'stroke="#e8912c" stroke-width="3"') + box(-5, 7, 10, 6, '#8893c9', 2), s);

const GEM_ROWS: GemName[][] = [['ruby', 'sapphire', 'topaz', 'emerald', 'amethyst'], ['amber', 'topaz', 'sapphire', 'sapphire', 'sapphire'], ['emerald', 'amethyst', 'ruby', 'topaz', 'amber']];

export const PUZZLE: Partial<Record<GameState, string>> = {
  word_guess: sky('#26356f') + lamp(120, 80, 110, 'opacity=".4"')
    + [...'STALL'].map((t, i) => tile(40 + i * 40, 50, 33, t, i === 1 ? '#d99a1f' : '#4b518c')).join('') + [...'LIGHT'].map((t, i) => tile(40 + i * 40, 88, 33, t, i ? '#249a6f' : '#4b518c')).join('') + [...'NIGHT'].map((t, i) => tile(40 + i * 40, 126, 33, t, '#2fbf8b')).join('') + spark(214, 108, 1) + spark(26, 142, 0.7),

  game_2048: sky('#5a3a2f') + slab(18, 32, 204, 128, '#8a5a44', '#4a2a22', 12, 5)
    + [['2', 0, 0, '#fff1cf', '#5a2a12'], ['4', 1, 0, '#ffe2a0', '#5a2a12'], ['', 2, 0, '#a87258', ''], ['16', 3, 0, '#ff9f56', '#4a1408'], ['8', 0, 1, '#ffc56b', '#5a2a12'], ['', 1, 1, '#a87258', ''], ['32', 2, 1, '#ff7a55', '#3a0c08'], ['64', 3, 1, '#e5484d', '#fff']].map(([t, c, r, col, ink]) => tile(47 + (c as number) * 48.500, 61 + (r as number) * 48.500, 42, t as string, col as string, ink as string)).join('')
    + line('M82 110h20M86 100h12M86 120h12', '#fff', 4, 'opacity=".55"') + spark(214, 88, 1) + spark(172, 90, 0.7),

  block_blast: sky('#1f2a66') + box(48, 26, 144, 130, '#141c4e', 6) + `<g fill="#28357c">${Array.from({ length: 48 }, (_, i) => `<rect x="${51 + (i % 8) * 17.500}" y="${30 + Math.floor(i / 8) * 20}" width="15" height="17" rx="3"/>`).join('')}</g>`
    + box(44, 126, 152, 22, N.glow, 6, 'opacity=".55"') + Array.from({ length: 8 }, (_, i) => cube(51 + i * 17.500, 128, 16, ['#ff6b81', '#ffb74d', '#4ee391', '#5bb4ff'][i % 4], '#fff')).join('')
    + [[0, 0], [1, 0], [1, 1]].map(([c, r]) => cube(51 + c * 17.500, 108 - r * 20, 16, '#c98aff', '#ecd2ff')).join('') + [[6, 0], [7, 0], [7, 1], [7, 2]].map(([c, r]) => cube(51 + c * 17.500, 108 - r * 20, 16, '#5fe0b5', '#d3ffee')).join('')
    + at(118, 70, box(-30, -29, 20, 20, 'rgba(11,12,43,.4)', 4) + cube(-32, -34, 22, '#ffc56b', '#fff1cf') + cube(-9, -34, 22, '#ffc56b', '#fff1cf') + cube(14, -34, 22, '#ffc56b', '#fff1cf') + cube(-9, -11, 22, '#ffc56b', '#fff1cf'), 1, -6)
    + spark(40, 122, 1.1) + spark(204, 128, 1.2),

  mini_sudoku: sky('#1d5a5a') + slab(40, 32, 132, 132, N.cream, '#0d3a3a', 8, 5) + box(84.500, 35, 42, 42, '#ffe2a0') + box(42.500, 77, 42, 42, '#d6f3e4') + box(127, 77, 42, 42, '#d6f3e4') + box(106, 98, 21, 21, '#ff8cc3')
    + line('M64 34v116M106 34v116M148 34v116M42 56h128M42 98h128M42 140h128', '#c4b48e', 2) + line('M85 34v116M127 34v116M42 77h128M42 119h128', '#0d3a3a', 4)
    + [[0, 0, 4], [3, 0, 1], [5, 0, 6], [1, 1, 2], [2, 1, 5], [4, 1, 3], [0, 2, 6], [2, 2, 1], [4, 2, 5], [1, 3, 3], [5, 3, 2], [0, 4, 1], [3, 4, 4]].map(([c, r, n]) => glyph(53 + c * 21, 45.500 + r * 21, 15, n, '#1d4040')).join('') + glyph(116.500, 109, 15, 6, '#5a0c3a') + pencil(122, 116, 48, 1.25),

  zip_game: sky('#173a72') + `<g fill="#214c8f">${Array.from({ length: 15 }, (_, i) => `<rect x="${22 + (i % 5) * 40}" y="${33 + Math.floor(i / 5) * 38}" width="36" height="34" rx="7"/>`).join('')}</g>`
    + line('M40 126V50h40v38h40v-38h40v76h40V88', '#0b1f4a', 27, 'opacity=".5"') + line('M40 126V50h40v38h40v-38h40v76', '#ff8cc3', 21) + line('M40 126V50h40v38', '#ffb06b', 21) + line('M160 126h40V94', '#c98aff', 21) + line('M35 120V46h42', '#fff', 4, 'opacity=".5"')
    + [[40, 126, 1], [80, 50, 2], [120, 88, 3], [160, 50, 4], [200, 88, 5]].map(([x, y, n]) => dot(x, y, 14, N.ink) + glyph(x, y, 17, n, '#fff')).join(''),

  picture_puzzle: sky('#4a2a5e') + box(74, 30, 128, 120, '#2a1440', 6) + bitmap(78, 34, 12, ['..........', '...oo.....', '..oooo....', 'rrokoo....', '..oooo..o.', '...oooooo.', '..ooyyyoo.', '..oooooo.x', '...oooo.xx'], { o: '#ffc56b', k: '#2a1440', r: '#ff6b5e', y: '#ffe2a0' }, '#4d3a78')
    + [[2, 46], [4, 58], [2, 70], [4, 82], [6, 94], [7, 106], [6, 118]].map(([n, y]) => glyph(60, y + 6, 11, n, '#ffe2a0')).join('') + pencil(178, 122, 42, 1.15),

  bridges: sky('#1b5f96') + `<g fill="none" stroke="#3c86bf" stroke-width="3" stroke-linecap="round"><path d="M14 62q7-6 14 0t14 0M190 134q7-6 14 0t14 0M104 78q7-6 14 0t14 0M20 140q7-6 14 0t14 0M212 72q7-6 14 0"/></g>`
    + bridge(48, 52, 120, 52, true) + bridge(120, 52, 196, 52, true) + bridge(48, 52, 48, 118) + bridge(196, 52, 196, 112, true) + bridge(48, 118, 124, 118) + bridge(124, 118, 196, 118)
    + isle(48, 50, 3) + isle(120, 50, 4) + isle(196, 50, 4) + isle(48, 118, 2) + isle(124, 118, 2) + isle(196, 118, 3),

  light_up: sky('#1a1c4a') + Array.from({ length: 15 }, (_, i) => { const c = i % 5, r = Math.floor(i / 5), lit = (r === 0 && c < 4) || c === 1 || (r === 2 && c >= 2) || c === 3; return box(24 + c * 39, 30 + r * 40, 36, 37, lit ? '#ffd27a' : '#34386f', 5); }).join('')
    + [[4, 0], [2, 1]].map(([c, r]) => box(24 + c * 39, 30 + r * 40, 36, 37, '#0b0c2b', 5) + (c === 4 ? glyph(42 + c * 39, 48 + r * 40, 19, 0, '#fff') : '')).join('') + box(24, 110, 36, 37, '#0b0c2b', 5) + lightbulb(81, 48, 1.15) + lightbulb(159, 128, 1.15),

  untangle: sky('#33215f') + line('M52 60 120 46 196 70 176 128 92 124zM52 60 92 124M120 46 176 128M120 46 92 124', '#0b0c2b', 8, 'opacity=".35"') + line('M52 58 120 44 196 68 176 126 92 122zM52 58 92 122M120 44 92 122', '#c9b8ff', 4.6) + line('M120 44 176 126', '#ff8cc3', 5)
    + [[52, 58, N.lamp, '#8a4a12'], [120, 44, N.pale, '#0a6b52'], [92, 122, '#5bb4ff', '#164a9c'], [196, 68, N.pink, '#96306a']].map(([x, y, c, e]) => lamp(x as number, y as number, 24) + ball(x as number, y as number, 11, c as string, e as string)).join('') + lamp(176, 126, 32) + ball(176, 126, 14, '#ff6b5e', '#7c1830')
    + at(184, 128, cut('M-6-4q6-6 11 1l10 12 12-2q10 0 10 10l2 24H10L-4 20q-3-6 4-7l6 3z', '#ffd9b0', '#8a4a22', 4), 0.95),

  chess_academy: sky('#263256') + Array.from({ length: 18 }, (_, i) => { const c = i % 6, r = Math.floor(i / 6); return (c + r) % 2 ? '' : fill(`M${c * 44 - 12 - r * 4 * (3 - c) / 3} ${106 + r * 16}h44l${(c - 2) * 1.500} 16h-46z`, '#4a5a94'); }).join('') + lamp(104, 84, 74, 'opacity=".8"')
    + at(98, 142, oval(0, 0, 42, 8, '#0b0c2b', 'opacity=".4"') + cut('M-30-2q0-14 12-18 0-18 8-26-14 2-22 10l-8-9q6-24 28-34l4-10 9 9q30 4 32 42 0 16-8 22 9 4 9 14z', N.cream, '#7a4424', 5) + dot(-4, -60, 3.6, N.ink) + line('M14-72q10 12 8 32', '#d9b88a', 5) + line('M-28-10h58', '#d9b88a', 4) + at(6, -88, fill('M-34-2 0-14 34-2 0 10z', '#2a2f7a') + fill('M-18 5v10q18 10 36 0V5L0 12z', '#1a1d55') + line('M28-1v16', N.lamp, 3) + dot(28, 17, 4, N.lamp), 1, -8))
    + at(182, 138, oval(0, 2, 26, 6, '#0b0c2b', 'opacity=".4"') + cut('M-20 0q0-10 10-12 6-12 4-22h12q-2 10 4 22 10 2 10 12z', '#8f7bea', '#33207a', 5) + ball(0, -44, 13, '#8f7bea', '#33207a', 5) + face(0, -43, 0.8, '#fff')),

  robo_quest: sky('#17435c') + at(20, 40, cut('M0 0h12q0 5 6 5t6-5h50v20H24q0 5-6 5t-6-5H0z', N.lamp, '#8a4a12', 3.4) + cut('M0 24h12q0 5 6 5t6-5h62v20H24q0 5-6 5t-6-5H0z', '#5b8dff', '#1b3a96', 3.4) + cut('M0 48h12q0 5 6 5t6-5h50v20H24q0 5-6 5t-6-5H0z', '#3ccb9c', '#0a5c44', 3.4) + cut('M0 72h12q0 5 6 5t6-5h62v20H0z', '#5b8dff', '#1b3a96', 3.4)
      + fill('M36 5l12 6-12 6z', '#5a2a12') + line('M38 35h20M52 29l7 6-7 6M38 83h20M52 77l7 6-7 6', '#fff', 3.6) + line('M36 64V60q0-6 7-6h12M50 49l6 5-6 6', '#fff', 3.6))
    + [[0, 2], [1, 2], [1, 1], [2, 1], [2, 0]].map(([c, r]) => slab(120 + c * 38, 32 + r * 38, 36, 36, '#2b6a86', '#123a50', 7, 3)).join('') + slab(200, 38, 24, 26, '#4ee391', '#0a6b42', 5) + box(207, 31, 10, 6, '#cfd9ff', 2) + fill('M213 42l-8 11h6l-2 8 9-11h-6z', '#fff')
    + line('M138 126h38V88', N.glow, 4, 'stroke-dasharray="1 9"') + star(176, 88, 0.8) + at(138, 128, line('M0-34v-8', '#aebcf0', 4) + dot(0, -44, 5, N.coral) + slab(-19, -34, 38, 30, '#dfe8ff', '#3a4f96', 10) + box(-13, -28, 26, 17, N.ink, 6) + line('M-5-22v4M5-22v4', '#7ff5dd', 4) + slab(-13, -4, 26, 16, '#7aa2ff', '#2a4590', 5)),

  flight_compass: sky('#143766') + stars([28, 44, 1.6], [212, 100, 1.4], [56, 36, 1.2], [196, 40, 1.2], [18, 90, 1.4]) + `<g transform="translate(120 150)"><circle r="92" fill="none" stroke="#ffc56b" stroke-width="5"/><g stroke="#ffc56b" stroke-width="4">${[-72, -54, -36, -18, 0, 18, 36, 54, 72].map(a => `<path d="M0-92v${a % 36 ? 8 : 14}" transform="rotate(${a})"/>`).join('')}</g></g>`
    + dot(120, 150, 74, '#2c86c9') + fill('M66 100q26-28 52-14 7 20-18 26-8 22-34 6-6-10 0-18zM138 116q22-18 46 2l9 34h-52q-12-20-3-36z', N.leaf) + fill('M100 78q18-3 26 6-12 6-20 2z', N.leaf) + `<path d="M46 150a74 74 0 0 1 74-74" fill="none" stroke="#8fd0ff" stroke-width="5" opacity=".5"/>`
    + line('M58 112Q104 34 190 72', N.glow, 4, 'stroke-dasharray="3 9"') + at(192, 70, cut('M-14-16 26 2-12 16-6 1z', '#ff8a5c', '#8f3413', 4) + line('M-6 1 26 2', '#8f3413', 3), 1, 14) + dot(58, 114, 6, N.coral) + dot(58, 114, 2.600, '#fff'),

  word_ladder: sky('#1d3f7d') + dot(196, 52, 17, N.cream) + dot(189, 47, 15, '#1d3f7d') + stars([30, 44, 1.6], [214, 96, 1.6], [24, 100, 1.4], [60, 30, 1.4]) + line('M66 160 82 26M174 160 158 26', '#6b3a1c', 12) + line('M65 156 81 26M175 156 159 26', '#d99a5c', 6)
    + ['CAT', 'COT', 'DOT', 'DOG'].map((w, r) => line(`M${70 + (3 - r) * 3.500} ${138 - r * 30}H${170 - (3 - r) * 3.500}`, '#6b3a1c', 7) + [...w].map((t, i) => tile(90 + i * 30, 138 - r * 30, 26, t, (r === 1 && i === 1) || (r === 2 && i === 0) || (r === 3 && i === 2) ? '#ff8cc3' : N.cream, '#2a1440')).join('')).join('') + star(206, 122, 1.2) + star(36, 72, 0.9),

  crossword_mini: sky('#3a2a78') + at(112, 88, box(-76, -52, 144, 112, 'rgba(11,12,43,.4)', 8)
      + [['S', 0, 0], ['T', 1, 0], ['A', 2, 0], ['R', 3, 0], ['K', 0, 1], ['I', 2, 1], ['Y', 0, 2], ['A', 1, 2], ['R', 2, 2], ['N', 3, 2]].map(([t, c, r]) => tile(-54 + (c as number) * 34, -30 + (r as number) * 34, 32, t as string, c === 2 ? '#ffe2a0' : '#fff', '#2a1440')).join('') + tile(-20, 4, 32, '', N.ink) + tile(48, 4, 32, '', N.ink), 1, -5) + pencil(198, 126, 28, 1.2),

  sparkle_match: sky('#4a1f5c') + box(16, 26, 208, 130, '#2e1240', 8) + box(14, 71, 212, 40, N.glow, 10, 'opacity=".28"') + GEM_ROWS.map((row, r) => row.map((g, c) => box(20 + c * 40.500, 29 + r * 42, 38, 39, '#3f1b55', 7) + gem(g, 39 + c * 40.500, 48.500 + r * 42, 0.68)).join('')).join('') + spark(210, 72, 1.3) + spark(130, 108, 0.9) + spark(22, 80, 0.8),
};
