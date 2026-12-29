// What the day's featured stall sells: Bop holds one big thing from the game, and six smaller goods
// stand on the shelves. One entry for each game that can be featured (homeLogic SHOWPIECES).
import type { GameState } from '../../../store';
import { N, GEMS, at, ball, box, coin, cut, dot, face, fill, flip, gem, line, oval, slab, spark, star } from './draw';

/** Held things are drawn round 0,0 with the hand just below, about 110 across. */
const diamond = '<g stroke-linejoin="round"><path d="M-32-46h64l28 30L0 52-60-16z" fill="#5bb4ff" stroke="#164a9c" stroke-width="7"/>'
  + '<path d="M-32-46-14-16 0 52-60-16z" fill="#8accff"/><path d="M32-46 14-16 0 52 60-16z" fill="#2f8df0"/><path d="M-14-16h28L0 52z" fill="#5bb4ff"/><path d="M-32-46-14-16 0-46 14-16 32-46z" fill="#c9e8ff"/>'
  + '<path d="M-32-46h64l28 30L0 52-60-16z" fill="none" stroke="#164a9c" stroke-width="7"/></g>' + spark(48, -52, 1.7) + spark(-56, -46, 0.9);

const shoe = flip(4, 8,
  fill('M-56-30q-30-8-42-30 26 4 40 10-14-14-16-28 26 14 36 34z', '#fff') + line('M-88-54q22 6 34 20M-68-70q14 12 20 28', '#c9d6ff', 4)
  + cut('M-60 22v-54q16 12 32 2l12-10 40 34q34 6 40 28z', N.red, '#7c1830', 6) + line('M0-22-12-10M14-10 2 2M28 2 16 14', '#fff', 6)
  + cut('M-64 20H70q8 0 8 10t-12 12H-54q-14 0-14-12z', N.cream, '#7c1830', 6) + line('M-40 32h84', '#e8912c', 5), 0.94);

const melonSlice = at(0, 2, cut('M-62-28A66 66 0 0 0 62-28z', '#2f9e5b', '#0d4a2c', 7) + fill('M-52-26A56 56 0 0 0 52-26z', '#e9ffd8') + fill('M-45-26A48 48 0 0 0 45-26z', '#ff5a6b')
  + fill('M-45-26A48 48 0 0 0-14 18 62 62 0 0 1-26-26z', '#ff8c94') + line('M-18-10l2 7M2-8v8M22-12l-2 7M-6 10l1 5M12 8l-1 5', '#4a1024', 5), 1.05, -14) + spark(54, -50, 1.4) + dot(-50, -52, 6, '#ff5a6b') + dot(-34, -64, 4, '#ff8c94');

const compass = ball(0, -2, 52, '#ffc56b', '#8a4a12', 7) + dot(0, -2, 38, '#12325e') + line('M0-34v6M0 24v6M-32-2h6M26-2h6', N.glow, 5)
  + at(0, -2, cut('M0-30 10 0H-10z', N.coral, '#7c1830', 3) + cut('M0 30 10 0H-10z', '#fff', '#8893c9', 3) + dot(0, 0, 5, N.lamp), 1, 32)
  + box(-9, -68, 18, 14, '#ffc56b', 4) + line('M-26-32q10-12 26-12', '#fff', 5, 'opacity=".55"');

const flag = line('M-34 60V-62', N.plank, 11) + line('M-37 56V-58', N.wood, 4) + dot(-34, -64, 9, N.lamp)
  + cut('M-28-54Q0-70 26-54t48-4l-14 28 14 26Q50 8 26-8t-54 0z', '#ff8a5c', '#8f3413', 6) + fill('M-22-48Q0-62 26-48t36-2l-3 8q-14 6-36-4t-45 6z', '#ffb08c') + face(16, -26, 1.5, '#4a1408');

const tower = slab(-48, 22, 96, 22, '#eab308', '#7a5200', 6, 5) + line('M-30 33h20M6 33h26', '#a87c00', 4) + at(-6, -2, slab(-22, -22, 44, 44, '#3b82f6', '#123c86', 8, 5) + face(0, 2, 1.2, '#fff'), 1, -7)
  + at(4, -44, cut('M-34 16Q-26-20 0-20T34 16z', '#84cc16', '#35620a', 5) + face(0, 4, 1.1, '#1d3a06'), 1, 5) + spark(48, -40, 1.1);

const robot = line('M0-50V-64', '#7f8fc9', 6) + dot(0, -68, 8, N.lamp) + slab(-36, -52, 72, 50, '#cfe0ff', '#3a4f96', 15, 6) + box(-25, -41, 50, 28, N.ink, 9)
  + line('M-10-31v7M10-31v7', '#7ff5dd', 6) + slab(-26, 2, 52, 40, '#7aa2ff', '#2a4590', 10, 6) + dot(0, 21, 9, N.lamp) + line('M-28 12q-20 4-20 20M28 12q20 0 24-18', '#3a4f96', 9) + line('M-44-34v16M44-34v16', '#3a4f96', 7);

/** Small goods stand on 0,0: up to 46 wide and high. */
const G: Record<string, string> = {
  coins: coin(-10, -9, 9) + coin(9, -9, 9) + coin(0, -24, 9),
  magnet: line('M-14-4v-16a14 14 0 0 1 28 0v16', '#7c1830', 15) + line('M-14-6v-14a14 14 0 0 1 28 0v14', N.coral, 9) + line('M-14-4v-2M14-4v-2', '#fff', 9),
  heart: cut('M0-3C-26-18-23-38-11-37-4-36.500-1-32 0-29 1-32 4-36.500 11-37 23-38 26-18 0-3z', '#ff6b81', '#8f1c45') + line('M-14-27q0-4 4-5', '#ffd0d8', 4),
  shield: cut('M-18-36h36v18Q16-6 0-2-16-6-18-18z', N.blue, '#164a9c') + star(0, -20, 0.85, '#fff'),
  cone: cut('M-6-38H6L16-6h-32z', '#ff8a3c', '#8f3413') + line('M-9-21H9', '#fff', 6) + slab(-22, -7, 44, 6, '#ff8a3c', '#8f3413', 3),
  clock: ball(0, -19, 17, N.cream, '#7a4424') + line('M0-29v10l7 5', '#7a4424', 4),
  orange: ball(0, -18, 17, '#ffa03c', '#983c00') + fill('M0-34q8-12 20-8-6 12-20 8z', '#4fc46a') + line('M-9-24q3-5 8-5', '#ffe0b0', 4),
  melon: cut('M-24-26h48a24 24 0 0 1-48 0z', '#2f9e5b', '#0d4a2c') + fill('M-19-26h38a19 19 0 0 1-38 0z', '#ff5a6b') + line('M-8-19v4M0-16v4M8-19v4', '#4a1024', 3),
  kiwi: ball(0, -17, 16, '#9bdc5a', '#6b4a1c', 5) + dot(0, -17, 5, '#f3ffd9') + line('M0-28v2M0-8v2M-11-17h2M9-17h2M-8-25l1 1M8-25l-1 1M-8-9l1-1M8-9l-1-1', '#24440c', 2.6),
  lemon: cut('M-24-18q4-2 6-6 6-11 18-11t18 11q2 4 6 6-4 2-6 6-6 10-18 10t-18-10q-2-4-6-6z', '#ffe14d', '#a56a00') + line('M-9-25q4-4 9-4', '#fffbd0', 4),
  berry: cut('M0-2Q-20-14-17-28q8-7 17-3 9-4 17 3Q20-14 0-2z', '#ff4f66', '#8f1c45') + fill('M0-28q-12 0-14-8 9 2 11-4 3 4 3 6 0-2 3-6 2 6 11 4-2 8-14 8z', '#4fc46a') + line('M-7-20v2M7-20v2M0-13v2', '#ffe2a0', 3),
  globe: ball(0, -25, 17, '#2c86c9', '#123c6e') + fill('M-12-31q8-8 16-3 0 7-6 7-3 7-10 2zM4-20q6-6 11 0-3 8-9 9z', N.leaf) + line('M-14-10Q8-4 18-22M0-7v4M-12-2h24', N.wood, 4),
  plane: cut('M-24-20 24-38 6-4-2-16z', '#ff8a5c', '#8f3413') + line('M-2-16 24-38', '#8f3413', 3),
  roll: slab(-22, -18, 44, 15, '#f3dcae', '#8a5a2a', 7) + dot(22, -10.500, 7, '#d9b57c') + slab(-15, -33, 38, 14, '#fff1cf', '#8a5a2a', 7) + box(-3, -33, 7, 14, N.coral),
  dial: ball(0, -18, 17, N.lamp, '#8a4a12') + dot(0, -18, 10, '#12325e') + line('M-4-12 4-24', N.coral, 4),
  bag: line('M-9-28v-7h18v7', '#6b3a1c', 4) + slab(-23, -29, 46, 27, '#c9804a', '#6b3a1c', 6) + box(-13, -29, 5, 27, N.glow) + box(8, -29, 5, 27, N.glow),
  flagS: line('M-14-2v-36', N.plank, 5) + cut('M-12-38 20-28-12-16z', N.mint, '#0a5c44'),
  tokenA: slab(-17, -36, 34, 34, '#ff8a5c', '#8f3413', 9) + face(0, -19, 0.95, '#4a1408'),
  tokenB: slab(-17, -36, 34, 34, '#5f8dff', '#1b3a96', 9) + face(0, -19, 0.95, '#0a1c55'),
  tokenC: slab(-17, -36, 34, 34, N.pink, '#96306a', 9) + face(0, -19, 0.95, '#4a0c33'),
  crown: cut('M-22-4v-26l11 10L0-36l11 16 11-10v26z', N.lamp, '#8a4a12') + dot(0, -12, 4, N.coral),
  scissors: ball(-9, -8, 6, 'none', '#ff8cc3', 5) + ball(9, -8, 6, 'none', '#ff8cc3', 5) + line('M-6-13 9-38M6-13-9-38', '#dfe6ff', 5),
  pot: cut('M-18-26h36l-4 24h-28z', '#dfe6ff', '#55619a') + fill('M-20-30h40v8q-6 0-6 8t-7 0-7-6-7 4-6-6-7 0z', N.mint),
  cubeA: slab(-18, -38, 36, 36, '#f97316', '#8a3205', 7) + face(0, -20, 1, '#3a1402'),
  cubeB: slab(-18, -38, 36, 36, '#22c55e', '#0b5f2c', 7) + face(0, -20, 1, '#053418'),
  jelly: cut('M-22-3q-2-28 8-31h28q10 3 8 31z', '#f97a9c', '#96224a') + face(0, -17, 1, '#4a0c26') + line('M-14-27q3-3 9-3', '#ffd4e0', 4),
  hill: cut('M-26-3Q-18-34 0-34T26-3z', '#a3e635', '#46700c') + face(0, -15, 1, '#22400a'),
  tall: slab(-13, -44, 26, 42, '#14b8a6', '#065f56', 6) + face(0, -28, 0.9, '#03322d'),
  planks: slab(-25, -13, 50, 10, '#eab308', '#7a5200', 4) + slab(-20, -26, 46, 10, '#a855f7', '#4c1590', 4) + slab(-24, -39, 40, 10, '#eab308', '#7a5200', 4),
  gear: at(0, -20, `<g fill="#aebcf0">${[0, 45, 90, 135].map(a => `<rect x="-5" y="-20" width="10" height="40" rx="3" transform="rotate(${a})"/>`).join('')}</g>` + ball(0, 0, 13, '#cfd9ff', '#55619a') + dot(0, 0, 5, N.plum)),
  cell: slab(-12, -36, 24, 34, '#4ee391', '#0a6b42', 5) + box(-5, -43, 10, 6, '#cfd9ff', 2) + fill('M2-31-7-18h6l-3 12L6-20H0z', '#fff'),
  bulb: ball(0, -25, 13, N.glow, '#a56a00') + slab(-7, -12, 14, 10, '#aebcf0', '#55619a', 3, 3) + line('M-4-25l4 4 4-4', '#a56a00', 3),
  head: line('M0-35v-6', '#7f8fc9', 4) + dot(0, -43, 4, N.coral) + slab(-20, -35, 40, 32, '#cfe0ff', '#3a4f96', 9) + box(-13, -28, 26, 17, N.ink, 5) + line('M-5-22v4M5-22v4', '#7ff5dd', 4),
  bolt: at(0, -20, cut('M-9-18H9l8 14-8 14H-9l-8-14z', '#8e9fe0', '#3a4f96') + dot(0, -4, 7, N.plum)),
  block: cut('M-24-32h14q0 5 5 5t5-5h24v28H-24z', N.violet, '#33207a') + line('M-14-15h16M-4-21l6 6-6 6', '#fff', 4),
};
const gems = (n: keyof typeof GEMS) => gem(n, 0, -23, 0.95);

interface Stock { /** In Bop's hand. */ held: string; /** Top left (2), low left, top right (2), low right. */ goods: string[]; /** One friendly line on the counter. */ line: string }

export const STOCK: Partial<Record<GameState, Stock>> = {
  sparkle_match: { held: diamond, goods: [gems('ruby'), gems('sapphire'), gems('topaz'), gems('amethyst'), gems('emerald'), gems('amber')], line: 'Fresh gems tonight. Match three or more and watch them fall!' },
  kpop_rush: { held: shoe, goods: [G.coins, G.magnet, G.cone, G.heart, G.shield, G.coins], line: 'Lace up and run. How far down the street can you get?' },
  ninja_slice: { held: melonSlice, goods: [G.orange, G.kiwi, G.melon, G.berry, G.lemon, G.clock], line: 'Ripe fruit, flying your way. One swipe, a big slice!' },
  flight_compass: { held: compass, goods: [G.globe, G.roll, G.bag, G.plane, G.dial, G.globe], line: 'Pick a direction and fly. The whole world is on the map!' },
  paper_clash: { held: flag, goods: [G.tokenA, G.scissors, G.pot, G.crown, G.tokenB, G.tokenC], line: 'Draw a loop, grab the land and fly your flag!' },
  stack_lab: { held: tower, goods: [G.cubeA, G.tall, G.planks, G.jelly, G.cubeB, G.hill], line: 'Wobbly blocks for sale. How tall can you build?' },
  robo_quest: { held: robot, goods: [G.gear, G.cell, G.block, G.bulb, G.head, G.bolt], line: 'A little robot needs you. Snap the blocks and guide it home!' },
};
/** For a game that joins the featured ones before its stall is stocked. */
export const ANY_STOCK: Stock = { held: star(0, -4, 3.8, N.lamp, '#8a4a12') + spark(46, -44, 1.3), goods: [G.crown, G.coins, G.heart, G.bulb, G.flagS, G.clock], line: 'Come and play. This one is special tonight!' };

/** A shelf wall, 150 × 150: two boards with goods on them, seen from the left or the right of Bop. */
export const shelves = (goods: string[], right: boolean) => {
  const a = right ? [44, 104] : [46, 106], b = right ? 92 : 58;
  return oval(75, 70, 80, 74, 'url(#nm-lamp)', 'opacity=".5"')
    + box(0, 62, 150, 10, '#7a3159') + box(0, 72, 150, 4, '#5a2246') + box(right ? 26 : 0, 138, 124, 10, '#7a3159') + box(right ? 26 : 0, 148, 124, 4, '#5a2246')
    + at(a[0], 62, goods[0], 1.05) + at(a[1], 62, goods[1], 1.05) + at(b, 138, goods[2], 1.05);
};
