// What stands at the start of a block. In the puzzle lane it is the cloud cat, asleep on a ledge — unless
// the cat is already up at the crate, keeping it warm for a pet.
import type { Category } from '../../../components/home/tiles';
import { playNote } from '../../../utils/sounds';
import { CORNERS, LANE_POST } from '../art/corners';
import { useMoment } from '../art/look';
import { cloudCat } from '../art/pets';

function LaneCat() {
  const up = useMoment(5000);
  const wake = () => { playNote(740, 0.1, 'sine', 0.1); window.setTimeout(() => playNote(988, 0.14, 'sine', 0.1), 100); up.start(); };
  return (
    <button type="button" className="nm-corner" onClick={wake} aria-label={up.on ? 'Pat the cloud cat' : 'Wake the cloud cat up'}>
      <svg aria-hidden viewBox="0 0 230 170" key={up.key}>
        <g dangerouslySetInnerHTML={{ __html: LANE_POST }} />
        <g transform="translate(76 -20) scale(.88)"><g className={up.on ? 'nm-pet-up nm-cat-hop' : ''} dangerouslySetInnerHTML={{ __html: cloudCat(up.on) }} />
          {!up.on && <path className="nm-zz" d="M136 62h12l-12 14h12M154 42h9l-9 11h9" stroke="#ffe2a0" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />}</g>
      </svg>
    </button>
  );
}

export default function Corner({ id, cat }: { id: Category; cat: boolean }) {
  if (id === 'puzzle' && cat) return <LaneCat />;
  const piece = id === 'puzzle' ? LANE_POST : CORNERS[id];
  return piece ? <span className="nm-corner" aria-hidden><svg viewBox="0 0 230 170" dangerouslySetInnerHTML={{ __html: piece }} /></span> : null;
}
