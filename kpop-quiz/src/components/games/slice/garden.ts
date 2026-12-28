// The backdrop of Ninja Slice: a quiet garden at sunset. Painted once per screen size.
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export interface Lantern { x: number; y: number; size: number }
export interface Garden { back: HTMLCanvasElement; lamp: HTMLCanvasElement; lanterns: Lantern[] }

/** Repeatable "random", so the garden looks the same every time. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function hills(c: Ctx, w: number, h: number, base: number, high: number, top: string, bottom: string, seed: number) {
  const r = dice(seed), waves = [0, 1, 2].map(() => ({ f: 0.8 + r() * 2.4, a: r(), p: r() * TAU }));
  const g = c.createLinearGradient(0, base - high, 0, h); g.addColorStop(0, top); g.addColorStop(0.75, bottom);
  c.fillStyle = g; c.beginPath(); c.moveTo(-40, h + 40);
  for (let x = -40; x <= w + 40; x += 12) c.lineTo(x, base - high * waves.reduce((s, v) => s + v.a * (0.5 + 0.5 * Math.sin((x / 760) * v.f * 3 + v.p)), 0) / 1.6);
  c.lineTo(w + 40, h + 40); c.closePath(); c.fill();
}

function tower(c: Ctx, x: number, y: number, s: number, color: string) {
  c.fillStyle = color;
  for (let i = 0; i < 4; i++) {
    const w = s * (1 - i * 0.18), yy = y - i * s * 0.62;
    c.fillRect(x - w * 0.36, yy - s * 0.46, w * 0.72, s * 0.5);
    c.beginPath(); c.moveTo(x - w * 0.72, yy - s * 0.34); c.quadraticCurveTo(x - w * 0.36, yy - s * 0.46, x - w * 0.2, yy - s * 0.66); c.lineTo(x + w * 0.2, yy - s * 0.66); c.quadraticCurveTo(x + w * 0.36, yy - s * 0.46, x + w * 0.72, yy - s * 0.34); c.closePath(); c.fill();
  }
  c.fillRect(x - s * 0.02, y - s * 3.0, s * 0.04, s * 0.5);
  c.fillStyle = 'rgba(255,214,120,0.85)';
  for (let i = 0; i < 4; i++) c.fillRect(x - s * 0.07, y - i * s * 0.62 - s * 0.24, s * 0.14, s * 0.17);
}

function bamboo(c: Ctx, x: number, h: number, width: number, lean: number, seed: number, dark: string, light: string) {
  const r = dice(seed);
  c.save(); c.translate(x, h + 30); c.rotate(lean);
  const g = c.createLinearGradient(-width / 2, 0, width / 2, 0); g.addColorStop(0, light); g.addColorStop(0.5, dark); g.addColorStop(1, dark);
  const joint = 92;
  for (let y = 0; y < h * 1.15; y += joint) {
    c.fillStyle = g; c.beginPath(); c.roundRect(-width / 2, -y - joint + 3, width, joint - 4, 5); c.fill();
    if (r() < 0.62 && y > h * 0.25) {
      const s = r() < 0.5 ? -1 : 1;
      for (let i = 0; i < 4; i++) {
        c.save(); c.translate(s * width * 0.4, -y - 4); c.rotate(s * (0.2 + i * 0.34) + (s < 0 ? Math.PI : 0));
        c.fillStyle = dark; c.beginPath(); c.moveTo(0, 0); const l = 46 + r() * 44; c.quadraticCurveTo(l * 0.4, -9, l, 3); c.quadraticCurveTo(l * 0.4, 9, 0, 0); c.fill(); c.restore();
      }
    }
  }
  c.restore();
}

function paintLamp(px: number): HTMLCanvasElement {
  const img = document.createElement('canvas'); img.width = Math.ceil(120 * px); img.height = Math.ceil(262 * px);
  const c = img.getContext('2d')!; c.scale(px, px);
  // A long string, so the lamps hang below the score.
  c.strokeStyle = 'rgba(50,14,50,0.9)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(60, 0); c.lineTo(60, 80); c.stroke();
  c.translate(60, 72);
  const glow = c.createRadialGradient(0, 100, 8, 0, 100, 60); glow.addColorStop(0, 'rgba(255,190,90,0.75)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = glow; c.fillRect(-60, 30, 120, 130);
  c.strokeStyle = 'rgba(50,14,50,0.9)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 66); c.stroke();
  const g = c.createRadialGradient(-6, 96, 4, 0, 100, 42); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.5, '#ff9f5a'); g.addColorStop(1, '#e2453f');
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 100, 34, 32, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(150,30,40,0.45)'; c.lineWidth = 1.6; for (const k of [0.34, 0.72]) { c.beginPath(); c.ellipse(0, 100, 34 * k, 32, 0, 0, TAU); c.stroke(); }
  c.fillStyle = '#4a1a3a'; c.beginPath(); c.roundRect(-15, 64, 30, 8, 3); c.fill(); c.beginPath(); c.roundRect(-15, 129, 30, 8, 3); c.fill();
  c.strokeStyle = '#ffc46b'; c.lineWidth = 2; for (const x of [-6, 0, 6]) { c.beginPath(); c.moveTo(x, 137); c.lineTo(x * 1.2, 160); c.stroke(); }
  return img;
}

export function paintGarden(w: number, h: number, px: number): Garden {
  const back = document.createElement('canvas');
  // 30 units of spare picture on every side, for the shake.
  back.width = Math.ceil((w + 60) * px); back.height = Math.ceil((h + 60) * px);
  const c = back.getContext('2d')!; c.scale(px, px); c.translate(30, 30);
  const ground = h * 0.8, short = Math.min(w, h);

  const sky = c.createLinearGradient(0, -30, 0, ground);
  for (const [at, color] of [[0, '#2a1850'], [0.3, '#5a2668'], [0.58, '#b4436c'], [0.8, '#ee7a5c'], [1, '#ffbd7a']] as const) sky.addColorStop(at, color);
  c.fillStyle = sky; c.fillRect(-30, -30, w + 60, h + 60);

  const r = dice(4242);
  c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { c.globalAlpha = 0.15 + r() * 0.5; c.beginPath(); c.arc(r() * w, r() * h * 0.36, 0.8 + r() * 1.7, 0, TAU); c.fill(); }
  c.globalAlpha = 1;

  const sx = w * 0.5, sy = ground - short * 0.22, sr = short * 0.25;
  const glow = c.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 2.9); glow.addColorStop(0, 'rgba(255,214,140,0.75)'); glow.addColorStop(1, 'rgba(255,160,110,0)');
  c.fillStyle = glow; c.fillRect(-30, -30, w + 60, h + 60);
  const sun = c.createLinearGradient(0, sy - sr, 0, sy + sr); sun.addColorStop(0, '#ffe9ae'); sun.addColorStop(1, '#ff9d6e');
  c.fillStyle = sun; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();

  c.fillStyle = 'rgba(255,200,170,0.2)';
  for (let i = 0; i < 7; i++) { const x = r() * w, y = h * (0.16 + r() * 0.34), l = 90 + r() * 170; c.beginPath(); c.roundRect(x - l / 2, y, l, 11, 6); c.fill(); c.beginPath(); c.roundRect(x - l * 0.24, y + 15, l * 0.72, 8, 4); c.fill(); }

  hills(c, w, h, ground - 26, short * 0.24, '#a04a78', '#d1697a', 77);
  hills(c, w, h, ground + 4, short * 0.17, '#74366e', '#a34e74', 1234);
  tower(c, w * 0.8, ground - short * 0.06, short * 0.088, '#4b2358');
  hills(c, w, h, ground + 34, short * 0.12, '#46205a', '#6b2f62', 991);
  hills(c, w, h, h * 0.94, short * 0.07, '#2c1444', '#1d0c33', 31337);

  const stalks = w > h ? 4 : 2;
  for (let i = 0; i < stalks; i++) {
    bamboo(c, 12 + i * 44, h, 24 - i * 3, 0.035 - i * 0.01, 500 + i * 7, i % 2 ? '#3a1c55' : '#2a1244', i % 2 ? '#6d3a78' : '#5b2d6b');
    bamboo(c, w - 12 - i * 44, h, 24 - i * 3, -0.035 + i * 0.01, 900 + i * 7, i % 2 ? '#3a1c55' : '#2a1244', i % 2 ? '#6d3a78' : '#5b2d6b');
  }

  // A dusky veil, so the fruit are the brightest thing on the screen.
  const veil = c.createLinearGradient(0, 0, 0, h); veil.addColorStop(0, 'rgba(26,8,54,0.1)'); veil.addColorStop(0.55, 'rgba(26,8,54,0.3)'); veil.addColorStop(1, 'rgba(26,8,54,0.45)');
  c.fillStyle = veil; c.fillRect(-30, -30, w + 60, h + 60);

  const lanterns = (w > h ? [0.13, 0.3, 0.7, 0.87] : [0.17, 0.83]).map((x, i) => ({ x: w * x, y: -14 - (i % 2) * 26, size: 54 }));
  return { back, lamp: paintLamp(px), lanterns };
}
