// Decides between the 3D table and the drawn one, and fetches the 3D one early (while the players are
// still choosing their animals).
import { canDraw3D } from '../rush/canDraw3D';
import type { LudoShow } from './ludoShow';

let coming: Promise<(canvas: HTMLCanvasElement, onLost: () => void) => LudoShow> | null = null, can: boolean | null = null;
/** A computer without a graphics chip can draw the table, but only one picture a second. Some browsers don't say so, so a quick sum is timed too: a few thousandths of a second on any iPad, half a second or more without a chip. */
function noChip(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2'); if (!gl || gl.isContextLost()) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info'), name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '', slow = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name) || sum(gl) > 70;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return slow;
  } catch { return true; } // a chip that can't even do a sum
}
function sum(gl: WebGL2RenderingContext): number {
  gl.canvas.width = gl.canvas.height = 512; const p = gl.createProgram()!;
  for (const [t, c] of [[gl.VERTEX_SHADER, 'void main(){gl_Position=vec4(vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.,0,1);}'], [gl.FRAGMENT_SHADER, 'precision highp float;out vec4 o;uniform float k;void main(){vec4 a=gl_FragCoord*k;for(int i=0;i<160;i++)a=sin(a.yzwx*1.7+a);o=a;}']] as const) { const s = gl.createShader(t)!; gl.shaderSource(s, `#version 300 es\n${c}`); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p); gl.useProgram(p); gl.viewport(0, 0, 512, 512); const k = gl.getUniformLocation(p, 'k'), dot = new Uint8Array(4), run = (v: number) => { gl.uniform1f(k, v); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); };
  gl.scissor(0, 0, 1, 1); gl.enable(gl.SCISSOR_TEST); run(0.01); gl.disable(gl.SCISSOR_TEST); // the first one only gets it ready
  const t = performance.now(); run(0.02); return performance.now() - t;
}
const asked = (k: string) => new URLSearchParams(window.location.search).has(k);
/** `?flat` always gives the drawn board, `?level=0–3` always the 3D one at that quality. */
export const flatOnly = () => asked('flat') || !(can ??= canDraw3D() && (asked('level') || !noChip())) || typeof DecompressionStream === 'undefined';
export function load3D() {
  return (coming ??= import('./three/stage').then(async m => { const kit = await m.fetchKit(); return (canvas: HTMLCanvasElement, onLost: () => void) => new m.LudoStage(canvas, kit, onLost); }).catch(e => { coming = null; throw e; }));
}
