// The gate of the market, for the welcome screen: the street behind it, its two doors, the posts and arch.
import { N, at, box, cut, dot, face, fill, lamp, line, oval, slab, star } from './draw';

/** A stall seen from the front, 150 wide, standing on y = 0. */
const shop = (a: string, inside: string) => oval(75, 4, 100, 14, N.glow, 'opacity=".3"') + box(0, -118, 150, 118, '#3a1f4a') + box(9, -104, 132, 66, '#ff9f56') + box(9, -104, 132, 66, 'url(#nm-lamp)') + lamp(75, -76, 62) + inside
  + box(-4, -40, 158, 40, '#8a3b4f') + box(-4, -44, 158, 8, '#c65b52')
  + [0, 1, 2, 3, 4, 5, 6].map(i => fill(`M${-9 + i * 24} -126h24v24a12 11 0 0 1-24 0z`, i % 2 ? N.cream : a)).join('') + box(-12, -132, 174, 9, '#2a1440', 3);
const goods = {
  gems: cut('M40-58l10-12h18l10 12-19 18z', '#5bb4ff', '#164a9c') + cut('M92-44v-18l8-8h14l8 8v18z', '#4ee391', '#0a6b42'),
  fruit: dot(48, -56, 13, '#ffa03c') + dot(78, -56, 13, '#8bd36f') + dot(108, -56, 13, '#ff6b81'),
  blocks: slab(36, -66, 24, 24, '#5b8dff', '#123c86', 5, 3) + slab(66, -66, 24, 24, N.pink, '#96306a', 5, 3) + slab(96, -66, 24, 24, N.mint, '#0a5c44', 5, 3),
  stars: star(50, -58, 0.9) + star(78, -62, 1.1, N.pink) + star(106, -58, 0.9),
};
const walker = (x: number, y: number, c: string, e: string, s: number) => at(x, y, oval(0, 2, 24, 5, N.ink, 'opacity=".35"') + cut('M-20 0v-30a20 22 0 0 1 40 0v30z', c, e, 4) + face(0, -28, 1, e), s);

/** 600 × 420. */
export const GATE_STREET = box(0, 0, 600, 420, N.sky)
  + `<g fill="#fff">${[[80, 40], [180, 24], [300, 50], [420, 30], [520, 56], [250, 92], [370, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join('')}</g>`
  + fill('M150 250V170h30v-24h36v30h26v-40l16-18 16 18v26h40v-34h34v50h30v-22h40v94z', '#23266a') + `<g fill="${N.lamp}" opacity=".85"><path d="M188 160h7v9h-7zM202 176h7v9h-7zM254 150h7v9h-7zM326 150h7v9h-7zM340 168h7v9h-7zM386 180h7v9h-7z"/></g>`
  + lamp(300, 236, 190) + fill('M-10 420 262 232h76l272 188z', '#4b3f80') + fill('M150 420 284 232h32l134 188z', N.glow, 'opacity=".2"')
  + `<g fill="#7a68b5" opacity=".55">${[[300, 262, 14], [270, 288, 20], [336, 296, 22], [250, 330, 30], [360, 342, 34], [300, 372, 42], [180, 384, 40], [430, 394, 46]].map(([x, y, r]) => oval(x, y, r, r * 0.17, '#7a68b5')).join('')}</g>`
  + at(196, 262, shop(N.pink, goods.stars), 0.42) + at(342, 262, shop(N.lamp, goods.fruit), 0.42)
  + at(98, 306, shop(N.mint, goods.gems), 0.72) + at(394, 306, shop('#5b8dff', goods.blocks), 0.72)
  + at(-66, 372, shop(N.red, goods.fruit), 1.08) + at(504, 372, shop(N.pink, goods.gems), 1.08)
  + walker(286, 284, N.pale, '#0a5c44', 0.52) + walker(330, 296, '#ffb06b', '#8a4a12', 0.6)
  + line('M100 208Q300 268 494 208', '#0a0b26', 3) + [[150, 220, N.coral], [212, 232, N.lamp], [276, 238, N.pale], [340, 237, N.pink], [404, 228, N.lamp], [456, 217, N.coral]].map(([x, y, c]) => lamp(x as number, (y as number) + 7, 22) + oval(x as number, (y as number) + 8, 8, 9, c as string)).join('')
  + line('M-10 120Q300 210 610 120', '#0a0b26', 4) + [[70, 140, N.lamp], [170, 158, N.pink], [300, 165, N.coral], [430, 158, N.pale], [530, 140, N.lamp]].map(([x, y, c]) => lamp(x as number, (y as number) + 14, 44) + oval(x as number, (y as number) + 15, 14, 16, c as string) + box((x as number) - 7, (y as number) - 4, 14, 5, '#2a1440')).join('');

/** One door, 290 × 220, hinged on its left side. */
export const DOOR = cut('M4 216V34Q150 34 286 4v212z', '#a8683a', '#5b3018', 6) + line('M52 212V36M100 212V33M148 212V28M196 212V22M242 212V15', '#7a4424', 5) + line('M10 84h272M10 176h272', '#c4844f', 15) + line('M10 92h272M10 184h272', '#7a4424', 3)
  + dot(146, 130, 33, '#3a1840', 'stroke="#ffc56b" stroke-width="5"') + star(146, 132, 1.7, N.lamp) + dot(268, 130, 9, N.lamp, 'stroke="#8a4a12" stroke-width="4"');

/** Posts and arch, 720 × 480. */
const post = (x: number) => slab(x, 74, 56, 402, '#7a2f45', '#3a1430', 6, 5) + box(x + 9, 80, 9, 390, '#a3465a') + line(`M${x + 2} 150h52M${x + 2} 400h52`, '#3a1430', 5) + slab(x - 9, 440, 74, 38, '#5a2a52', '#2a1236', 6, 5) + slab(x - 7, 54, 70, 26, '#5a2a52', '#2a1236', 6, 5)
  + lamp(x + 28, 256, 74) + slab(x + 9, 222, 38, 62, N.lamp, '#3a1430', 9, 5) + line(`M${x + 9} 243h38M${x + 9} 264h38`, '#a5621c', 3) + oval(x + 28, 253, 9, 18, '#fff', 'opacity=".55"');
export const GATE_POSTS = post(20) + post(644);
