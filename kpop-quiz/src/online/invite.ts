// Coming in through a friend's link or by scanning the square in the lobby: ?join=CODE. The code waits in
// this tab until she has said who she is, and Friends Arena takes it from there. Only the four letters
// are ever in the link.
const KEY = 'fq_invite';
/** The letters a room code is made of (the same as CODE_CHARS in useRoom.ts, which brings the realtime client). */
const LETTERS = /^[ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/;

/** A room code, or null for anything else. */
export const asCode = (raw: string | null | undefined): string | null => { const c = (raw ?? '').trim().toUpperCase(); return LETTERS.test(c) ? c : null; };
export const joinLink = (code: string, origin = location.origin) => `${origin}/?join=${code}`;

export function setInvite(code: string | null) { try { if (code) sessionStorage.setItem(KEY, code); else sessionStorage.removeItem(KEY); } catch { /* storage blocked */ } }
/** The room somebody asked her into, if there is one. */
export function invite(): string | null { try { return asCode(sessionStorage.getItem(KEY)); } catch { return null; } }

/** Once, when the site opens: takes the code out of the address, so a refresh doesn't knock again. */
export function readInvite() {
  const q = new URLSearchParams(location.search); if (!q.has('join')) return;
  const code = asCode(q.get('join')); if (code) setInvite(code);
  q.delete('join'); const rest = q.toString();
  history.replaceState(history.state, '', `${location.pathname}${rest ? `?${rest}` : ''}${location.hash}`);
}

const NEW = 'fq_new_room';
/** "Make a room" on a home page: Friends Arena opens a new room by itself. */
export function askForRoom(on = true) { try { if (on) sessionStorage.setItem(NEW, '1'); else sessionStorage.removeItem(NEW); } catch { /* storage blocked */ } }
export function askedForRoom(): boolean { try { return sessionStorage.getItem(NEW) === '1'; } catch { return false; } }
