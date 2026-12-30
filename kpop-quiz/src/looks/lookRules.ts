// Which look is on, without React or the looks themselves (so it can be tested).
export const LOOK_IDS = ['paper', 'market', 'shapes', 'islands'] as const;
export type LookId = (typeof LOOK_IDS)[number];
/** Saved on the device (it travels with 🔁 Move progress). Missing = the classic look. */
export const LOOK_KEY = 'look';

export const asLook = (v: string | null | undefined): LookId | null => LOOK_IDS.find(id => id === v) ?? null;

/**
 * The look to start with. `?look=market` switches this device over and stays on; `?look=classic`
 * goes back. Anything else in the address is ignored.
 */
export function startLook(search: string, saved: string | null): { look: LookId | null; save: boolean } {
  const asked = new URLSearchParams(search).get('look');
  if (asked === 'classic') return { look: null, save: true };
  const look = asLook(asked);
  return look ? { look, save: true } : { look: asLook(saved), save: false };
}
