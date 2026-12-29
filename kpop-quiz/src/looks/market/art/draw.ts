// The small drawing kit of the Night Market: every picture is built from these few shapes and colours.
// They return plain SVG text, so a picture stays short and costs the page almost nothing.
// Pictures are 240 × 150; the awning hangs over the top 24, so the things that matter are below it.

/** Night, lantern light and the three awnings. */
export const N = {
  ink: '#0b0c2b', sky: '#12143a', wall: '#1d1f55', dusk: '#2a2560', street: '#3a2f66', haze: '#46508f',
  lamp: '#ffc56b', glow: '#ffe2a0', amber: '#ff9f56', cream: '#fff1cf',
  red: '#e5484d', coral: '#ff6b5e', mint: '#3ccb9c', pale: '#5fe0b5', pink: '#ff8cc3',
  blue: '#5bb4ff', violet: '#7a5bd0', lilac: '#c98aff', leaf: '#8bd36f', teal: '#1fa39a', deep: '#157a74',
  wood: '#a8683a', plank: '#7a4424', plum: '#5a2a52', wine: '#8a3b4f',
} as const;

type N0 = number;
const more = (m?: string) => (m ? ` ${m}` : '');

export const at = (x: N0, y: N0, s: string, scale: N0 = 1, turn: N0 = 0) =>
  `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${scale !== 1 ? ` scale(${scale})` : ''}">${s}</g>`;
export const flip = (x: N0, y: N0, s: string, scale: N0 = 1, turn: N0 = 0) =>
  `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''} scale(${-scale} ${scale})">${s}</g>`;
export const box = (x: N0, y: N0, w: N0, h: N0, fill: string, rx: N0 = 0, m?: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''} fill="${fill}"${more(m)}/>`;
export const dot = (x: N0, y: N0, r: N0, fill: string, m?: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${more(m)}/>`;
export const oval = (x: N0, y: N0, rx: N0, ry: N0, fill: string, m?: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${more(m)}/>`;
export const fill = (d: string, color: string, m?: string) => `<path d="${d}" fill="${color}"${more(m)}/>`;
export const line = (d: string, color: string, w: N0, m?: string) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more(m)}/>`;
/** A shape with a darker edge of its own colour: the things you play with. */
export const cut = (d: string, color: string, edge: string, w: N0 = 4) =>
  `<path d="${d}" fill="${color}" stroke="${edge}" stroke-width="${w}" stroke-linejoin="round"/>`;
export const slab = (x: N0, y: N0, w: N0, h: N0, color: string, edge: string, rx: N0 = 6, sw: N0 = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${color}" stroke="${edge}" stroke-width="${sw}"/>`;
export const ball = (x: N0, y: N0, r: N0, color: string, edge: string, w: N0 = 4) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${edge}" stroke-width="${w}"/>`;
/** Painted light: a soft round gradient (defined once a page, see Defs). */
export const lamp = (x: N0, y: N0, r: N0, m?: string) => dot(x, y, r, 'url(#nm-lamp)', m);
/** A letter or a number on a game piece. */
export const glyph = (x: N0, y: N0, size: N0, text: string | number, color: string = N.ink) =>
  `<text x="${x}" y="${y + size * 0.36}" font-size="${size}" fill="${color}" text-anchor="middle" font-family="Bungee, Impact, sans-serif">${text}</text>`;

const STAR = 'M0-13l4 8.500 9 1-6.700 6.200 1.900 9.100L0 7.200l-8.200 4.600 1.900-9.100L-13-3.500l9-1z';
export const star = (x: N0, y: N0, s: N0 = 1, color: string = N.lamp, edge?: string) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="${STAR}" fill="${color}"${edge ? ` stroke="${edge}" stroke-width="3" stroke-linejoin="round"` : ''}/>`;
export const spark = (x: N0, y: N0, s: N0 = 1, color = '#fff') =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0-12Q1.500-1.500 12 0 1.500 1.500 0 12-1.500 1.500-12 0-1.500-1.500 0-12z" fill="${color}"/>`;
export const coin = (x: N0, y: N0, r: N0 = 9) => dot(x, y, r, N.lamp) + dot(x, y, r * 0.62, '#e8912c');
/** Two eyes and a smile. */
export const face = (x: N0, y: N0, s: N0 = 1, color: string = N.ink) =>
  at(x, y, dot(-7, -3, 2.6, color) + dot(7, -3, 2.6, color) + line('M-5 4q5 5 10 0', color, 2.6), s);

/** A cut gem, one shape for each colour, as in Gem Match. */
export const GEMS = {
  ruby: ['#ff5c7a', '#8f1c45', '#ffb3c1', 'M-10-20h20l12 13v14L10 20h-20l-12-13V-7z', 'M-6-11H6l6 7v8l-6 7H-6l-6-7v-8z'],
  sapphire: ['#5bb4ff', '#164a9c', '#c9e8ff', 'M0-24 19 0 0 24-19 0z', 'M0-13 10 0 0 13-10 0z'],
  amethyst: ['#c98aff', '#5a2199', '#ecd2ff', 'M-7-20H7l16 32-6 8h-34l-6-8z', 'M-4-10h8l9 18-3 4h-20l-3-4z'],
  emerald: ['#4ee391', '#0a6b42', '#c3ffdc', 'M-11-20h22l9 9v22l-9 9h-22l-9-9v-22z', 'M-6-11H6l5 5V6l-5 5H-6l-5-5V-6z'],
  topaz: ['#ffe14d', '#a56a00', '#fffbc4', 'M0-24 7-8l16 2L11 6l3 16L0 14l-14 8 3-16L-23-6l16-2z', 'M0-11 4-3l8 1-6 6 1 7-7-3-7 3 1-7-6-6 8-1z'],
  amber: ['#ffa552', '#983c00', '#ffdcb5', 'M-20-11 0-22l20 11v22L0 22l-20-11z', 'M-11-6 0-12 11-6V6L0 12-11 6z'],
} as const;
export type GemName = keyof typeof GEMS;
export const gem = (name: GemName, x: N0, y: N0, s = 1) => {
  const [c, e, l, out, top] = GEMS[name];
  return at(x, y, `<path d="${out}" fill="${c}" stroke="${e}" stroke-width="5" stroke-linejoin="round"/><path d="${top}" fill="${l}" opacity=".6"/>` + line('M-7-9q3-4 7-4', '#fff', 3, 'opacity=".9"'), s);
};

/** Bop, small: for pictures he plays a part in (the big one is Bop.tsx). */
export const bop = (x: N0, y: N0, s = 1, turn = 0) => at(x, y,
  line('M0-18 0-34', '#2a1440', 6) + dot(0, -42, 12, '#ff5a4f') + line('M-6-46q3-5 8-4', '#ffc9bf', 3)
  + fill('M-17-20q17-5 34 0l4 40h-42z', N.teal) + fill('M-12-14q12-4 24 0l1 17q-13 4-26 0z', N.ink)
  + line('M-5-8v5M5-8v5', '#7ff5dd', 3.6) + line('M-4 0q4 2.500 8 0', '#7ff5dd', 2.2), s, turn);

/** A brick of the street, a window of light, a cobble… for backgrounds. */
export const sky = (color: string) => box(-6, -6, 252, 162, color);
export const stars = (...xy: [N0, N0, N0][]) => `<g fill="#fff">${xy.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
export const house = (x: N0, w: N0, h: N0, color: string, lit: string = N.lamp, base = 150) => {
  let out = box(x, base - h, w, h, color);
  const cols = Math.max(1, Math.floor((w - 6) / 14)), gap = (w - cols * 8) / (cols + 1);
  for (let r = 0; r * 18 + 24 < h; r++) for (let c = 0; c < cols; c++) if ((r * 7 + c * 5 + Math.round(w)) % 3) out += box(+(x + gap + c * (8 + gap)).toFixed(1), base - h + 10 + r * 18, 8, 10, lit, 1);
  return out;
};
