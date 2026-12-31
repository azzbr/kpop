// Stall pictures, 240 × 150: the arcade row.
import type { GameState } from '../../../store';
import { N, at, ball, bop, box, coin, cut, dot, face, fill, house, lamp, line, oval, sky, slab, spark, stars } from './draw';

const token = (x: number, y: number, c: string, e: string, s = 1) => at(x, y, slab(-16, -16, 32, 32, c, e, 9) + face(0, 1, 0.95, e), s);
const block = (x: number, y: number, w: number, h: number, c: string, e: string, turn = 0, f = 1) => at(x, y, slab(-w / 2, -h / 2, w, h, c, e, 7, 4) + line(`M${-w / 2 + 7} ${-h / 2 + 6}H${w / 2 - 12}`, '#fff', 3, 'opacity=".5"') + (f ? face(0, 2, f, e) : ''), 1, turn);
const snail = (x: number, y: number, c: string, e: string, s = 1) => at(x, y,
  fill('M-26 12q-8 0-6-6 3-6 10-4l34-2q4-14 12-14 8 2 6 14-2 12-14 12z', '#ffd9a0') + line('M22-13l-2-10M27-12l4-9', '#ffd9a0', 3) + dot(20, -24, 3, N.ink) + dot(31, -22, 3, N.ink)
  + ball(-4, -6, 15, c, e) + line('M-4-6q5-1 4 4-4 5-9 0-3-9 5-12 11 0 10 10', e, 3), s);

export const ARCADE: Partial<Record<GameState, string>> = {
  paper_clash: sky('#2a2560')
    + `<g fill="#3a3580">${[30, 60, 90, 120, 150, 180, 210].map(x => [40, 65, 90, 115, 140].map(y => `<circle cx="${x}" cy="${y}" r="1.600"/>`).join('')).join('')}</g>`
    + fill('M-6 58q44-34 86-10t32 58-60 50H-6z', '#c9552c') + fill('M-6 52q44-34 86-10t32 56-60 50H-6z', '#ff8a5c') + fill('M-6 66q34-24 62-8t18 40-40 30H-6z', '#ffa57e')
    + fill('M246 36q-60-12-80 20t24 46 56 2z', '#2f58c4') + fill('M246 30q-60-12-80 20t24 44 56 2z', '#5f8dff') + fill('M246 42q-40-8-52 12t16 28 36 0z', '#84a8ff')
    + fill('M150 156q4-26 36-26t44 8v18z', '#27a37c') + fill('M154 156q6-22 34-21t40 8v13z', N.mint)
    + line('M106 100h32V72', '#ff8a5c', 15, 'opacity=".55"') + lamp(138, 60, 42) + token(138, 60, '#ffd27a', '#8a4a12', 1.05)
    + token(204, 66, '#c3d6ff', '#1b3a96', 0.8) + line('M44 112V74', '#5a2a12', 4) + fill('M45 74l24 9-24 9z', N.cream),

  snake_arena: sky('#123f45') + `<g fill="none" stroke="#1d5a5e" stroke-width="3">${[[30, 60], [90, 60], [150, 60], [210, 60], [0, 110], [60, 110], [120, 110], [180, 110], [240, 110]].map(([x, y]) => `<path d="M${x} ${y - 28}l25 14v28l-25 14-25-14v-28z"/>`).join('')}</g>`
    + lamp(196, 56, 26) + dot(196, 56, 7, N.glow) + lamp(52, 48, 24) + dot(52, 48, 6, N.pink) + lamp(208, 126, 24) + dot(208, 126, 6, N.pale) + dot(118, 44, 5, N.lamp)
    + line('M-12 128Q34 66 78 104T140 108Q170 98 152 66', '#1f5c1a', 35) + line('M-12 128Q34 66 78 104T140 108Q170 98 152 66', '#7ed957', 27) + line('M-12 128Q34 66 78 104T140 108Q170 98 152 66', '#d3f56b', 13, 'stroke-dasharray="1 24"')
    + ball(150, 62, 22, '#7ed957', '#1f5c1a') + dot(143, 55, 7, '#fff') + dot(161, 55, 7, '#fff') + dot(145, 56, 3.4, N.ink) + dot(163, 56, 3.4, N.ink) + line('M144 71q7 5 14 0', '#1f5c1a', 3.4) + line('M171 62h12l5-5M183 62l5 5', N.coral, 3.4)
    + line('M254 82q-24 2-28 22t-26 40', '#7c1f55', 25) + line('M254 82q-24 2-28 22t-26 40', N.pink, 18) + line('M254 82q-24 2-28 22t-26 40', '#ffd3e8', 7, 'stroke-dasharray="1 18"'),

  kpop_rush: sky('#352a6e') + lamp(120, 58, 74) + stars([40, 40, 1.4], [92, 34, 1.2], [160, 42, 1.4], [206, 34, 1.2]) + house(68, 26, 62, '#41368a', N.lamp, 100) + house(148, 28, 70, '#41368a', N.lamp, 100)
    + fill('M-4 150V104l100-26h48l100 26v46z', 'url(#nm-road)') + line('M100 80 34 150M140 80l66 70', N.glow, 3, 'opacity=".55" stroke-dasharray="12 12"')
    + house(-6, 50, 96, '#7a5bd0', '#ffd27a') + house(40, 26, 74, '#5a43ab', '#ffd27a', 132) + house(196, 50, 102, '#7a5bd0', '#ffd27a') + house(176, 24, 78, '#5a43ab', '#ffd27a', 132)
    + at(172, 124, box(-22, -16, 44, 24, N.red, 7) + fill('M-16-16l5-13h22l5 13z', '#a92b3b') + fill('M-11-17l3-9H8l3 9z', '#ffd9a0') + box(-20, -5, 10, 6, N.glow, 2) + box(10, -5, 10, 6, N.glow, 2) + box(-19, 7, 9, 8, N.ink, 2) + box(10, 7, 9, 8, N.ink, 2))
    + coin(74, 126, 9) + coin(84, 106, 7.5) + coin(91, 91, 6)
    + oval(121, 140, 24, 5, N.ink, 'opacity=".4"') + line('M110 116l-15 13-9-5M130 116l9 15-6 9', N.deep, 9) + line('M107 96 90 90l-4-10M136 96l15 4 8-9', N.deep, 7) + bop(121, 98, 1.08, 7),

  ninja_slice: sky('#5b2140') + fill('M0 150 90 0h50L30 150z', '#6d2a4b') + fill('M110 150 200 0h50L150 150z', '#6d2a4b')
    + at(74, 88, cut('M-46-8A46 46 0 0 0 46-8z', '#2f9e5b', '#0d4a2c', 5) + fill('M-39-6A39 39 0 0 0 39-6z', '#e9ffd8') + fill('M-33-6A33 33 0 0 0 33-6z', '#ff5a6b') + line('M-16 4l2 5M0 6v6M16 4l-2 5M-8 15l1 4M8 15l-1 4', '#4a1024', 4), 1, 24)
    + at(152, 82, cut('M-46 8A46 46 0 0 1 46 8z', '#2f9e5b', '#0d4a2c', 5) + fill('M-32 1A33 33 0 0 1 14-28', '#5cc47f', 'opacity=".9"') + line('M-24 0q4-22 20-30M0-1v-34M24 0Q20-22 6-32', '#0d4a2c', 4, 'opacity=".5"'), 1, 34)
    + line('M22 142Q120 96 222 34', '#fff', 9, 'opacity=".3"') + fill('M14 146Q116 92 230 28 124 104 14 146z', '#fff')
    + dot(110, 62, 5, '#ff5a6b') + dot(126, 46, 3.5, '#ff5a6b') + dot(96, 124, 4, '#ff5a6b') + dot(120, 118, 6, '#ff5a6b') + dot(134, 128, 3.4, '#ff8c94')
    + ball(204, 116, 17, '#ffa03c', '#983c00') + fill('M204 100q8-12 19-7-6 11-19 7z', '#4fc46a') + ball(36, 52, 13, '#ffe14d', '#a56a00') + spark(222, 34, 1.1),

  tower_defense: sky('#1f4668') + dot(206, 46, 13, N.cream) + stars([30, 40, 1.4], [84, 34, 1.4], [130, 46, 1.2]) + fill('M0 92q50-34 100-10t140-12v80H0z', '#2c6a58') + fill('M0 110q60-24 120-4t120-10v54H0z', '#3b8a63')
    + line('M-8 128q62-26 116-4t70 12', '#8a5a2a', 30) + line('M-8 126q62-26 116-4t70 12', '#f0c987', 24)
    + at(182, 0, fill('M-28 146V80h56v66z', '#cfd5f5') + fill('M8 80h20v66H8z', '#a7b0e0') + fill('M-34 62h14v9h12v-9H8v9h12v-9h14v22h-68z', '#e6eaff') + line('M-34 84h68', '#6f79b5', 4) + line('M-20 104h12M4 116h14M-14 130h12', '#a7b0e0', 4) + fill('M-10 146v-20a10 10 0 0 1 20 0v20z', '#4a2a4e') + box(-6, 92, 12, 15, N.lamp, 6) + line('M0 62V34', N.plank, 4) + cut('M2 34l26 9-26 9z', N.red, '#7c1830', 3))
    + line('M146 82Q120 62 100 84', N.glow, 3, 'stroke-dasharray="2 9"') + lamp(96, 90, 18) + dot(96, 90, 6, N.glow)
    + snail(96, 118, '#ff8cc3', '#96306a', 0.95) + snail(34, 116, '#7cbcff', '#1b4a96', 0.95),

  stack_lab: sky('#3c2a6e') + lamp(120, 96, 90, 'opacity=".55"') + stars([26, 52, 1.4], [206, 92, 1.4], [40, 96, 1.2])
    + box(0, 28, 240, 9, '#e8a32c') + line('M4 36l10-7 10 7 10-7 10 7 10-7 10 7 10-7 10 7 10-7 10 7 10-7 10 7 10-7 10 7 10-7 10 7 10-7 10 7 10-7 10 7 10-7 10 7 10-7', '#8a4a12', 2.4)
    + slab(160, 26, 28, 14, N.lamp, '#8a4a12', 4, 3) + line('M174 40 182 60', '#dfe6ff', 4) + block(186, 80, 36, 36, '#ff8cc3', '#96306a', -12, 1)
    + box(58, 138, 124, 12, N.plank, 4) + box(58, 136, 124, 6, N.wood, 3)
    // The tower, a little smaller than life so its top clears the awning.
    + at(14.6, 17.700, block(112, 127, 76, 18, '#eab308', '#7a5200', 0, 0) + block(94, 99, 34, 34, '#4c8dff', '#123c86') + block(132, 95, 24, 42, '#14b8a6', '#065f56', 0, 0.85)
    + block(112, 66, 74, 16, '#b06bff', '#4c1590', -3, 0) + at(112, 56, cut('M-24 0q-2-22 8-25h32q10 3 8 25z', '#f97a9c', '#96224a') + face(0, -11, 0.95, '#4a0c26'), 1, -3), 0.87),

  billiards: fill('M0 0h240v150H0z', '#3a1c14') + lamp(120, 60, 110) + slab(16, 16, 208, 118, '#15795a', '#0a3f31', 14, 7) + line('M24 24h192v102H24z', '#8a4a26', 9)
    + dot(24, 24, 12, N.ink) + dot(120, 21, 11, N.ink) + dot(216, 24, 12, N.ink) + dot(24, 126, 12, N.ink) + dot(120, 129, 11, N.ink) + dot(216, 126, 12, N.ink) + line('M-4 150 78 96', '#e8b878', 7) + line('M70 101l9-6', '#5f8dff', 7)
    + ball(94, 85, 14, N.cream, '#b8a68c') + line('M110 78l24-10', '#fff', 3, 'stroke-dasharray="1 8"') + ball(150, 62, 14, '#ffc23a', '#a8650f') + dot(150, 62, 6, '#fff') + ball(178, 88, 14, '#2a2440', '#0f0b1e') + dot(178, 88, 6, '#fff') + ball(146, 100, 14, '#ff5a4f', '#992318') + dot(146, 100, 6, '#fff'),
  pocket_golf: sky('#1d3f63') + dot(34, 44, 12, N.cream) + stars([72, 38, 1.4], [120, 46, 1.2], [214, 40, 1.5]) + fill('M0 96q60-26 120-8t120-10v80H0z', '#1f6a52')
    + cut('M24 134q-18-34 14-52 34-16 66-4 32 12 62 0 42-10 54 16 8 30-28 42z', '#5fd07f', '#a8683a', 9) + fill('M96 106q18-10 34 0 2 12-16 14-20 0-18-14z', '#f0c987')
    + oval(178, 104, 15, 8, N.ink) + line('M178 104V40', '#dfe6ff', 6) + cut('M181 38l40 14-40 14z', N.red, '#7c1830', 4) + line('M76 120q34-12 54-4t36-10', '#fff', 3.4, 'stroke-dasharray="1 10"')
    + ball(60, 118, 16, '#ffffff', '#55619a') + face(60, 118, 0.85) + lamp(178, 44, 44, 'opacity=".55"') + at(212, 120, cut('M-18 2Q-14-20 0-20T18 2z', '#ff5a6b', '#7c1830', 4) + box(-7, 2, 14, 12, N.cream, 4) + dot(-6, -8, 3.4, '#fff') + dot(6, -10, 3, '#fff')),

  cloud_cafe: sky('#4a2a5e') + lamp(120, 84, 100, 'opacity=".6"') + stars([24, 44, 1.4], [216, 48, 1.4]) + box(-6, 122, 252, 34, N.wood) + box(-6, 118, 252, 8, '#ffc98f')
    + at(150, 86, cut('M-28-34h56l-8 70h-40z', '#f6f1ff', '#7a5bd0', 5) + fill('M-24-12h48l-5 44h-38z', '#ff6f91') + fill('M-26-22h52l-2 14q-24 9-48 0z', '#ffb84d') + [[-12, 25], [-2, 27], [8, 26], [-7, 17], [4, 18], [13, 18]].map(([x, y]) => dot(x, y, 4, '#4a2424')).join('') + slab(-32, -41, 64, 9, '#fff', '#7a5bd0', 5, 4) + fill('M-20-42q-3-14 11-14 2-12 13-10 11 0 11 12 11 2 6 12z', '#fff') + line('M12-46 24-66', N.mint, 7))
    + at(68, 94, cut('M-36 30q-15-6-10-22 3-11 14-11-1-18 12-22l-2-16 14 8h14l14-8-2 16q13 5 12 22 11 0 14 11 4 16-10 22z', '#ffffff', '#9a86c9', 5) + face(0, -4, 1.3, '#3b2a5c') + oval(-20, 6, 5, 3.4, '#ffb3c9') + oval(20, 6, 5, 3.4, '#ffb3c9') + fill('M-14 16h28l3 14h-34z', N.pink))
    + at(212, 102, cut('M-18-12l-3-18 13 8h16l13-8-3 18a19 19 0 0 1-36 0z', '#ff8a4d', '#8f3413', 4) + face(0, -7, 0.95, '#3a1402')) + spark(110, 48, 1.1) + spark(186, 42, 0.8),
};
