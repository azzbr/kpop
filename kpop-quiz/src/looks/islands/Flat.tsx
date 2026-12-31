// The two worlds without 3D: pictures of the same models on a painted sky. Shows at once while the 3D
// world loads, and stays where it can't run. The places come from the same plan, so nothing jumps when
// one becomes the other.
import type { CSSProperties } from 'react';
import { standFor } from './frame';
import type { Frame } from './frame';
import { useMe } from './me';
import { ISLES } from './three/view';
import type { Where } from './three/view';

const at = (x: number, y: number, size: number): CSSProperties => ({ transform: `translate(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px) scale(${(size / 440).toFixed(4)})` });
export default function Flat({ frame, where, live }: { frame: Frame; where: Where; live: boolean }) {
  const me = useMe(), { plan } = frame, city = me.world === 'city', up = city ? 0.7 : 0.16, big1 = city ? 3.6 : 4, stand = standFor(frame, where), pic = (n: string) => `/models/islands/pictures/${n}.webp`, one = where !== 'door' && where !== 'sea';
  // A picture of a place is a square 1.8 (2 in the sky) times as wide as the place; the hero's is a square of 2.6 metres.
  const tall = Math.min(stand.h / 1.96, stand.w / 1.12) * 2.6;
  return (
    <div className={`isl-flat is-${me.world} ${live ? 'is-off' : ''}`} style={{ '--back': `url("${pic(`${me.world}-back`)}")` } as CSSProperties} aria-hidden="true">
      {ISLES.map((i, n) => {
        const p = plan.on[i], big = Math.min(frame.isle.w, frame.isle.h * 0.92);
        // One island: it comes forward, the others go. At the front door they are small and far away.
        const s = where === 'sea' ? at(p.x, p.y - p.r * up, p.r * big1) : where === i ? at(frame.isle.x + frame.isle.w / 2, frame.isle.y + frame.isle.h * 0.5, big * (city ? 1.5 : 1.42)) : at(p.x, frame.h * 0.52 + (p.y - frame.h * 0.5) * 0.35, p.r * 1.7);
        return <img key={i} src={pic(`${me.world}-${i}`)} alt="" width={440} height={440} decoding="async" style={{ ...s, opacity: one && where !== i ? 0 : 1, zIndex: 10 + Math.round(p.y / 40), '--i': n } as CSSProperties} />;
      })}
      <img key={`${me.world}-${me.who}`} className="is-hero" src={pic(`${me.world}-${me.who}`)} alt="" width={440} height={440} style={{ ...at(stand.x + stand.w / 2, stand.y + stand.h - tall * 0.37, tall), zIndex: 60 }} />
    </div>
  );
}
