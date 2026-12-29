// The Night Market's home page: a walk down one street. The featured stall stands under the lanterns at
// the top, today's things are round it, and every part of the arcade is a block of stalls further down.
import { Suspense, lazy, useEffect, useRef } from 'react';
import type { CSSProperties, RefObject } from 'react';
import { motion } from 'framer-motion';
import './skin.css';
import './market.css';
import EventBanner from '../../components/events/EventBanner';
import TeacherGate from '../../components/home/TeacherGate';
import { useHome } from '../../components/home/useHome';
import type { HomeGame } from '../../components/home/useHome';
import { playClick } from '../../utils/sounds';
import Defs from './art/Defs';
import { LanternString } from './art/Lantern';
import Picture from './art/Picture';
import { useBlink } from './art/look';
import { AppIcon, AppleIcon, CoinIcon, DoorIcon, FlameIcon, GiftIcon, GrownUpsIcon, StarIcon } from './art/icons';
import { BLOCKS, PAGE_TILES, ROW_AWNINGS } from './parts/blocks';
import Featured from './parts/Featured';
import PetCrate from './parts/PetCrate';
import Row from './parts/Row';
import Stall from './parts/Stall';
import { Chalkboard, Surprise, WeekStall } from './parts/Today';

// The live count loads separately (it brings the realtime client).
const OnlineCount = lazy(() => import('../../components/ui/OnlineCount'));

/** Good places to begin, for someone who hasn't played yet. */
const FIRST_STOPS = ['snake_arena', 'sparkle_match', 'robo_quest', 'word_guess', 'stack_lab'];

/**
 * Stalls further down are still dark; their lights come on as she walks up to them, and the lanterns of a
 * block sway when she gets there. With reduced motion, or in a browser that can't tell, all is lit.
 */
function useLights(root: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const page = root.current;
    if (!page || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new IntersectionObserver(list => list.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      if (target.matches('.nm-row')) target.setAttribute('data-near', ''); else target.removeAttribute('data-dark');
      seen.unobserve(target);
    }), { rootMargin: '0px 0px -12% 0px' });
    page.querySelectorAll('.nm-row, .nm-row .nm-stall, .nm-stage').forEach(el => {
      if (!el.matches('.nm-row')) {
        if (el.getBoundingClientRect().top < innerHeight) return;
        el.setAttribute('data-dark', '');
      }
      seen.observe(el);
    });
    return () => seen.disconnect();
  }, [root]);
}

export default function Home() {
  const home = useHome();
  const root = useRef<HTMLDivElement>(null);
  useLights(root);
  useBlink(root);
  const { teacher } = home;
  const title = home.title.replace(/^\S+\s/, '');
  const all = home.sections.flatMap(s => s.games);
  const stops = FIRST_STOPS.map(id => all.find(g => g.id === id)).filter((g): g is HomeGame => !!g && g.id !== home.featured?.id).slice(0, 4);
  const row = home.recent.length ? home.recent : stops;
  // Four stalls side by side on a wide page and on a phone (two by two); three on an iPad held upright.
  const four = home.recent.length === 4;
  const walkTo = (id: string) => {
    playClick();
    document.getElementById(`nm-${id}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <motion.div ref={root} data-testid="home" className="nm nm-home" style={PAGE_TILES}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <Defs />
      <div className="nm-first">
        <div className="nm-sky" aria-hidden />
        <header className="nm-head">
          <div className="nm-hello">
            <h1 className="nm-neon" style={{ '--len': Math.max(8, home.name.length + 4) } as CSSProperties}>Hi, {home.name}!</h1>
            <p className="nm-under">
              {title && <span className="nm-title">{title}</span>}
              <span className="nm-streak"><FlameIcon />{home.streak > 0 ? `${home.streak}-day streak` : 'Play today to start a streak'}</span>
            </p>
          </div>
          <div className="nm-purse">
            <button type="button" className="nm-pill" onClick={() => home.open('locker')} aria-label={`${home.coins.toLocaleString('en')} coins. Open the Locker`}><CoinIcon />{home.coins.toLocaleString('en')}<span className="nm-unit"> coins</span></button>
            <button type="button" className="nm-pill" onClick={() => home.open('achievement_showcase')} aria-label={`${home.stars.have} of ${home.stars.of} stars. Open the Trophy Room`}><StarIcon />{home.stars.have} / {home.stars.of}<span className="nm-unit"> stars</span></button>
            <div className="nm-count"><Suspense fallback={null}><OnlineCount /></Suspense></div>
          </div>
        </header>
        <LanternString className="nm-string-top" from={0.12} to={0.04} sag={0.42} lanterns={[
          { at: 0.1, colour: 'coral' }, { at: 0.26, colour: 'gold', shape: 'tall', only: 'upright' }, { at: 0.52, colour: 'gold', shape: 'tall', only: 'land' }, { at: 0.73, colour: 'mint', only: 'wide' }, { at: 0.9, colour: 'pink', shape: 'tall' },
        ]} />

        {home.updateReady && <button type="button" className="nm-news" onClick={home.update}><GiftIcon /><span>New things have arrived! Tap to update.</span></button>}

        <div className="nm-plaza">
          {home.featured && <Featured game={home.featured} onOpen={() => home.open(home.featured.id)} />}

          <section className="nm-carry" aria-labelledby="nm-carry-h">
            <h2 id="nm-carry-h" className="nm-h">{home.recent.length ? 'Carry on' : 'New here? Try these first'}</h2>
            <div className={`nm-carry-grid ${four ? 'nm-four' : ''}`}>
              {row.map((g, i) => <div key={g.id} style={{ '--awn': ROW_AWNINGS[i % 4] } as CSSProperties}><Stall game={g} order={i} onOpen={() => home.open(g.id)} /></div>)}
              {Array.from({ length: 4 - row.length }, (_, i) => (
                <div key={i} className="nm-shut" style={{ '--awn': ROW_AWNINGS[(row.length + i) % 4] } as CSSProperties}><span className="nm-awning" aria-hidden /><span>Your next game goes here</span></div>
              ))}
            </div>
          </section>

          <section className="nm-today" aria-label="Today at the market">
            <Chalkboard home={home} />
            <div className="nm-deals"><WeekStall home={home} /><Surprise home={home} />
              <button type="button" className="nm-together" onClick={() => walkTo('party')}><span>Play together</span></button></div>
            <PetCrate home={home} />
          </section>
        </div>

        <nav className="nm-signpost" aria-label="Walk to">
          {home.sections.map(s => <button key={s.id} type="button" onClick={() => walkTo(s.id)}><span>{BLOCKS[s.id].short}</span></button>)}
        </nav>

        <div className="nm-season"><EventBanner /></div>

        <section className="nm-favs" aria-labelledby="nm-favs-h">
          <h2 id="nm-favs-h" className="nm-h">My favourites</h2>
          {home.favourites.length > 0 ? (
            <div className="nm-cart">
              {home.favourites.map(g => (
                <button key={g.id} type="button" className="nm-mini" onClick={() => home.open(g.id)}><span className="nm-mini-pic"><Picture id={g.id} /></span><span className="nm-mini-name">{g.title}</span></button>
              ))}
            </div>
          ) : <p className="nm-tip">Tap the heart on a stall, and the game will wait for you here.</p>}
        </section>
      </div>

      {home.sections.map(s => <Row key={s.id} section={s} home={home} />)}

      <footer className="nm-end">
        <h2 className="nm-h">End of the street</h2>
        <div className="nm-exits">
          <button type="button" onClick={home.leave}><DoorIcon />Back to Welcome</button>
          <button type="button" onClick={home.grownUps}><GrownUpsIcon />Grown-ups</button>
          {home.canInstall && <button type="button" onClick={home.grownUps}><AppIcon />Get the app</button>}
          {teacher && <button type="button" onClick={teacher.press} data-on={teacher.on || undefined}><AppleIcon />{teacher.on ? 'End lesson' : 'Teacher'}</button>}
        </div>
      </footer>
      <TeacherGate home={home} />
    </motion.div>
  );
}
