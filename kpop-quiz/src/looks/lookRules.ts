// Which look is on, without React or the looks themselves (so it can be tested).
export const LOOK_IDS = ['paper', 'market', 'shapes', 'islands'] as const;
export type LookId = (typeof LOOK_IDS)[number];
/** Saved on the device (it travels with 🔁 Move progress): one of the names above, or 'classic'. Missing = nobody chose yet. */
export const LOOK_KEY = 'look';
/** What everybody gets who hasn't chosen another one (since Jan 2027). */
export const DEFAULT_LOOK: LookId = 'islands';

export const asLook = (v: string | null | undefined): LookId | null => LOOK_IDS.find(id => id === v) ?? null;

/**
 * The look to start with (null = the classic one). `?look=market` or `?look=classic` switches this device over
 * and stays on. Anything else in the address is ignored.
 */
export function startLook(search: string, saved: string | null): { look: LookId | null; save: boolean } {
  const asked = new URLSearchParams(search).get('look');
  if (asked === 'classic') return { look: null, save: true };
  const look = asLook(asked);
  if (look) return { look, save: true };
  return { look: saved === 'classic' ? null : asLook(saved) ?? DEFAULT_LOOK, save: false };
}
