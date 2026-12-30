// Decides between the 3D table and the drawn one, and fetches the 3D one early (while the players are
// still choosing their animals).
import { canDraw3D } from '../rush/canDraw3D';
import type { LudoShow } from './ludoShow';

let coming: Promise<(canvas: HTMLCanvasElement, onLost: () => void) => LudoShow> | null = null, can: boolean | null = null;
/** A computer without a graphics chip can draw the table, but only one picture a second. */
function noChip(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info'), name = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch { return false; }
}
const asked = (k: string) => new URLSearchParams(window.location.search).has(k);
/** `?flat` always gives the drawn board, `?level=0–3` always the 3D one at that quality. */
export const flatOnly = () => asked('flat') || !(can ??= canDraw3D() && (asked('level') || !noChip())) || typeof DecompressionStream === 'undefined';
export function load3D() {
  return (coming ??= import('./three/stage').then(async m => { const kit = await m.fetchKit(); return (canvas: HTMLCanvasElement, onLost: () => void) => new m.LudoStage(canvas, kit, onLost); }).catch(e => { coming = null; throw e; }));
}
