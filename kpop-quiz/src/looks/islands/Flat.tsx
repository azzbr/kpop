// The islands without 3D: pictures of the same models on a drawn sea. Shows at once while the 3D world
// loads, and stays where it can't run. The same camera maths, so nothing jumps when one becomes the other.
import { ISLES } from './three/shore';
import { eyeFor, project } from './three/view';
import type { Where } from './three/view';
import type { Frame } from './frame';
import { useMe } from './me';

/** The pictures show a square of the world this wide (scripts/islands/pictures.ts). */
const SIDE = 6.8, RAFT = 3.2;
export default function Flat({ frame, where, live }: { frame: Frame; where: Where; live: boolean }) {
  const me = useMe(), { w, h, plan } = frame, eye = eyeFor(where, plan, where === 'door' ? frame.door : where === 'sea' ? frame.sea : frame.isle);
  const put = (x: number, y: number, z: number, side: number) => { const [a, b] = project(eye, w, h, x, y, z), [l] = project(eye, w, h, x - 1, y, z), [r] = project(eye, w, h, x + 1, y, z), size = ((r - l) / 2) * side; return { transform: `translate(${(a - size / 2).toFixed(1)}px, ${(b - size / 2).toFixed(1)}px) scale(${(size / 480).toFixed(4)})` }; };
  const horizon = Math.round((project(eye, w, h, eye.to[0] - Math.sin(eye.yaw) * 900, 0, eye.to[2] - Math.cos(eye.yaw) * 900)[1] / h) * 100);
  return (
    <div className={`isl-flat ${live ? 'is-off' : ''} ${where === 'door' ? 'is-door' : ''}`} style={{ ['--horizon' as string]: `${horizon}%` }} aria-hidden="true">
      {ISLES.map((i, n) => <img key={i} src={`/models/islands/pictures/${i}${where === 'door' ? '-far' : ''}.webp`} alt="" width={480} height={480} style={{ ...put(plan.at[i][0], 0.5, plan.at[i][1], SIDE), zIndex: 10 + Math.round(plan.at[i][1]), ['--i' as string]: n }} />)}
      {where === 'door' && <img className="is-raft" src="/models/islands/pictures/raft.webp" alt="" width={480} height={480} style={{ ...put(plan.raft[0], 0.9, plan.raft[1], RAFT), zIndex: 60 }} />}
      {where === 'door' && <img key={me.who} className="is-hero" src={`/models/islands/pictures/${me.who}.webp`} alt="" width={480} height={480} style={{ ...put(plan.raft[0], 0.82, plan.raft[1] + 0.1, 2.0), zIndex: 61 }} />}
    </div>
  );
}
