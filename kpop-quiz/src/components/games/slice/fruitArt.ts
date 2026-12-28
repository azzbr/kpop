// Ninja Slice's own drawings: every fruit's outside and its cut face, the ink bomb, the clock, the
// storm fruit and the juice splashes. Everything is painted once into small canvases (sprites) and
// copied from there each frame, so a full screen of fruit stays cheap.
//
// Fruit are drawn in "body" units: the middle is 0,0 and the body is about 1 in radius, y down.
import type { FruitId, Kind } from '../ninjaSliceLogic';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

interface Look {
  /** Half width and half height of the body (for the cut face). */
  a: number; b: number;
  juice: string; juiceDark: string;
  skin: (c: Ctx) => void;
  /** The cut face, inside a circle of radius 1. */
  face: (c: Ctx) => void;
}

const circle = (c: Ctx, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); };

function round(c: Ctx, stops: [number, string][], x = -0.32, y = -0.38, r = 1.45) {
  const g = c.createRadialGradient(x, y, 0.05, x * 0.4, y * 0.4, r);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

/** Light from the top left, a soft shadow at the bottom right: makes any body look round. */
function shade(c: Ctx, body: () => void, gloss = 0.55) {
  c.save();
  body(); c.clip();
  const dark = c.createRadialGradient(-0.25, -0.3, 0.55, -0.1, -0.12, 1.32);
  dark.addColorStop(0, 'rgba(20,0,40,0)'); dark.addColorStop(0.62, 'rgba(20,0,40,0.10)'); dark.addColorStop(1, 'rgba(20,0,40,0.55)');
  c.fillStyle = dark; c.fillRect(-2, -2, 4, 4);
  const rim = c.createRadialGradient(-0.08, -0.1, 0.86, -0.08, -0.1, 1.1);
  rim.addColorStop(0, 'rgba(255,255,255,0)'); rim.addColorStop(1, 'rgba(255,214,170,0.35)');
  c.fillStyle = rim; c.fillRect(-2, -2, 4, 4);
  if (gloss) {
    c.save(); c.translate(-0.4, -0.5); c.rotate(-0.7);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 0.42);
    g.addColorStop(0, `rgba(255,255,255,${gloss})`); g.addColorStop(0.55, `rgba(255,255,255,${gloss * 0.45})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.scale(1.25, 0.62); c.fillStyle = g; circle(c, 0, 0, 0.42); c.fill();
    c.restore();
  }
  c.restore();
}

function leaf(c: Ctx, x: number, y: number, len: number, wide: number, rot: number, light = '#69db7c', dark = '#2b8a3e') {
  c.save(); c.translate(x, y); c.rotate(rot);
  const g = c.createLinearGradient(0, -wide, 0, wide); g.addColorStop(0, light); g.addColorStop(1, dark);
  c.fillStyle = g;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.45, -wide * 1.5, len, 0); c.quadraticCurveTo(len * 0.45, wide * 1.5, 0, 0); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(len * 0.08, 0); c.lineTo(len * 0.86, 0); c.stroke();
  c.restore();
}

const seed = (c: Ctx, x: number, y: number, rot: number, len: number, wide: number, color: string) => { c.fillStyle = color; oval(c, x, y, wide, len, rot); c.fill(); };

const berry = (c: Ctx) => {
  c.beginPath(); c.moveTo(0, 1.04);
  c.bezierCurveTo(-0.55, 0.86, -1.02, 0.1, -0.86, -0.42); c.bezierCurveTo(-0.72, -0.86, -0.28, -0.84, 0, -0.7);
  c.bezierCurveTo(0.28, -0.84, 0.72, -0.86, 0.86, -0.42); c.bezierCurveTo(1.02, 0.1, 0.55, 0.86, 0, 1.04); c.closePath();
};
const appleBody = (c: Ctx) => {
  c.beginPath(); c.moveTo(0, -0.7);
  c.bezierCurveTo(0.3, -1.02, 1.02, -0.92, 1, -0.12); c.bezierCurveTo(0.98, 0.55, 0.58, 1.02, 0.26, 0.98); c.quadraticCurveTo(0, 0.88, -0.26, 0.98);
  c.bezierCurveTo(-0.58, 1.02, -0.98, 0.55, -1, -0.12); c.bezierCurveTo(-1.02, -0.92, -0.3, -1.02, 0, -0.7); c.closePath();
};

export const LOOKS: Record<FruitId, Look> = {
  watermelon: {
    a: 1, b: 1, juice: '#ff4d5e', juiceDark: '#d6293f',
    skin: c => {
      const body = () => circle(c, 0, 0, 1);
      c.fillStyle = round(c, [[0, '#8ce99a'], [0.5, '#40c057'], [1, '#2b8a3e']]); body(); c.fill();
      c.save(); body(); c.clip();
      c.strokeStyle = '#1b6b33'; c.lineJoin = 'round'; c.lineCap = 'round';
      for (const k of [-0.86, -0.5, -0.06, 0.4, 0.8]) {
        c.lineWidth = 0.17 - Math.abs(k) * 0.07;
        c.beginPath();
        for (let i = 0; i <= 14; i++) { const y = -1.05 + i * 0.15, x = k * Math.sqrt(Math.max(0, 1.1 - y * y)) + (i % 2 ? 0.045 : -0.045); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
        c.stroke();
      }
      c.restore();
      shade(c, body);
      c.strokeStyle = '#5c940d'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(0, -0.97); c.quadraticCurveTo(0.06, -1.14, 0.2, -1.12); c.stroke();
    },
    face: c => {
      c.fillStyle = '#2b8a3e'; circle(c, 0, 0, 1); c.fill();
      c.fillStyle = '#ebfbd0'; circle(c, 0, 0, 0.92); c.fill();
      const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 0.84); g.addColorStop(0, '#ff8a8a'); g.addColorStop(0.75, '#ff4d5e'); g.addColorStop(1, '#ff7b84');
      c.fillStyle = g; circle(c, 0, 0, 0.83); c.fill();
      for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, r = i % 2 ? 0.58 : 0.42; seed(c, Math.cos(a) * r, Math.sin(a) * r, a + Math.PI / 2, 0.075, 0.042, '#3a1220'); }
    },
  },
  strawberry: {
    a: 0.88, b: 0.95, juice: '#ff3355', juiceDark: '#c2183a',
    skin: c => {
      const body = () => berry(c);
      c.fillStyle = round(c, [[0, '#ff8787'], [0.42, '#f03e4e'], [1, '#c2183a']]); body(); c.fill();
      for (const [y, n, off] of [[-0.42, 4, 0], [-0.12, 5, 0], [0.18, 4, 0], [0.46, 3, 0], [0.72, 2, 0]] as const) for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.34 + off;
        seed(c, x, y + 0.02, 0, 0.075, 0.05, 'rgba(120,10,30,0.45)'); seed(c, x, y, 0, 0.062, 0.038, '#ffe066');
      }
      shade(c, body, 0.6);
      for (let i = 0; i < 6; i++) leaf(c, 0, -0.68, 0.58 + (i % 2) * 0.1, 0.17, Math.PI * (0.08 + i * 0.168) - 0.02);
      c.strokeStyle = '#2b8a3e'; c.lineWidth = 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -0.7); c.quadraticCurveTo(0.02, -0.92, 0.14, -1.0); c.stroke();
    },
    face: c => {
      c.fillStyle = '#d6293f'; circle(c, 0, 0, 1); c.fill();
      const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 0.92); g.addColorStop(0, '#fff0f0'); g.addColorStop(0.35, '#ffc2c7'); g.addColorStop(1, '#ff5468');
      c.fillStyle = g; circle(c, 0, 0, 0.9); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.04;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 0.36, Math.sin(a) * 0.36); c.lineTo(Math.cos(a) * 0.8, Math.sin(a) * 0.8); c.stroke(); }
      c.fillStyle = '#fff5f5'; oval(c, 0, 0, 0.2, 0.3); c.fill();
    },
  },
  apple: {
    a: 1, b: 0.94, juice: '#ffe8a3', juiceDark: '#e0b84f',
    skin: c => {
      const body = () => appleBody(c);
      c.fillStyle = round(c, [[0, '#ff9a9a'], [0.4, '#f0394b'], [1, '#a30f2d']]); body(); c.fill();
      c.save(); body(); c.clip(); c.strokeStyle = 'rgba(255,220,150,0.28)'; c.lineWidth = 0.035;
      for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * 0.05, -0.75); c.quadraticCurveTo(i * 0.3, -0.1, i * 0.17, 0.95); c.stroke(); }
      c.restore();
      const dip = c.createRadialGradient(0, -0.72, 0, 0, -0.72, 0.4); dip.addColorStop(0, 'rgba(70,0,20,0.6)'); dip.addColorStop(1, 'rgba(70,0,20,0)');
      c.save(); body(); c.clip(); c.fillStyle = dip; circle(c, 0, -0.72, 0.4); c.fill(); c.restore();
      shade(c, body, 0.75);
      c.strokeStyle = '#7f4f24'; c.lineWidth = 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -0.66); c.quadraticCurveTo(0.02, -0.98, 0.12, -1.18); c.stroke();
      leaf(c, 0.06, -0.94, 0.62, 0.17, -0.32);
    },
    face: c => {
      c.fillStyle = '#d6293f'; circle(c, 0, 0, 1); c.fill();
      const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 0.95); g.addColorStop(0, '#fff9db'); g.addColorStop(1, '#ffec99');
      c.fillStyle = g; circle(c, 0, 0, 0.92); c.fill();
      c.fillStyle = 'rgba(224,184,79,0.4)'; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; oval(c, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.1, 0.2, a + Math.PI / 2); c.fill(); }
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; seed(c, Math.cos(a) * 0.21, Math.sin(a) * 0.21, a + Math.PI / 2, 0.11, 0.05, '#6b3e1d'); }
    },
  },
  orange: {
    a: 1, b: 1, juice: '#ffa94d', juiceDark: '#e8710a',
    skin: c => {
      const body = () => circle(c, 0, 0, 1);
      c.fillStyle = round(c, [[0, '#ffd8a8'], [0.4, '#ff922b'], [1, '#d9480f']]); body(); c.fill();
      c.fillStyle = 'rgba(190,70,0,0.28)';
      for (let i = 0; i < 70; i++) { const a = i * 2.399963, r = 0.95 * Math.sqrt(i / 70); circle(c, Math.cos(a) * r, Math.sin(a) * r, 0.022); c.fill(); }
      shade(c, body, 0.6);
      c.fillStyle = '#5c940d'; circle(c, 0.02, -0.82, 0.07); c.fill();
      leaf(c, 0.04, -0.84, 0.6, 0.18, -0.35); leaf(c, 0, -0.84, 0.42, 0.14, Math.PI + 0.4);
    },
    face: c => {
      c.fillStyle = '#f76707'; circle(c, 0, 0, 1); c.fill();
      c.fillStyle = '#fff4e0'; circle(c, 0, 0, 0.91); c.fill();
      for (let i = 0; i < 10; i++) {
        c.save(); c.rotate((i / 10) * TAU);
        const g = c.createLinearGradient(0, -0.1, 0, -0.84); g.addColorStop(0, '#ffc078'); g.addColorStop(1, '#ff922b');
        c.fillStyle = g; c.beginPath(); c.moveTo(0, -0.12); c.quadraticCurveTo(-0.28, -0.62, -0.2, -0.77); c.quadraticCurveTo(0, -0.88, 0.2, -0.77); c.quadraticCurveTo(0.28, -0.62, 0, -0.12); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(-0.04, -0.36); c.lineTo(-0.09, -0.68); c.stroke();
        c.restore();
      }
    },
  },
  pineapple: {
    a: 0.76, b: 0.96, juice: '#ffe066', juiceDark: '#f0b429',
    skin: c => {
      const body = () => oval(c, 0, 0.08, 0.76, 0.95);
      for (const [r, l, d] of [[-0.95, 0.62, 1], [-0.55, 0.72, 0], [0.95, 0.62, 1], [0.55, 0.72, 0], [-0.25, 0.8, 1], [0.25, 0.8, 1], [0, 0.86, 0]] as const) leaf(c, 0, -0.72, l, 0.15, -Math.PI / 2 + r, d ? '#51cf66' : '#8ce99a', '#1f7a37');
      c.fillStyle = round(c, [[0, '#fff3bf'], [0.4, '#ffc92b'], [1, '#e67700']]); body(); c.fill();
      c.save(); body(); c.clip();
      c.strokeStyle = 'rgba(170,80,0,0.55)'; c.lineWidth = 0.045;
      for (let k = -6; k <= 6; k++) for (const s of [1, -1]) { c.beginPath(); c.moveTo(-1, k * 0.3 - s * 0.62 + 0.08); c.quadraticCurveTo(0, k * 0.3 + 0.1, 1, k * 0.3 + s * 0.62 + 0.08); c.stroke(); }
      c.fillStyle = 'rgba(140,60,0,0.6)';
      for (let y = -3; y <= 4; y++) for (let x = -3; x <= 3; x++) { circle(c, x * 0.3 + (y % 2 ? 0.15 : 0), y * 0.25 + 0.08, 0.03); c.fill(); }
      c.restore();
      shade(c, body, 0.5);
    },
    face: c => {
      c.fillStyle = '#e67700'; circle(c, 0, 0, 1); c.fill();
      const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 0.92); g.addColorStop(0, '#fff9db'); g.addColorStop(0.3, '#ffe066'); g.addColorStop(1, '#ffd43b');
      c.fillStyle = g; circle(c, 0, 0, 0.9); c.fill();
      c.strokeStyle = 'rgba(240,150,20,0.5)'; c.lineWidth = 0.045;
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 0.34, Math.sin(a) * 0.34); c.lineTo(Math.cos(a) * 0.8, Math.sin(a) * 0.8); c.stroke(); }
      c.fillStyle = '#fff3bf'; circle(c, 0, 0, 0.26); c.fill();
    },
  },
  coconut: {
    a: 1, b: 0.96, juice: '#f8f9fa', juiceDark: '#ced4da',
    skin: c => {
      const body = () => oval(c, 0, 0, 1, 0.96);
      c.fillStyle = round(c, [[0, '#c08a5a'], [0.45, '#8a5a34'], [1, '#4a2c17']]); body(); c.fill();
      c.save(); body(); c.clip(); c.lineWidth = 0.028; c.lineCap = 'round';
      for (let i = 0; i < 90; i++) {
        const a = i * 2.399963, r = 1.02 * Math.sqrt((i + 0.5) / 90), x = Math.cos(a) * r, y = Math.sin(a) * r;
        c.strokeStyle = i % 3 ? 'rgba(60,30,10,0.4)' : 'rgba(235,195,150,0.45)';
        c.beginPath(); c.moveTo(x - 0.09, y - 0.02 * (i % 5)); c.quadraticCurveTo(x, y + 0.06, x + 0.12, y + 0.02 * (i % 4)); c.stroke();
      }
      c.restore();
      shade(c, body, 0.22);
      for (const [x, y] of [[-0.16, -0.42], [0.2, -0.46], [0.04, -0.14]]) { c.fillStyle = '#2b1608'; oval(c, x, y, 0.1, 0.12); c.fill(); c.fillStyle = 'rgba(255,255,255,0.18)'; circle(c, x - 0.03, y - 0.04, 0.03); c.fill(); }
    },
    face: c => {
      c.fillStyle = '#5b3719'; circle(c, 0, 0, 1); c.fill();
      c.fillStyle = '#8a5a34'; circle(c, 0, 0, 0.93); c.fill();
      c.fillStyle = '#ffffff'; circle(c, 0, 0, 0.86); c.fill();
      const g = c.createRadialGradient(-0.12, -0.16, 0.05, 0, 0, 0.62); g.addColorStop(0, '#f1f8ff'); g.addColorStop(0.7, '#cfe3f1'); g.addColorStop(1, '#a9c3d4');
      c.fillStyle = g; circle(c, 0, 0, 0.58); c.fill();
    },
  },
  kiwi: {
    a: 1, b: 0.86, juice: '#a9e34b', juiceDark: '#66a80f',
    skin: c => {
      const body = () => oval(c, 0, 0, 1, 0.86);
      c.fillStyle = round(c, [[0, '#c9a36b'], [0.5, '#947043'], [1, '#5c4424']]); body(); c.fill();
      c.save(); body(); c.clip(); c.strokeStyle = 'rgba(70,45,15,0.4)'; c.lineWidth = 0.022;
      for (let i = 0; i < 80; i++) { const a = i * 2.399963, r = Math.sqrt(i / 80), x = Math.cos(a) * r, y = Math.sin(a) * r; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.05, y + 0.07); c.stroke(); }
      c.restore();
      shade(c, body, 0.3);
      c.fillStyle = '#4a3416'; oval(c, 0.86, -0.02, 0.07, 0.11); c.fill();
    },
    face: c => {
      c.fillStyle = '#7a5a30'; circle(c, 0, 0, 1); c.fill();
      const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 0.94); g.addColorStop(0, '#f4fce3'); g.addColorStop(0.32, '#d8f5a2'); g.addColorStop(0.5, '#94d82d'); g.addColorStop(1, '#66a80f');
      c.fillStyle = g; circle(c, 0, 0, 0.93); c.fill();
      c.strokeStyle = 'rgba(235,255,200,0.55)'; c.lineWidth = 0.035;
      for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 0.3, Math.sin(a) * 0.3); c.lineTo(Math.cos(a) * 0.86, Math.sin(a) * 0.86); c.stroke(); }
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.1; seed(c, Math.cos(a) * 0.46, Math.sin(a) * 0.46, a + Math.PI / 2, 0.075, 0.035, '#1f2a10'); }
    },
  },
};

function inkBomb(c: Ctx) {
  const body = () => circle(c, 0, 0.04, 0.94);
  c.fillStyle = round(c, [[0, '#a78bfa'], [0.4, '#5b3bb0'], [1, '#24104f']]); body(); c.fill();
  shade(c, body, 0.6);
  // The cap and the fuse; the scene adds the sparks.
  c.fillStyle = '#3b2a6b'; c.beginPath(); c.roundRect(-0.24, -1.08, 0.48, 0.26, 0.07); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-0.18, -1.05, 0.08, 0.2);
  c.strokeStyle = '#d9c2a0'; c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -1.08); c.quadraticCurveTo(0.06, -1.34, 0.3, -1.36); c.stroke();
  // A grumpy face, more cross than scary.
  for (const s of [-1, 1]) {
    c.fillStyle = '#fff'; oval(c, s * 0.3, 0.02, 0.19, 0.22); c.fill();
    c.fillStyle = '#1b0b3a'; circle(c, s * 0.26, 0.06, 0.1); c.fill();
    c.fillStyle = '#fff'; circle(c, s * 0.26 - 0.04, 0.02, 0.035); c.fill();
    c.strokeStyle = '#1b0b3a'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(s * 0.52, -0.28); c.lineTo(s * 0.12, -0.13); c.stroke();
  }
  c.strokeStyle = '#1b0b3a'; c.lineWidth = 0.08; c.beginPath(); c.arc(0, 0.62, 0.22, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
}

function clock(c: Ctx) {
  c.strokeStyle = '#0b7285'; c.lineWidth = 0.14; c.lineCap = 'round';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.5, 0.78); c.lineTo(s * 0.66, 1.0); c.stroke(); }
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 0.58, -0.74); c.rotate(s * 0.62);
    c.fillStyle = round(c, [[0, '#fff3bf'], [1, '#f59f00']], -0.1, -0.1, 0.5); c.beginPath(); c.arc(0, 0, 0.31, Math.PI, 0); c.closePath(); c.fill(); c.restore();
  }
  c.strokeStyle = '#f59f00'; c.beginPath(); c.moveTo(0, -0.86); c.lineTo(0, -1.02); c.stroke();
  const body = () => circle(c, 0, 0.02, 0.88);
  c.fillStyle = round(c, [[0, '#99f0ff'], [0.5, '#22b8cf'], [1, '#0b7285']]); body(); c.fill();
  c.fillStyle = '#fffdf5'; circle(c, 0, 0.02, 0.68); c.fill();
  c.fillStyle = '#0b7285'; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; circle(c, Math.cos(a) * 0.56, 0.02 + Math.sin(a) * 0.56, i % 3 ? 0.03 : 0.055); c.fill(); }
  c.strokeStyle = '#1b3a57'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(0, -0.34); c.lineTo(0, 0.02); c.lineTo(0.26, 0.16); c.stroke();
  c.fillStyle = '#ff6b6b'; circle(c, 0, 0.02, 0.08); c.fill();
  shade(c, body, 0.35);
}

const starPath = (c: Ctx, R: number, r: number) => {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, d = i % 2 ? r : R; if (i) c.lineTo(Math.cos(a) * d, Math.sin(a) * d); else c.moveTo(Math.cos(a) * d, Math.sin(a) * d); }
  c.closePath();
};
function stormFruit(c: Ctx) {
  c.lineJoin = 'round';
  const body = () => starPath(c, 1, 0.56);
  c.strokeStyle = '#e67700'; c.lineWidth = 0.3; body(); c.stroke();
  const g = round(c, [[0, '#fffbe0'], [0.45, '#ffd43b'], [1, '#ff922b']]);
  c.fillStyle = g; c.strokeStyle = g; c.lineWidth = 0.2; body(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.45)'; starPath(c, 0.5, 0.26); c.fill();
  for (const s of [-1, 1]) { c.fillStyle = '#5c2e00'; oval(c, s * 0.22, -0.02, 0.08, 0.12); c.fill(); c.fillStyle = '#fff'; circle(c, s * 0.22 - 0.02, -0.06, 0.03); c.fill(); c.fillStyle = 'rgba(255,107,107,0.6)'; oval(c, s * 0.4, 0.16, 0.09, 0.06); c.fill(); }
  c.strokeStyle = '#5c2e00'; c.lineWidth = 0.06; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0.1, 0.16, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
}

export interface Sprite { img: HTMLCanvasElement; /** half its size, in body units */ half: number }
export function paint(draw: (c: Ctx) => void, half: number, px: number, soft = true): Sprite {
  const img = document.createElement('canvas');
  img.width = img.height = Math.max(2, Math.ceil(half * 2 * px));
  const c = img.getContext('2d')!;
  c.translate(img.width / 2, img.height / 2); c.scale(px, px);
  // A soft dark edge keeps bright fruit readable against the sunset.
  if (soft) { c.shadowColor = 'rgba(30,6,50,0.55)'; c.shadowBlur = px * 0.09; }
  const flat = soft ? paint(draw, half, px, false).img : null;
  if (flat) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(flat, 0, 0); } else draw(c);
  return { img, half };
}

/** All pictures at one size: `px` device pixels for one unit of the game's world. */
export class SliceArt {
  readonly px: number;
  private made = new Map<string, Sprite>();
  constructor(px: number) { this.px = px; }
  private get(key: string, make: () => Sprite) { let s = this.made.get(key); if (!s) this.made.set(key, s = make()); return s; }
  skin(id: FruitId, r: number) { return this.get(`s${id}`, () => paint(LOOKS[id].skin, 1.62, r * this.px)); }
  face(id: FruitId, r: number) { return this.get(`f${id}`, () => paint(LOOKS[id].face, 1.04, r * this.px, false)); }
  thing(kind: Exclude<Kind, 'fruit'>, r: number) {
    return this.get(kind, () => paint(kind === 'bomb' ? inkBomb : kind === 'clock' ? clock : stormFruit, 1.62, r * this.px));
  }
  /** A splash of juice or ink, about 1 in radius. `n` picks one of three shapes. */
  splash(color: string, dark: string, n: number, size = 110) {
    return this.get(`j${color}${n % 3}`, () => paint(c => splash(c, color, dark, n % 3), 1.5, size * this.px * 0.6, false));
  }
}

function splash(c: Ctx, color: string, dark: string, shape: number) {
  let s = shape * 97 + 13;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 1.2); g.addColorStop(0, dark); g.addColorStop(0.5, color); g.addColorStop(1, color);
  c.fillStyle = g;
  c.beginPath();
  const n = 22;
  const pts = Array.from({ length: n }, (_, i) => { const a = ((i + rnd() * 0.7) / n) * TAU, r = i % 2 ? 0.44 + rnd() * 0.14 : rnd() < 0.4 ? 0.95 + rnd() * 0.45 : 0.58 + rnd() * 0.2; return [Math.cos(a) * r, Math.sin(a) * r]; });
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!i) c.moveTo(mx, my); const r = pts[(i + 2) % n]; c.quadraticCurveTo(q[0], q[1], (q[0] + r[0]) / 2, (q[1] + r[1]) / 2); }
  c.closePath(); c.fill();
  for (let i = 0; i < 12; i++) { const a = rnd() * TAU, r = 0.8 + rnd() * 0.6; c.fillStyle = color; circle(c, Math.cos(a) * r, Math.sin(a) * r, 0.02 + rnd() * 0.06); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.25)'; oval(c, -0.2, -0.25, 0.2, 0.09, -0.6); c.fill();
}
