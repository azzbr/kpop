// When 3D has to give way to the drawn version, for every 3D part of the site (Ludo, Billiards, the two worlds).

/** Five pictures in a row that each took almost half a second: this will never be fun, and stepping down takes too long. (One long picture is only an app switch, or the shaders getting ready.) */
export class Pace {
  private n = 0;
  hopeless(raw: number) { this.n = raw > 0.45 ? this.n + 1 : 0; return this.n > 4; }
}
/**
 * Draws one picture. A graphics chip that is taken away in the middle of it throws before the browser says
 * "context lost": then the drawn version takes over too. Any other mistake is still written down.
 */
export function safely(gl: { getContext(): { isContextLost(): boolean } }, draw: () => void, lost: () => void) {
  try { draw(); } catch (e) { if (!gl.getContext().isContextLost()) console.error(e); lost(); }
}
