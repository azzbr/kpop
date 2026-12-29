// The six kinds of pet at their five stages, and the cloud cat who keeps the place when there is no pet
// yet. All lie on something at y = 138 (a crate, an awning) in a 170 × 150 drawing, asleep or awake.
import { N, at, ball, box, cut, dot, fill, line, oval, spark, star } from './draw';

const INK = '#3a2140';
const shut = (x: number, y: number, gap: number) => line(`M${x - gap - 6} ${y}q6 6 12 0M${x + gap - 6} ${y}q6 6 12 0`, INK, 4);
const wide = (x: number, y: number, gap: number) => [-gap, gap].map(d => oval(x + d, y, 4.6, 6, INK) + dot(x + d + 1.6, y - 2.4, 1.9, '#fff')).join('');
const eyes = (x: number, y: number, gap: number, awake: boolean) => (awake ? `<g class="nm-blink">${wide(x, y, gap)}</g>` : shut(x, y, gap));
const cheeks = (x: number, y: number, gap: number) => oval(x - gap, y, 5, 3.4, '#ff8fa8', 'opacity=".65"') + oval(x + gap, y, 5, 3.4, '#ff8fa8', 'opacity=".65"');
const smile = (x: number, y: number, awake: boolean) => (awake ? fill(`M${x - 6} ${y}h12q-1 8-6 8t-6-8z`, '#a83252') + fill(`M${x - 3} ${y + 5}q3-3 6 0-1 3-3 3t-3-3z`, '#ff8fa8') : line(`M${x - 5} ${y}q2.500 4 5 0 2.500 4 5 0`, INK, 2.6));

interface Coat { main: string; edge: string; light: string }
const COATS: Record<string, Coat> = {
  chick: { main: '#ffe14d', edge: '#b97a10', light: '#fff4b0' },
  dragon: { main: '#58cf92', edge: '#1a6b48', light: '#d9f7b0' },
  bunny: { main: '#ffe3ef', edge: '#b0608c', light: '#ffffff' },
  kitty: { main: '#ffb06b', edge: '#a0511c', light: '#ffe6cb' },
  puppy: { main: '#e0ac74', edge: '#7a4a22', light: '#fff0d9' },
  unicorn: { main: '#f1e9ff', edge: '#7a5bb8', light: '#ffffff' },
};

/** Behind the head: tail, wings, back. */
function back(kind: string, c: Coat, w: number, awake: boolean) {
  const end = 88 + w; // the far end of the body
  switch (kind) {
    case 'chick': return cut(`M${end - 6} 112q16-14 22-8-2 6-6 8 8 2 6 8-14 4-22 2z`, c.main, c.edge);
    case 'dragon': return line(`M${end - 8} 128q30 6 32-22`, c.edge, 17) + line(`M${end - 8} 128q30 6 32-22`, c.main, 9) + cut(`M${end + 14} 108l10-20 10 20z`, N.lilac, '#5a2199', 3)
      + cut(`M${96 + w * 0.1} 92q6-34 40-36-8 10-6 18-8 0-10 8-8-2-12 10z`, N.lilac, '#5a2199', 3.4);
    case 'bunny': return ball(end - 2, 116, 13, '#fff', c.edge);
    case 'kitty': return line(`M${end - 10} 130q34 4 26-26-4-12-14-6`, c.edge, 17) + line(`M${end - 10} 130q34 4 26-26-4-12-14-6`, c.main, 9);
    case 'puppy': return `<g class="${awake ? 'nm-wag' : ''}">${line(`M${end - 8} 116q18-4 16-26`, c.edge, 16) + line(`M${end - 8} 116q18-4 16-26`, c.main, 8)}</g>`;
    default: return ['#ff8cc3', '#7cbcff', '#5fe0b5'].map((k, i) => line(`M${end - 8} ${110 + i * 8}q${26 - i * 3}-${8 - i * 4} ${22 - i * 2} ${20 - i * 4}`, k, 9)).join('');
  }
}
/** On the back: stripes, spikes, patches. */
function coat(kind: string, w: number) {
  const x = 90 + w * 0.15;
  switch (kind) {
    case 'chick': return cut(`M${x - 8} 106q18-10 30 4-8 14-22 10-8-4-8-14z`, '#ffcf33', '#b97a10', 3.4);
    case 'dragon': return [0, 1, 2].map(i => cut(`M${x + 4 + i * w * 0.28} ${84 + i * i * 4}l7-13 9 14z`, N.lamp, '#a5621c', 3)).join('');
    case 'kitty': return line(`M${x + 2} 86v13M${x + 14} 87v14M${x + 26} 92v11`, '#e07f33', 6);
    case 'puppy': return oval(x + 16, 100, 13, 9, '#a86b35');
    case 'unicorn': return star(x + 16, 108, 0.9, '#ff8cc3');
    default: return '';
  }
}
function head(kind: string, c: Coat, r: number, awake: boolean) {
  const x = 58, y = 136 - r;
  const base = ball(x, y, r, c.main, c.edge);
  const look = (up = 0, gap = 12) => eyes(x, y + up, gap, awake) + cheeks(x, y + up + 10, gap + 8);
  switch (kind) {
    case 'chick': return cut(`M${x - 4} ${y - r + 3}q-10-12-2-18 2 4 6 5 2-8 10-8-3 6 1 9 4 0 6 4-4 9-9 9z`, '#ffcf33', c.edge, 3.4) + base + look(-2) + cut(`M${x - 8} ${y + 6}h16l-8 ${awake ? 11 : 8}z`, '#ff9a3c', '#a0511c', 3);
    case 'dragon': return cut(`M${x - 20} ${y - r + 10}q-8-14-2-22 10 4 14 16z`, N.cream, '#a5621c', 3) + cut(`M${x + 20} ${y - r + 10}q8-14 2-22-10 4-14 16z`, N.cream, '#a5621c', 3) + base
      + oval(x, y + 14, 18, 11, c.light) + dot(x - 6, y + 10, 2, c.edge) + dot(x + 6, y + 10, 2, c.edge) + look(-3, 13) + smile(x, y + 15, awake);
    case 'bunny': {
      const ear = awake ? `M${x - 8} ${y - r + 6}q-22-40-8-46 14 2 16 42z` : `M${x - 16} ${y - r + 10}q-34-10-34 14 8 14 30-2z`;
      const ear2 = awake ? `M${x + 8} ${y - r + 6}q22-40 8-46-14 2-16 42z` : `M${x + 14} ${y - r + 8}q32-16 38 6-4 16-30 4z`;
      return cut(ear, c.main, c.edge) + cut(ear2, c.main, c.edge) + base + look() + fill(`M${x - 4} ${y + 6}h8l-4 5z`, '#e0608c') + smile(x, y + 13, awake);
    }
    case 'kitty': return cut(`M${x - r + 3} ${y - 8}l-2-26 24 12zM${x + r - 3} ${y - 8}l2-26-24 12z`, c.main, c.edge) + fill(`M${x - r + 7} ${y - 17}l-1-10 10 6zM${x + r - 7} ${y - 17}l1-10-10 6z`, '#ff9db5') + base
      + line(`M${x} ${y - r + 5}v9M${x - 9} ${y - r + 7}v6M${x + 9} ${y - r + 7}v6`, '#e07f33', 4.6) + oval(x, y + 12, 13, 9, c.light) + look(-1) + fill(`M${x - 4} ${y + 6}h8l-4 5z`, '#e0608c') + smile(x, y + 13, awake)
      + line(`M${x - 24} ${y + 8}l-14-3M${x - 24} ${y + 14}l-14 3M${x + 24} ${y + 8}l14-3M${x + 24} ${y + 14}l14 3`, c.edge, 2.2);
    case 'puppy': return base + oval(x + 12, y - 3, 11, 12, '#a86b35') + cut(`M${x - r + 8} ${y - r + 10}q-20-2-22 ${awake ? 22 : 30} 4 12 14 4 6-14 14-22z`, '#a86b35', c.edge) + cut(`M${x + r - 8} ${y - r + 10}q20-2 22 ${awake ? 22 : 30}-4 12-14 4-6-14-14-22z`, '#a86b35', c.edge)
      + oval(x, y + 13, 15, 11, c.light) + look(-3) + oval(x, y + 7, 6, 4.4, INK) + smile(x, y + 14, awake);
    default: return cut(`M${x - 22} ${y - r + 12}l-4-18 17 8zM${x + 22} ${y - r + 12}l4-18-17 8z`, c.main, c.edge) + base + cut(`M${x - 7} ${y - r + 4}L${x} ${y - r - 28}l7 32z`, N.lamp, '#a5621c', 3.4) + line(`M${x - 4} ${y - r - 6}l8-3M${x - 2} ${y - r - 15}l5-2`, '#a5621c', 2.4)
      + fill(`M${x + 6} ${y - r + 1}q22-4 28 18 8 6 4 18 8 10-2 20-12-8-8-22-12-10-22-34z`, '#ff8cc3') + fill(`M${x + 12} ${y - r + 3}q14 2 18 16 6 8 2 17-10-8-10-17-8-6-10-16z`, '#7cbcff')
      + oval(x - 2, y + 14, 15, 10, '#ffe3ef') + look(-2) + dot(x - 6, y + 11, 1.8, INK) + dot(x + 3, y + 11, 1.8, INK) + smile(x - 1, y + 16, awake);
  }
}

/** Stage 0: an egg in its nest, or a basket with someone small inside. */
function nest(kind: string, awake: boolean) {
  const c = COATS[kind];
  if (kind === 'kitty') return ball(85, 102, 34, '#ff8cc3', '#96306a') + line('M56 90q30-20 58 4M52 104q32-24 66 0M58 120q26-22 56-4M74 72q-14 30 4 62M98 71q12 32-6 64', '#ffc4e1', 4) + line('M112 126q26 12 34-2t10 8', '#ff8cc3', 5)
    + cut('M62 78l-6-20 20 10zM108 78l6-20-20 10z', c.main, c.edge) + eyes(85, 100, 12, awake) + cheeks(85, 110, 20) + smile(85, 111, awake);
  if (kind === 'bunny' || kind === 'puppy') return at(85, 0, (kind === 'bunny'
    ? cut(awake ? 'M-14 74q-22-42-6-48 14 4 14 46z' : 'M-18 82q-36-14-34 10 8 14 34 2z', c.main, c.edge) + cut('M14 74q22-42 6-48-14 4-14 46z', c.main, c.edge)
    : cut('M-20 76q-20 2-20 26 8 8 16-2zM20 76q20 2 20 26-8 8-16-2z', '#a86b35', c.edge)) + ball(0, 92, 26, c.main, c.edge) + eyes(0, 90, 10, awake) + cheeks(0, 98, 17) + (kind === 'puppy' ? oval(0, 97, 5, 3.6, INK) : fill('M-4 95h8l-4 5z', '#e0608c')))
    + cut('M40 104h90l-8 34H48z', '#c9804a', '#6b3a1c') + line('M46 115h78M50 126h70M62 106l3 30M85 106v30M108 106l-3 30', '#8f5426', 3) + box(36, 100, 98, 11, '#e0a163', 5) + fill('M52 104q14 14 30 2t36 2v-6H52z', N.mint);
  const spots = kind === 'dragon' ? line('M64 84q8 8 16 0M88 80q8 8 16 0M72 100q8 8 16 0M94 98q6 8 14 2', '#1a6b48', 3, 'opacity=".5"') : kind === 'unicorn' ? star(70, 82, 0.8, '#ff8cc3') + star(100, 92, 0.6, '#7cbcff') + star(84, 70, 0.5, '#5fe0b5') : dot(68, 82, 6, '#ffb84d') + dot(100, 78, 5, '#ffb84d') + dot(106, 98, 4, '#ffb84d');
  return cut('M85 44c22 0 36 34 36 58s-16 34-36 34-36-10-36-34 14-58 36-58z', kind === 'chick' ? '#fff4d6' : c.main, c.edge) + spots + line('M64 66q6-12 14-14', '#fff', 5, 'opacity=".8"') + eyes(85, 98, 11, awake) + cheeks(85, 107, 19) + smile(85, 108, awake)
    + fill('M30 128q4-10 14-6 4-8 14-2 10-6 18 0 10-6 18 0 10-6 16 2 12-4 14 6 14-2 14 10H30z', '#e8b35a') + line('M38 130l14 6M60 126l8 10M88 126l-4 10M112 126l-12 10M130 130l-14 6', '#a8743a', 3);
}

/** The crown sits lower between long ears, and a unicorn's horn comes through the middle of it. */
function crownOn(kind: string, crown: string, top: number, awake: boolean) {
  if (!crown) return '';
  if (kind === 'unicorn') return at(0, 6, crown) + cut(`M52 ${top + 2}L58 ${top - 36}l6 38z`, '#ffe2a0', '#a5621c', 3.4) + line(`M55 ${top - 12}l7-3M56 ${top - 21}l4-2`, '#a5621c', 2.4);
  return kind === 'bunny' ? at(0, awake ? 6 : 4, crown) : crown;
}

/** A pet as SVG text. `stage` 0 (egg) to 4 (with a crown). */
export function pet(species: string, stage: number, awake: boolean): string {
  const kind = species in COATS ? species : 'kitty', c = COATS[kind];
  if (stage <= 0) return nest(kind, awake);
  // A baby is mostly head; it grows a body, then a scarf, then a crown.
  const [scale, w, r] = [[0.78, 36, 31], [0.9, 44, 32], [1, 54, 32], [1.05, 58, 33]][Math.min(stage, 4) - 1];
  const crown = stage >= 4 ? cut(`M36 ${138 - r * 2 - 2}v-20l10 9 12-15 12 15 10-9v20z`, N.lamp, '#8a4a12', 4) + dot(58, 138 - r * 2 - 9, 3.6, N.red) : '';
  const scarf = stage >= 3 ? line(`M66 128q22-2 24-22`, '#7c1830', 13) + line(`M66 128q22-2 24-22`, N.red, 7) + line('M72 126l3 0M84 118l2-2', N.cream, 6) : '';
  const shine = stage >= 4 ? spark(150, 70, 0.9, N.glow) + spark(18, 78, 0.7, N.glow) : '';
  const body = `<path d="M${88 - w} 138q-4-54 ${w} -56t${w} 56z" fill="${c.main}" stroke="${c.edge}" stroke-width="4" stroke-linejoin="round"/>`;
  const all = back(kind, c, w, awake) + body + coat(kind, w) + scarf + `<g class="nm-pet-head">${head(kind, c, r, awake) + crownOn(kind, crown, 136 - r * 2, awake)}</g>`
    + oval(54, 136, 9, 5, c.light, `stroke="${c.edge}" stroke-width="3"`) + oval(78, 137, 9, 5, c.light, `stroke="${c.edge}" stroke-width="3"`);
  return at(85 - 85 * scale + (stage < 3 ? -2 : 0), 138 - 138 * scale, all, scale) + shine;
}

/** The cloud cat: a small cloud that decided to be a cat. */
export function cloudCat(awake: boolean): string {
  return '<g class="nm-pet-head">' + fill('M44 92 38 58l28 20zM94 80l24-22 4 32z', '#f3f0ff') + fill('M47 82l-3-13 11 8zM106 78l8-8 1 12z', '#ffc4e1')
    + fill('M22 138q-14-14 2-28 0-28 28-26 16-18 40-6 28-6 36 16 26 6 16 30 2 10-8 14z', '#d5cdf5') + fill('M22 132q-12-12 4-24 0-26 26-24 16-18 40-6 28-6 36 16 24 6 14 28-2 8-10 10-54 6-110 0z', '#f6f3ff')
    + (awake ? `<g class="nm-blink">${wide(80, 110, 17)}</g>` : line('M56 109q7 6 14 0M90 109q7 6 14 0', '#3a2f66', 5)) + cheeks(80, 120, 27)
    + (awake ? smile(80, 118, true) : line('M75 119q2.500 4 5 0 2.500 4 5 0', '#3a2f66', 3.4)) + '</g>'
    + `<g class="${awake ? 'nm-wag' : ''}">${line('M136 130q20 2 22-16', '#d5cdf5', 14) + line('M136 128q20 2 22-14', '#f6f3ff', 11)}</g>`;
}
