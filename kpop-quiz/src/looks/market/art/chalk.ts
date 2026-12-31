// Chalk drawings for the board with today's challenge: 100 × 60, lines only, in four chalks.
import type { GameState } from '../../../store';
import { line } from './draw';

const W = '#ffffff', G = '#8ce99a', R = '#ff9f9f', Y = '#ffe28a', B = '#9fd0ff';
const grid = (x: number, y: number, n: number, m: number, s: number, color = W) => line(Array.from({ length: n + 1 }, (_, i) => `M${x + i * s} ${y}v${m * s}`).join('') + Array.from({ length: m + 1 }, (_, i) => `M${x} ${y + i * s}h${n * s}`).join(''), color, 2.6);
const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

export const CHALK: Partial<Record<GameState, string>> = {
  ninja_slice: line('M22 24a28 28 0 0 0 56 0z', G, 4) + line('M38 32v6M50 36v6M62 32v6', R, 4) + line('M12 20 90 6', W, 4),
  paper_clash: line('M8 40Q10 12 36 14t28 20-22 20-34-14z', R, 4) + line('M64 30h14v-14', R, 3, 'stroke-dasharray="1 6"') + line('M71 4h14v13H71z', Y, 4),
  snake_arena: line('M6 46q14-24 28-8t28-2 14-20', G, 6) + line(ring(78, 12, 7), G, 4) + line('M76 11v.1M81 11v.1', W, 3) + line(ring(92, 34, 3), Y, 3),
  game_2048: line('M8 14h34v34H8zM52 14h34v34H52z', W, 4) + line('M19 25q6-6 11 0 1 5-11 12h12', Y, 3.4) + line('M73 24v14M73 24l-9 10h13', R, 3.4) + line('M43 6h8l-3-3M51 6l-3 3', W, 2.6),
  block_blast: line('M10 50V34h16v16zM26 50V34h16v16zM42 50V34h16v16zM58 50V34h16v16zM74 50V34h16v16z', B, 3.6) + line('M42 24V8h16v16zM58 24V8h16v16z', Y, 3.6),
  word_guess: line('M4 16h16v18H4zM23 16h16v18H23zM61 16h16v18H61z', W, 3.4) + line('M42 16h16v18H42zM80 16h16v18H80z', G, 3.4) + line('M46 26l3 3 5-7M84 26l3 3 5-7', G, 3) + line('M20 46h60', Y, 3, 'stroke-dasharray="1 8"'),
  quiz_arena: line('M36 18q0-12 14-12t14 12q0 8-9 12-5 3-5 9', Y, 6) + line('M50 52v.1', Y, 7) + line('M14 20l4 4M12 34h6M86 20l-4 4M88 34h-6', W, 3),
  real_or_fake: line('M10 10h32v40H10z', G, 4) + line('M18 30l6 7 10-14', G, 4) + line('M58 10h32v40H58z', R, 4) + line('M66 22l16 16M82 22 66 38', R, 4),
  emoji_guess: line(ring(26, 28, 18), Y, 4) + line('M19 24v.1M32 24v.1M18 34q8 7 16 0', W, 4) + line('M52 24h8M56 20v8', W, 3) + line('M70 18q0-8 9-8t9 8q0 6-9 10v6M79 44v.1', R, 4),
  sparkle_match: line('M34 8h32l14 16-30 30-30-30z', B, 4) + line('M20 24h60M34 8l8 16 8 30 8-30 8-16', W, 2.6) + line('M88 6v8M84 10h8', Y, 3),
  mini_sudoku: grid(22, 4, 6, 6, 8.6, W) + line('M48 4v52M22 21h52M22 38h52', Y, 3.6) + line('M29 10v5M59 28q5-3 5 1t-5 4h6', R, 2.6),
  flight_compass: line(ring(36, 34, 21), B, 4) + line('M16 30q20 8 40 0M36 13q-12 21 0 42 12-21 0-42', B, 2.4) + line('M20 12Q50-8 78 14', Y, 3, 'stroke-dasharray="1 7"') + line('M74 8l18 10-16 6 2-8z', W, 3.4),
  kpop_rush: line('M10 56 40 8M90 56 60 8', W, 4) + line('M50 54v-8M50 38v-7M50 24v-5', Y, 4) + line(ring(28, 14, 5), Y, 3) + line(ring(74, 12, 5), Y, 3) + line('M42 42l8-8 8 8', R, 4),
  pocket_golf: line('M70 50V8', W, 4) + line('M70 8l22 8-22 8z', R, 4) + line('M58 52q12 6 24 0', G, 4) + line(ring(18, 44, 8), W, 4) + line('M30 42q14-8 28 4', Y, 3, 'stroke-dasharray="1 7"'),
  billiards: line('M6 6h88v48H6z', G, 4) + line(ring(36, 34, 8), W, 4) + line(ring(66, 22, 8), Y, 4) + line(ring(74, 40, 8), R, 4) + line('M8 58 26 42', W, 5) + line('M46 29l10-4', W, 2.6, 'stroke-dasharray="1 5"'),
  ludo: line('M12 8h16v16H12z', B, 4) + line('M40 8h16v16H40z', Y, 4) + line('M12 36h16v16H12z', G, 4) + line('M40 36h16v16H40z', R, 4) + line('M34 6v48M10 30h48', W, 2.6, 'stroke-dasharray="1 5"') + line('M68 20l22-4 4 22-22 4z', W, 4) + line('M76 24v.1M86 34v.1M81 29v.1', Y, 5),
  cloud_cafe: line('M34 18h32l-6 36H40z', W, 4) + line('M36 30h28', R, 4) + line('M44 47v.1M50 49v.1M56 47v.1', Y, 5) + line('M54 16 62 4', B, 4) + line('M10 34q-2-10 8-10 2-8 10-4M76 30q8-6 12 2 8 0 6 8', B, 3),
  word_garden: line('M28 56V34M72 56V34', G, 4) + line(ring(28, 20, 5) + ring(28, 8, 5) + ring(28, 32, 5) + ring(16, 20, 5) + ring(40, 20, 5), R, 3) + line(ring(72, 20, 5) + ring(72, 8, 5) + ring(72, 32, 5) + ring(60, 20, 5) + ring(84, 20, 5), Y, 3) + line('M44 44h12v12H44z', W, 3),
  stack_lab: line('M30 38h20v18H30zM54 38h20v18H54z', B, 4) + line('M26 28h52v8H26z', Y, 4) + line('M38 8h22v18H38z', R, 4) + line('M46 15v.1M53 15v.1M45 20q4 3 8 0', W, 2.6),
  picture_puzzle: grid(26, 6, 5, 5, 10, W) + line('M30 14l4 4M34 14l-4 4M42 14l2 4M52 14l4 4M56 14l-4 4M32 25h2M42 25h14M66 25h2M36 35h26M46 45h6', R, 4) + line('M16 14v.1M16 26v.1M10 26v.1', Y, 4),
};
/** A star, for a challenge that joins later. */
export const ANY_CHALK = line('M50 6l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z', Y, 4);
