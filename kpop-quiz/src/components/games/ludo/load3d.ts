// Decides between the 3D table and the drawn one, and fetches the 3D one early (while the players are
// still choosing their animals).
import { canDraw3D } from '../rush/canDraw3D';
import type { LudoShow } from './ludoShow';

let coming: Promise<(canvas: HTMLCanvasElement, onLost: () => void) => LudoShow> | null = null, can: boolean | null = null;
/** `?flat` always gives the drawn board. */
export const flatOnly = () => new URLSearchParams(window.location.search).has('flat') || !(can ??= canDraw3D()) || typeof DecompressionStream === 'undefined';
export function load3D() {
  return (coming ??= import('./three/stage').then(async m => { const kit = await m.fetchKit(); return (canvas: HTMLCanvasElement, onLost: () => void) => new m.LudoStage(canvas, kit, onLost); }).catch(e => { coming = null; throw e; }));
}
