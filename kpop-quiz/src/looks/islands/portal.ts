// A card grows until it is the game, and the game shrinks into its card again. Drawn over everything on
// <body>, so it outlives the page that is leaving and hides the moment a game needs to load.
import { REDUCED } from '../../components/games/art/kit';

interface Look { picture: string | null; color: string; title: string }
let last: { id: string; look: Look } | null = null, open: HTMLElement | null = null;

function sheet({ picture, color, title }: Look) {
  open?.remove(); const el = document.createElement('div'); open = el; el.className = 'isl-portal'; el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--c', color);
  const pic = document.createElement('div'); pic.className = 'isl-portal-pic'; if (picture) pic.style.backgroundImage = `url("${picture}")`;
  const name = document.createElement('div'); name.className = 'isl-portal-name'; name.textContent = title; el.append(pic, name); document.body.append(el); return el;
}
/** The whole screen, cut down and shrunk until it covers just this box. */
function boxed(r: DOMRect) {
  const W = innerWidth, H = innerHeight, s = Math.max(r.width / W, r.height / H), cx = (W - r.width / s) / 2, cy = (H - r.height / s) / 2;
  return { transform: `translate(${r.left + r.width / 2 - W / 2}px, ${r.top + r.height / 2 - H / 2}px) scale(${s})`, clipPath: `inset(${Math.max(0, cy)}px ${Math.max(0, cx)}px round ${20 / s}px)` };
}
const FULL = { transform: 'none', clipPath: 'inset(0px 0px round 0px)' };
/** What shows that the game (or the tool) is there. */
const THERE = '[data-testid="game-card"], .fq-game, .fq-screen, .App [data-back]';

/** The page she is leaving (the lobby of Friends Arena is a page of this look too, but she is going there). */
const OURS = '.isl-page:not(.ar-page)';

export function growInto(id: string, card: Element | null, look: Look) {
  last = { id, look }; if (REDUCED() || !card) return;
  const el = sheet(look), from = card.getBoundingClientRect();
  el.animate([{ ...boxed(from) }, FULL], { duration: 430, easing: 'cubic-bezier(.5, 0, .1, 1)', fill: 'both' });
  const began = performance.now(), leave = () => { if (open === el) open = null; const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'both' }); a.onfinish = () => el.remove(); };
  // Never in the way: it goes as soon as the game shows, and after 4 seconds whatever happens.
  const wait = () => { const t = performance.now() - began; if (!el.isConnected) return; if (t > 4000 || (t > 460 && document.querySelector(THERE) && !document.querySelector(OURS))) leave(); else requestAnimationFrame(wait); };
  requestAnimationFrame(wait);
}
/** She comes back from a game right now: the cards are already there, they don't deal in again. */
export const returning = () => last !== null;
/** Back on the page: if the card of the game she left is on the screen, the game goes back into it. */
export function shrinkBack(find: (id: string) => Element | null) {
  const l = last; last = null; if (!l || REDUCED()) return;
  const card = find(l.id), r = card?.getBoundingClientRect(); if (!r || !r.width || r.bottom < 0 || r.top > innerHeight) return;
  const el = sheet(l.look), a = el.animate([{ ...FULL, opacity: 1 }, { ...boxed(r), opacity: 1, offset: 0.82 }, { ...boxed(r), opacity: 0 }], { duration: 470, easing: 'cubic-bezier(.4, 0, .1, 1)', fill: 'both' });
  a.onfinish = () => { if (open === el) open = null; el.remove(); };
}
