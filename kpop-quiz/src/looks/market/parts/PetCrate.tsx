// Her pet, asleep on a lantern-lit crate. A tap wakes it up; the sign under it opens Pet Pal. Without a
// pet the cloud cat keeps the place warm.
import type { Home } from '../../../components/home/useHome';
import { playNote } from '../../../utils/sounds';
import { cloudCat, pet as drawPet } from '../art/pets';
import { useMoment } from '../art/look';
import { N, box, line } from '../art/draw';

const CRATE = box(14, 136, 142, 72, N.wood) + box(14, 136, 142, 9, '#c4844f') + line('M14 160h142M14 184h142M50 146v62M118 146v62', N.plank, 5) + box(14, 136, 142, 72, 'none', 2, 'stroke="#7a4424" stroke-width="5"');

export default function PetCrate({ home }: { home: Home }) {
  const { pet } = home;
  const up = useMoment(6000);
  // Something to do for the pet: it is already awake and waiting.
  const awake = up.on || !!pet?.waiting;
  const wake = () => { playNote(660, 0.1, 'sine', 0.1); window.setTimeout(() => playNote(880, 0.16, 'sine', 0.1), 110); up.start(); };
  const name = pet?.name ?? 'The cloud cat';
  return (
    <div className="nm-pet">
      <button type="button" className="nm-pet-tap" onClick={wake} aria-label={awake ? `Pat ${name}` : `Wake ${name} up`}>
        <svg aria-hidden viewBox="0 0 170 212" className={up.on ? 'nm-pet-hop' : ''} key={up.key}>
          <ellipse cx="85" cy="112" rx="104" ry="92" fill="url(#nm-lamp)" />
          <g dangerouslySetInnerHTML={{ __html: CRATE }} />
          <g className={awake ? 'nm-pet-up' : 'nm-pet-down'} dangerouslySetInnerHTML={{ __html: pet ? drawPet(pet.species, pet.stage, awake) : cloudCat(awake) }} />
          {!awake && <path className="nm-zz" d="M128 50h14l-14 16h14M148 26h10l-10 12h10" stroke="#ffe2a0" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          {up.on && <path d="M140 62q-12-8-10-15 3-6 10 0 7-6 10 0 2 7-10 15z" fill="#ff6b81" className="nm-love" />}
        </svg>
      </button>
      <button type="button" className="nm-pet-sign" onClick={() => home.open('pet_pal')}>{pet ? pet.line : 'Adopt a pet of your own'}</button>
    </div>
  );
}
