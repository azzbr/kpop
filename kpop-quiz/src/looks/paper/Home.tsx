// Paper Town's home page: a walk through a small town made of cut paper. All content and rules come from
// useHome(); this file only decides which layer of paper comes where on this screen.
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import './skin.css';
import './page.css';
import TeacherGate from '../../components/home/TeacherGate';
import { useHome } from '../../components/home/useHome';
import { activeEvent } from '../../events/events';
import { localDateKey } from '../../utils/dates';
import { P } from './art/shapes';
import { WIDE, useAlive, useMedia } from './parts/alive';
import { Layer } from './parts/Paper';
import Room from './parts/Room';
import { Classroom, Foot, Garden, MyGames, Season, Sky, Street, Today } from './parts/Town';

/** The town folds open once per visit; coming back from a game it simply stands there. */
let unfolded = false;

export default function PaperHome() {
  const home = useHome();
  const wide = useMedia(WIDE), phone = useMedia('(max-width: 599px)');
  const root = useRef<HTMLElement>(null);
  useAlive(root);
  const [fresh] = useState(() => !unfolded);
  const [allFavourites, setAllFavourites] = useState(false);
  useEffect(() => { unfolded = true; }, []);

  // Out of a house she stands in front of its door again, also when she walked on to the house next door.
  const was = useRef(home.room);
  useEffect(() => {
    const from = was.current;
    was.current = home.room;
    if (from === home.room) return;
    if (home.room) { root.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }); return; }
    const door = root.current?.querySelector<HTMLElement>(`[data-room="${from}"]`), at = door?.getBoundingClientRect();
    if (door && at && (at.top < 0 || at.bottom > window.innerHeight)) door.scrollIntoView({ block: 'center' });
    door?.focus({ preventScroll: true });
  }, [home.room]);

  const event = activeEvent(localDateKey()), snow = event?.themeClass === 'winter';
  const room = home.sections.find(s => s.id === home.room);
  const lesson = home.sections.find(s => s.id === 'teacher');

  return (
    <motion.main ref={root} data-testid="home" className={`pt${fresh ? ' pt-fresh' : ''}`}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
      {room ? <Room key={room.id} home={home} section={room} snow={snow} /> : (
        <>
          <Sky home={home} wide={wide}>{wide && <section className="pt-board" aria-label="Today">
            <h2>Today</h2><Today home={home} />
          </section>}</Sky>
          <Layer name="mine" colour={P.mustard} under="#ffe08f" edge="wave" label="My games">
            <MyGames home={home} columns={wide ? 4 : phone ? 2 : 3} shelf={wide ? 14 : 10} all={allFavourites} showAll={() => setAllFavourites(true)} />
          </Layer>
          {lesson && <Classroom home={home} section={lesson} />}
          {!wide && <Layer name="today" colour={P.coral} under="#f59a7f" edge="swell" label="Today"><div className="pt-notes"><Today home={home} /></div></Layer>}
          {event && <Season event={event} />}
          <Street home={home} snow={snow} />
          <Garden home={home} snow={snow} />
          <Foot home={home} />
        </>
      )}
      <TeacherGate home={home} />
    </motion.main>
  );
}
