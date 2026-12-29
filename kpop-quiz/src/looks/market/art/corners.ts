// Set pieces: what stands at the start of every block, so each one has its own character. 230 × 170, the
// ground is at y = 164. And the big stage of the party square, 770 × 250.
import type { Category } from '../../../components/home/tiles';
import { N, at, ball, box, cut, dot, face, fill, gem, lamp, line, oval, slab, spark, star } from './draw';

const shadow = (x: number, y: number, r: number) => oval(x, y, r, 7, N.ink, 'opacity=".35"');
const post = (x: number, top: number, h: number) => line(`M${x} ${top + h}V${top}`, '#2a1440', 9) + line(`M${x - 1.5} ${top + h}V${top}`, '#6d5a94', 3) + slab(x - 13, top + h - 8, 26, 10, '#3a2f66', '#1a1440', 4, 3);

const claw = shadow(146, 164, 62) + lamp(146, 84, 88)
  + slab(100, 30, 92, 132, '#e5484d', '#5a1024', 9, 5) + slab(109, 42, 74, 68, '#1c2560', '#5a1024', 6, 4) + lamp(146, 78, 46)
  + line('M146 44v18M146 62l-10 9 3 7M146 62l10 9-3 7', '#dfe6ff', 4) + gem('sapphire', 124, 98, 0.52) + gem('topaz', 144, 100, 0.55) + gem('ruby', 164, 98, 0.52) + star(156, 90, 0.5, N.pink)
  + fill('M112 45h16l-22 62v-56z', '#fff', 'opacity=".16"') + slab(104, 114, 84, 14, '#a92b3b', '#5a1024', 4, 3) + ball(122, 121, 5, N.lamp, '#5a1024', 3) + line('M166 120v-9', '#2a1440', 4) + dot(166, 109, 5, '#ff8cc3')
  + slab(114, 136, 30, 20, N.ink, '#5a1024', 4, 3) + slab(94, 18, 104, 20, N.ink, N.lamp, 8, 4) + [108, 122, 136, 150, 164, 178].map((x, i) => dot(x + 3, 28, 3.6, i % 2 ? N.glow : N.pale)).join('')
  + line('M30 58q34-6 34 26v34', '#5fe0b5', 13, 'opacity=".22"') + line('M30 58q34-6 34 26v34M50 104l14 16 14-16', '#a5f5d9', 6);

const owl = shadow(120, 164, 74)
  + slab(74, 144, 98, 18, '#5b8dff', '#1b3a96', 4) + slab(84, 126, 86, 18, N.pink, '#96306a', 4) + slab(76, 108, 88, 18, N.mint, '#0a5c44', 4) + line('M84 153h20M94 135h16M86 117h18', '#fff', 4, 'opacity=".6"')
  + at(120, 78, cut('M-30 28v-34l-6-20 18 7q18-6 36 0l18-7-6 20v34q-30 10-60 0z', '#b98af0', '#4a2099', 5) + fill('M-16 30q0-22 16-22t16 22q-16 5-32 0z', '#e9d6ff') + line('M-7 16l3 3 4-3 4 3 3-3M-5 24l3 2 3-2', '#8f63cf', 2.6)
    + `<g class="nm-blink">${ball(-12, -4, 12, '#fff', N.lamp, 4) + ball(12, -4, 12, '#fff', N.lamp, 4) + dot(-10, -3, 5, N.ink) + dot(10, -3, 5, N.ink)}</g>` + line('M-2-5h4', N.lamp, 4) + fill('M-5 4H5L0 12z', '#ff9f56') + line('M-30 6q-10 12-4 22M30 6q10 12 4 22', '#4a2099', 5))
  + post(206, 30, 134) + lamp(206, 40, 60) + slab(188, 18, 36, 44, N.lamp, '#5a2a12', 9, 4) + line('M200 36q0-7 6-7t6 6q0 4-5 6v4', '#5a2a12', 4.4) + dot(207, 53, 2.8, '#5a2a12');

const paints = shadow(134, 164, 84) + lamp(140, 90, 84, 'opacity=".7"')
  + [[-24, -14, '#ff8cc3', 0], [-10, 2, '#ffc56b', 1], [6, -4, '#5fe0b5', 0], [22, 12, '#ff6b5e', 1]].map(([dx, up, c, brush]) => at(130 + (dx as number), 104, brush
    ? line('M0 0V-56', '#d99a5c', 7) + box(-6, -66, 12, 12, '#cfd9ff', 2) + fill('M-7-66q-2-18 7-26 9 8 7 26z', c as string)
    : box(-6, -66, 12, 70, c as string) + fill('M-6-66H6L0-82z', '#ffe9c9') + fill('M-2.300-76h4.600L0-82z', N.ink), 1, (dx as number) * 0.7 + (up as number) * 0.1)).join('')
  + cut('M96 96h70l-6 66h-58z', '#5bb4ff', '#164a9c', 5) + fill('M100 110h62l-1 12h-60z', '#fff', 'opacity=".3"') + face(131, 138, 1.4, '#0a2a5c')
  + slab(172, 124, 44, 38, '#dfe6ff', '#55619a', 4) + oval(194, 125, 21, 6, N.pink) + fill('M178 127h9v13q-4.500 6-9 0zM194 127h7v8q-3.500 5-7 0z', N.pink) + slab(180, 92, 36, 32, '#dfe6ff', '#55619a', 4) + oval(198, 93, 17, 5, N.lamp) + fill('M186 95h8v10q-4 6-8 0z', N.lamp)
  + at(66, 142, ball(0, 0, 20, '#ff9f56', '#983c00') + ball(0, 0, 7, N.cream, '#983c00', 3) + line('M14 12q10 10 26 8', '#ff9f56', 4));

const chest = shadow(130, 164, 88) + lamp(118, 98, 90)
  + cut('M66 104q0-40 52-40t52 40z', '#8a5a3c', '#4a2a1c', 5) + fill('M76 100q4-26 42-26t42 26z', '#2a1440') + star(96, 92, 1.1) + star(140, 90, 1.2, N.pink) + star(118, 78, 1.3, N.glow) + at(118, 100, ball(0, 0, 13, N.mint, '#0a5c44'))
  + slab(62, 104, 112, 58, '#c4844f', '#4a2a1c', 6, 5) + line('M64 122h108M64 142h108', '#8a5a3c', 4) + box(80, 104, 9, 58, N.lamp) + box(147, 104, 9, 58, N.lamp) + slab(108, 112, 20, 20, N.lamp, '#8a4a12', 4, 4) + dot(118, 121, 3.4, '#4a2a1c')
  + spark(70, 74, 1) + spark(172, 66, 1.3) + spark(150, 48, 0.7)
  + at(204, 162, line('M0-30q-2-24-14-34M0-30q0-30 4-44M0-30q4-20 16-28', '#27a37c', 6) + dot(-16, -66, 9, N.pink) + dot(-16, -66, 3.6, N.lamp) + dot(5, -78, 10, N.coral) + dot(5, -78, 4, N.lamp) + dot(18, -60, 8, '#fff1cf') + dot(18, -60, 3.4, N.lamp) + cut('M-18-32h36l-5 32h-26z', '#e07f4c', '#7a3412', 4));

const apples = shadow(136, 164, 76) + lamp(140, 96, 80, 'opacity=".7"') + slab(80, 120, 108, 42, N.wood, N.plank, 4, 5) + line('M82 140h104', N.plank, 4)
  + [[98, 112], [124, 108], [150, 112], [172, 114], [112, 96], [138, 94]].map(([x, y]) => ball(x, y, 13, '#ff6b5e', '#7c1830') + line(`M${x} ${y - 11}q0-6 4-8`, N.plank, 3) + fill(`M${x + 1} ${y - 14}q6-6 12-3-4 7-12 3z`, N.leaf)).join('')
  + at(206, 118, box(-5, -62, 10, 104, '#ffb74d') + fill('M-5 42h10l-5 12z', '#ffe9c9') + box(-5, -72, 10, 10, N.pink, 2));

export const CORNERS: Partial<Record<Category, string>> = { arcade: claw, quiz: owl, create: paints, me: chest, teacher: apples };
/** The lamp post in the puzzle lane; the cloud cat lies on its ledge (LaneCat). */
export const LANE_POST = shadow(120, 164, 60) + lamp(60, 60, 60) + post(60, 40, 124) + slab(42, 30, 36, 40, '#7cbcff', '#123c6e', 7, 4) + line('M42 50h36M60 30v40', '#123c6e', 3) + fill('M38 30l22-16 22 16z', '#2a1440')
  + line('M64 92q30 14 40 14h110', '#2a1440', 9) + slab(84, 100, 142, 12, N.wood, N.plank, 5, 4);

/** Friends on the stage, each on a device of their own: play together, wherever you are. */
const player = (x: number, y: number, c: string, e: string, s: number, turn: number, extra = '') => at(x, y, line('M-20 8q-14-6-18-22M20 8q14-6 18-22', e, 13) + line('M-20 8q-14-6-18-22M20 8q14-6 18-22', c, 7) + cut('M-26 48V4a26 28 0 0 1 52 0v44z', c, e, 5) + `<g class="nm-blink">${dot(-9, 2, 3.8, e) + dot(9, 2, 3.8, e)}</g>` + fill('M-8 13h16q-2 11-8 11t-8-11z', e) + extra, s, turn);
const phone = (x: number, y: number, turn: number, pic: string) => at(x, y, slab(-13, -20, 26, 40, '#3a40a0', N.ink, 5, 4) + box(-8, -14, 16, 26, N.glow, 2) + pic, 1, turn);
export const STAGE = box(0, 0, 770, 250, '#3a1748') + [120, 250, 385, 520, 650].map((x, i) => fill(`M${x} 6 ${x - 74 + i * 8} 214h${132 - Math.abs(2 - i) * 8}z`, [N.pink, N.glow, '#fff1cf', N.glow, '#7cbcff'][i], 'opacity=".17"')).join('')
  + [0, 1, 2, 3, 4, 5, 6].map(i => dot(150 + i * 78, 40 + (i % 2) * 14, 3, N.glow, 'opacity=".7"')).join('')
  + fill('M0 196h770v54H0z', '#8a4a5a') + fill('M0 196h770v8H0z', '#c4705c') + line('M90 206l-26 44M210 206l-14 44M330 206l-5 44M440 206l5 44M560 206l14 44M680 206l26 44', '#6b3448', 4)
  + oval(385, 210, 250, 16, N.glow, 'opacity=".25"')
  + player(196, 156, '#5fe0b5', '#0a5c44', 0.92, -5) + phone(158, 118, -16, dot(0, -1, 5, N.coral)) + player(574, 156, '#ff6b5e', '#7c1830', 0.92, 5) + phone(612, 118, 16, dot(0, -1, 5, '#5b8dff'))
  + player(290, 150, N.lamp, '#8a4a12', 1.08, 3) + phone(333, 104, 12, star(0, -1, 0.5, N.red)) + player(480, 150, '#5bb4ff', '#164a9c', 1.08, -3) + phone(437, 104, -12, box(-5, -6, 10, 10, N.mint, 2))
  + player(385, 146, '#c98aff', '#4a2099', 1.28, 0, cut('M-22-20q-2-30 22-32 24 2 22 32-22-8-44 0z', '#ffe14d', '#8a5a00', 4) + star(0, -34, 0.7, N.red))
  + `<g fill="none" stroke="#ffe2a0" stroke-width="4" stroke-dasharray="1 11" stroke-linecap="round"><path d="M160 88q80-54 172-14M438 74q92-40 172 14"/></g>` + spark(244, 54, 1.2, N.glow) + spark(526, 54, 1.2, N.glow);
export const CURTAIN = fill('M0 0h92q14 120-52 210Q24 232 0 236z', '#d94c74') + fill('M0 0h30q6 130-14 228L0 232z', '#b83560') + line('M52 0q14 110-30 200M74 0q14 90-22 170', '#a02a52', 6, 'opacity=".55"') + line('M4 186q34 6 52-6', N.lamp, 9);
