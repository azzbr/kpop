// The street itself, as small repeating tiles (CSS backgrounds): skyline, roofs, awnings, cobbles, snow.
// They are vector tiles, painted once by the browser, so a long street costs an iPad very little.
import { N, box, dot, fill, line, oval, star } from './draw';

const tile = (w: number, h: number, s: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${s}</svg>`)}")`;

const windows = (x: number, y: number, cols: number, rows: number, lit: string, skip: number, dx = 28, dy = 34) => {
  let out = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if ((r * 5 + c * 3 + skip) % 4 === 0) out += box(x + c * dx, y + r * dy, 11, 15, lit, 1);
  return out;
};

/** The city behind the market: two rows of roofs. */
export const skyline = () => tile(834, 520,
  fill('M0 520V120h46V84h40v36h58V60h64v60h40V96h92v34h50V40h70v90h44V88h88v40h62V64h54v56h50V92h76v428z', '#1a1d4f')
  + fill('M0 520V150h60v-34h50v44h44V90h36l22-26 22 26h30v60h120v-30h54v40h80v-56h66V80l30-26 30 26v44h70V90h50v50h70v380z', '#23266a')
  + fill('M212 64l22 26h-44zM614 54l30 26h-60z', '#343888')
  + line('M330 150v-22h14v22M470 160v-16h12v16', '#343888', 4)
  + `<g opacity=".85">${windows(20, 172, 2, 9, N.lamp, 0) + windows(74, 134, 1, 10, N.lamp, 4) + windows(170, 110, 4, 11, N.lamp, 1) + windows(300, 172, 5, 9, N.lamp, 2) + windows(446, 176, 3, 9, N.lamp, 3) + windows(560, 100, 4, 11, N.lamp, 0) + windows(690, 112, 2, 11, N.lamp, 1) + windows(778, 166, 2, 9, N.lamp, 2)}</g>`);

/** Roofs at the start of the next block of the street; every block has its own outline. */
export type Block = 'alley' | 'lane' | 'corner' | 'square' | 'craft' | 'home' | 'school';
const OUTLINE: Record<Block, string> = {
  alley: 'M0 170V74h70V40h96v34h30V56h110v30h40V30h54l10-16 10 16h54v56h60V58h110v24h40V44h96v36h54v90z',
  lane: 'M0 170V80l36-44 36 44v-8l30-36 30 36v14l40-50 40 50V66l28-34 28 34v20l44-54 44 54V74l30-38 30 38v12l40-50 40 50V70l30-36 30 36v14l42-52 42 52V72l30-36 30 36v14l34-42 34 42V76l13-16v110z',
  corner: 'M0 170V90h120V60q60-50 120 0v30h90V70h110V46h40v24h90v20h70V64q55-46 110 0v26h84v80z',
  square: 'M0 170V96q40-30 80 0V70h70v26q50-40 100 0h60V54h34V34h50v20h34v42h70q50-40 100 0V72h70v24q42-32 84 0h82v74z',
  craft: 'M0 170V86h90L150 40l60 46h70V66h80v20h60l70-52 70 52h70V60h90v26h94v84z',
  home: 'M0 170V88h60l54-46 54 46h100V62h70v26h60l64-54 64 54h70V66h84v22h40l50-44 64 44v82z',
  school: 'M0 170V84h180V56h60V30l30-18 30 18v26h60v28h200V62h80v22h194v86z',
};
/** Windows of the block, a few of them lit; each block skips other ones. */
const facade = (block: Block, lit: string) => {
  let out = '';
  for (let i = 0; i < 20; i++) for (let r = 0; r < 2; r++) {
    const on = (i * 7 + r * 5 + block.length * 3) % 5;
    if (on < 3) out += box(16 + i * 42, 106 + r * 30, 13, 17, on < 2 ? lit : '#0b0c2b', 2, on < 2 ? 'opacity=".9"' : 'opacity=".25"');
  }
  return out;
};
export const roofs = (block: Block, wall: string, lit: string = N.lamp) => {
  const top = OUTLINE[block].replace(/^M0 170V(\d+)/, 'M0 $1').replace(/v\d+z$/, 'H834');
  return tile(834, 170, fill(`${top}V170H0z`, wall) + line(top, '#fff', 2.6, 'opacity=".16"') + facade(block, lit));
};

/** An awning's edge: two stripes a tile, in one of four cuts. */
export type AwningCut = 'round' | 'point' | 'tab' | 'wave';
const EDGE: Record<AwningCut, (x: number) => string> = {
  round: x => `M${x} 0h30v24a15 14 0 0 1-30 0z`,
  point: x => `M${x} 0h30v22l-15 16-15-16z`,
  tab: x => `M${x} 0h30v32q0 6-6 6h-18q-6 0-6-6z`,
  wave: x => (x ? `M${x} 0h30v28q-15 14-30 0z` : `M${x} 0h30v28q-15-10-30 0z`),
};
export const awning = (a: string, b: string, kind: AwningCut = 'round') => tile(60, 40,
  fill(EDGE[kind](0), a) + fill(EDGE[kind](30), b)
  + `<g fill="#0b0c2b" opacity=".16"><path d="M0 0h60v5H0z"/></g>` + line('M4 13h22M34 13h22', '#fff', 2, 'opacity=".28"'));

/** The cobbles of the street, and the jigsaw paving of the puzzle lane. */
export const cobbles = (color: string) => tile(420, 190, `<g fill="${color}">${[[60, 26, 44], [190, 16, 50], [330, 34, 52], [120, 84, 56], [270, 92, 40], [392, 86, 26], [28, 128, 28], [180, 146, 54], [330, 150, 48]].map(([x, y, r]) => oval(x, y, r, r * 0.17, color)).join('')}</g>`);
export const jigsaw = (color: string) => tile(160, 120, line('M0 0h32q-6-14 8-14t8 14h64q-6 14 8 14t8-14h40M0 60h24q-6 14 8 14t8-14h72q-6-14 8-14t8 14h32M80 0v22q-14-6-14 8t14 8v22M0 60v22q14-6 14 8t-14 8v22M160 60v22q14-6 14 8t-14 8v22', color, 3));

/** Snow along the top of a roof, a sign or an awning (winter only). */
export const snowCap = () => tile(120, 22, fill('M0 0h120v9q-6 9-14 4-5 10-16 5-9-8-17-1-8 6-17-1-6 8-16 4-8-9-17-1-9 5-14-4Q4 14 0 9z', '#f6f8ff') + line('M8 4h30M60 4h44', '#d5defa', 2));

/** Little flags over the party square. */
export const bunting = () => tile(240, 44, line('M0 4q60 14 120 0t120 0', '#0a0b26', 3) + [N.red, N.cream, N.mint, N.pink, N.lamp, N.blue].map((c, i) => fill(`M${i * 40 + 6} ${7 + (i % 3 === 1 ? 4 : 1)}h26l-13 26z`, c)).join(''));
/** A string of small bulbs. */
export const bulbs = () => tile(96, 34, line('M0 6q48 16 96 0', '#0a0b26', 3) + [N.glow, N.coral, N.pale].map((c, i) => dot(16 + i * 32, 12 + (i === 1 ? 4 : 0) + 4, 9, c, 'opacity=".22"') + dot(16 + i * 32, 12 + (i === 1 ? 4 : 0) + 4, 5, c)).join(''));
/** The night sky over everything. */
export const starfield = () => tile(417, 300, `<g fill="#fff">${[[60, 50, 2], [150, 116, 1.5], [330, 26, 2], [250, 88, 1.3], [390, 140, 1.7], [24, 190, 1.4], [200, 220, 1.6], [300, 180, 1.2], [110, 270, 1.8], [370, 250, 1.4]].map(([x, y, r]) => dot(x, y, r, '#fff', 'opacity=".85"')).join('')}</g>` + star(214, 40, 0.22, N.glow));
