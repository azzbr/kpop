// Where the board, the four players' panels and their dice trays go, for any screen.
export interface Panel { x: number; y: number; w: number; h: number; /** The dice tray sits on the inner side (upright screens) or below the name (screens on their side). */ below: boolean; right: boolean; top: boolean }
export interface TableLayout { w: number; h: number; /** One square, in pixels (roughly, on the 3D table). */ u: number; x: number; y: number; /** The middle of each tray, and how wide they are. */ trays: Record<number, [number, number]>; tray: number; panels: Record<number, Panel> }
/** The least room the panels need beside (or above and below) the board. */
export const roomFor = (w: number, h: number) => { const upright = h >= w * 1.02, small = Math.min(w, h) < 500; return { upright, small, min: upright ? (small ? 118 : 136) : small ? 150 : 172 }; };

/** The wooden frame reaches this far round the 15 squares. */
const FRAME = 16.1;
/** Corners: 0 top left, 1 top right, 2 bottom right, 3 bottom left. `turned` = the two at the top sit opposite, so their panels stand on their heads. */
export function tableLayout(w: number, h: number, turned: boolean): TableLayout {
  const { upright, min } = roomFor(w, h);
  const u = Math.max(8, upright ? Math.min((w - 8) / FRAME, (h - 2 * min) / FRAME) : Math.min((h - 10) / FRAME, (w - 2 * min) / FRAME));
  const x = (w - 15 * u) / 2, y = (h - 15.2 * u) / 2;
  return { w, h, u, x, y, ...panelsFor(w, h, upright ? y - 0.5 * u : x - 0.5 * u, turned) };
}
/** `free` = how much is left on each side of the board (above and below on an upright screen). */
export function panelsFor(w: number, h: number, free: number, turned: boolean): Pick<TableLayout, 'trays' | 'tray' | 'panels'> {
  const { upright, small } = roomFor(w, h), panels: Record<number, Panel> = {}, trays: Record<number, [number, number]> = {}, gap = 6;
  const pw = upright ? Math.min(w / 2 - 1.5 * gap, 400) : Math.min(free - 2 * gap, 250);
  const ph = upright ? Math.min(free - 2 * gap, 190) : Math.min(h / 2 - 1.5 * gap, small ? 200 : 320);
  const tray = upright ? Math.max(64, Math.min(ph - 16, pw * 0.42, 128)) : Math.max(64, Math.min(pw * 0.62, ph * 0.46, 132));
  for (const n of [0, 1, 2, 3]) {
    const right = n === 1 || n === 2, top = n < 2;
    const px = upright ? (right ? w - pw - gap : gap) : right ? w - pw - gap - (free - 2 * gap - pw) / 2 : gap + (free - 2 * gap - pw) / 2;
    const py = upright ? (top ? (free - ph) / 2 : h - free + (free - ph) / 2) : top ? gap : h - ph - gap;
    panels[n] = { x: px, y: py, w: pw, h: ph, below: !upright, right, top };
    // On an upright screen the tray is on the inner side; a panel on its head has it on its own other side, which is again the inner one.
    let cx = upright ? (right ? px + tray / 2 + 8 : px + pw - tray / 2 - 8) : px + pw / 2, cy = upright ? py + ph / 2 : py + ph - tray / 2 - 10;
    if (turned && top && !upright) { cx = px + pw / 2; cy = py + tray / 2 + 10; }
    trays[n] = [cx, cy];
  }
  return { trays, tray, panels };
}
