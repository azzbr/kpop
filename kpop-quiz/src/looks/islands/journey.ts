// From one world to the other: a ring of light opens until it fills the screen, the other world is
// built behind it, and the ring lets her through. Drawn on <body>, so nothing of the page shows it early.
import { REDUCED } from '../../components/games/art/kit';
import { playNote } from '../../utils/sounds';
import { whenThere } from './host';
import { setMe } from './me';
import type { WorldId } from './three/view';

export const WORLD_NAMES: Record<WorldId, string> = { city: 'Neon City', sky: 'Sky Islands' };
export const other = (w: WorldId): WorldId => (w === 'city' ? 'sky' : 'city');
let going = false;
export function travelTo(world: WorldId, from?: Element | null) {
  if (going || document.documentElement.dataset.world === world) return;
  going = true;
  const el = document.createElement('div'); el.className = `isl-journey is-${world}`; el.setAttribute('aria-hidden', 'true'); el.append(document.createElement('i')); document.body.append(el);
  const r = from?.getBoundingClientRect(), x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : innerHeight / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40, calm = REDUCED();
  el.style.setProperty('--x', `${x}px`); el.style.setProperty('--y', `${y}px`);
  [392, 523, 659, 784].forEach((n, i) => window.setTimeout(() => playNote(world === 'sky' ? n : n * 1.189, 0.22), i * 70));
  const open = el.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], { duration: calm ? 160 : 380, easing: 'cubic-bezier(.6, 0, .3, 1)', fill: 'both' });
  let left = false;
  const leave = () => {
    if (left) return;
    left = true; going = false;
    const a = el.animate(calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.6)' }], { duration: calm ? 160 : 620, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'both' });
    a.onfinish = () => el.remove();
  };
  // Never in the way for longer than six seconds, whatever happens.
  open.onfinish = () => { whenThere(() => window.setTimeout(leave, 60)); setMe({ world }); window.setTimeout(leave, 6000); };
}
