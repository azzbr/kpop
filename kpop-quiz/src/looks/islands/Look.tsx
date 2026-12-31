// Which hero: ears, colour, and the world she is in. On the front door, and on the home page under
// "Change your look".
import type { CSSProperties } from 'react';
import { playNote, playPop } from '../../utils/sounds';
import { WORLD_NAMES, travelTo } from './journey';
import { COATS, HEROES, HERO_NAMES, faceOf, setMe, useMe } from './me';
import { NOTES, thumbOf } from './places';
import { WORLDS } from './three/view';

export default function Look() {
  const me = useMe();
  return (
    <>
      <div className="isl-heroes" role="group" aria-label="Your hero">
        {HEROES.map((a, i) => <button key={a} type="button" className="p" aria-label={HERO_NAMES[a]} aria-pressed={me.who === a} onClick={() => { playNote(NOTES[i], 0.25); setMe({ who: a }); }}><img src={faceOf({ who: a, world: me.world })} alt="" width={120} height={120} /></button>)}
      </div>
      <div className="isl-coats" role="group" aria-label="Your colour">
        {COATS.map(c => <button key={c.id} type="button" aria-label={c.name} aria-pressed={me.coat === c.id} style={{ '--c': c.color } as CSSProperties} onClick={() => { playPop(); setMe({ coat: c.id }); }}><i /></button>)}
      </div>
      <div className="isl-worlds" role="group" aria-label="Your world">
        {WORLDS.map(w => <button key={w} type="button" className="p" aria-pressed={me.world === w} onClick={e => travelTo(w, e.currentTarget)} style={{ '--pic': `url("${thumbOf(w)}")` } as CSSProperties}><span>{WORLD_NAMES[w]}</span></button>)}
      </div>
    </>
  );
}
