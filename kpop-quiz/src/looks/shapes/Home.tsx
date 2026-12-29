// The home page of Big Shapes: a poster made of blocks. What it shows and does comes from useHome().
import './skin.css';
import './shapes.css';
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { motion } from 'framer-motion';
import EventBanner from '../../components/events/EventBanner';
import TeacherGate from '../../components/home/TeacherGate';
import { SHOWPIECES } from '../../components/home/homeLogic';
import { useHome } from '../../components/home/useHome';
import type { Home, HomeGame, HomeSection } from '../../components/home/useHome';
import { playNote, playPop } from '../../utils/sounds';
import { useSafeTimeout } from '../../utils/useSafeTimeout';
import { doorArt, doorColour, gameArt, gameColour } from './art';
import { HEROES } from './art/heroes';
import { EXTRA } from './art/others';
import { petArt } from './art/pets';
import { Bop, CloudCat, Pumpkin, Snowman } from './art/friends';
import { screenClass, seasonNow, shortTitle, useScreen, useWatch } from './hooks';
import type { Screen } from './hooks';
import { areaOf, mosaic, shapeOf } from './mosaic';
import type { Columns } from './mosaic';
import { GameBlock, Marks, Pic, Star } from './parts';
// The live count loads separately (it brings the realtime client).
const OnlineCount = lazy(() => import('../../components/ui/OnlineCount'));

const COLUMNS: Record<Screen, Columns> = { phone: 2, flat: 4, upright: 4, sideways: 6 };
/** Sections with a place of their own on the page; every other one is a door to a room. */
const ON_THE_PAGE = ['arcade', 'party'];

/** The stars she had when she last saw this page, so a new one can pop in. */
let seen: Record<string, number> | null = null;
function useFreshStars(home: Home) {
  const now = Object.fromEntries(home.sections.flatMap(s => s.games).filter(g => g.stars !== null).map(g => [g.id, g.stars as number]));
  const [fresh] = useState(() => (seen ? Object.fromEntries(Object.entries(now).map(([id, n]) => [id, Math.max(0, n - (seen?.[id] ?? n))])) : {}));
  useEffect(() => { seen = now; });
  return fresh as Record<string, number>;
}

/** Putting a game in the favourites makes the page longer above it: the block under her finger stays where it is. */
function useHearts(home: Home) {
  const held = useRef<{ el: HTMLElement; top: number } | null>(null);
  useLayoutEffect(() => {
    const h = held.current;
    held.current = null;
    if (h?.el.isConnected) window.scrollBy(0, h.el.getBoundingClientRect().top - h.top);
  });
  return (game: HomeGame) => (el: HTMLElement) => {
    held.current = { el, top: el.getBoundingClientRect().top };
    home.toggleFavourite(game.id);
  };
}

const colour = (id: string) => `b-${gameColour(id)}`;
const nth = (i: number) => ({ '--i': i }) as CSSProperties;

export default function ShapesHome() {
  const home = useHome();
  const screen = useScreen();
  const page = useRef<HTMLDivElement>(null);
  useWatch(page);
  const fresh = useFreshStars(home);
  const onHeart = useHearts(home);
  const room = home.sections.find(s => s.id === home.room);
  const shared = { home, screen, fresh, onHeart };

  return (
    <motion.div ref={page} data-testid="home" className={`shapes-page ${screenClass(screen)}`} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
      <div className={`shp-sheet ${room ? 'is-room' : ''}`}>
        {room ? <Room key={room.id} {...shared} room={room} /> : <Front {...shared} />}
      </div>
      <TeacherGate home={home} />
    </motion.div>
  );
}

interface Shared { home: Home; screen: Screen; fresh: Record<string, number>; onHeart: (g: HomeGame) => (el: HTMLElement) => void }

/** Up to this many games, a room gives them the whole screen. */
const FEW = 5;

function Blocks({ games, columns, home, fresh, onHeart, roomy = false }: Shared & { games: HomeGame[]; columns: Columns; roomy?: boolean }) {
  const places = mosaic(games.length, columns, roomy);
  return (
    <div className={`shp-mosaic ${roomy ? `is-roomy has-${games.length}` : ''}`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {games.map((g, i) => <GameBlock key={g.id} game={g} shape={shapeOf(places[i])} area={areaOf(places[i])} index={i} fresh={fresh[g.id]} roomy={roomy} onOpen={() => home.open(g.id)} onHeart={onHeart(g)} />)}
    </div>
  );
}

function Front(p: Shared) {
  const { home, screen } = p;
  const { daily, weekly, featured, pet } = home;
  const season = seasonNow();
  const doors = home.sections.filter(s => !ON_THE_PAGE.includes(s.id));
  const arcade = home.sections.find(s => s.id === 'arcade');

  // Nothing to carry on with yet: a few good ones to start with, in the same place.
  const every = home.sections.flatMap(s => s.games);
  const starters = SHOWPIECES.filter(id => id !== featured?.id).map(id => every.find(g => g.id === id)).filter(g => !!g).slice(0, 4) as HomeGame[];
  const row = home.recent.length ? home.recent : starters;

  const hero = featured && (
    <section aria-label="Featured game" className={`shp-hero ${colour(featured.id)} ${shortTitle(featured).split(' ').some(w => w.length > 6) ? 'is-long' : ''}`} style={nth(0)}>
      <svg className="shp-scene" viewBox="0 0 500 430" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">{HEROES[featured.id] ?? gameArt(featured.id)}</svg>
      <div className="shp-hero-text">
        <h2>{shortTitle(featured).split(' ').map((w, i) => <span key={i}>{w} </span>)}</h2>
        <Marks game={featured} fresh={p.fresh[featured.id]} />
        <button type="button" className="shp-play" data-game={featured.id} aria-label={`Play ${featured.title}`} onClick={() => home.open(featured.id)}>Play</button>
      </div>
    </section>
  );

  // Never the colour of the large block above it.
  const above = featured && gameColour(featured.id);
  const todayColour = daily.done ? (above === 'lime' ? 'teal' : 'lime') : above === 'yellow' ? 'orange' : 'yellow';
  const today = (
    <button type="button" className={`shp-block shp-today b-${todayColour}`} style={nth(1)} data-testid="home-daily" onClick={daily.open}>
      <Pic>{daily.done ? EXTRA.hit : EXTRA.target}</Pic>
      <strong>{daily.done ? <>Challenge<br />done!</> : <>Today’s<br />challenge</>}</strong>
      <span className="shp-today-text">{daily.done ? 'Come back tomorrow for a new one.' : <><span>{daily.label}</span><b>+{daily.reward.coins} coins, +{daily.reward.xp} XP</b></>}</span>
    </button>
  );

  const together = home.sections.some(s => s.id === 'party') && (
    <div className="shp-together" style={nth(2)}>
      <button type="button" className={`shp-block b-${doorColour('party')}`} data-room="party" onClick={() => home.openRoom('party')}>
        <Pic>{doorArt('party')}</Pic>
        <strong>Play<br />together</strong>
        <span>Here or online</span>
      </button>
      <div className="shp-count"><Suspense fallback={null}><OnlineCount className="shp-online" /></Suspense></div>
    </div>
  );

  const carry = (
    <section aria-label={home.recent.length ? 'Carry on' : 'Good ones to start with'} className="shp-carry">
      <h2>{home.recent.length ? 'Carry on' : 'Good ones to start with'}</h2>
      <div className={`shp-row has-${row.length}`}>{row.map((g, i) => <GameBlock key={g.id} game={g} shape={row.length === 1 ? 'wide' : 'mini'} index={3 + i} fresh={p.fresh[g.id]} onOpen={() => home.open(g.id)} />)}</div>
    </section>
  );

  const petBlock = (
    <button type="button" className="shp-block shp-pet b-ink k-watch" style={nth(6)} data-game="pet_pal" onClick={() => home.open('pet_pal')}>
      {pet ? <Pic>{petArt(pet.species, pet.stage)}</Pic> : <CloudCat />}
      <strong>{pet ? pet.line : 'Who will be your pet?'}</strong>
      {!pet && <span>Choose one!</span>}
    </button>
  );

  const week = weekly && (
    <button type="button" className={`shp-block shp-week ${colour(weekly.id)}`} style={nth(5)} data-testid="weekly-card" onClick={() => home.open(weekly.id)}>
      <Pic>{gameArt(weekly.id)}</Pic>
      <span>Game of the week</span>
      <strong>{shortTitle(weekly)}</strong>
      <span className="shp-low">2× XP and coins until Sunday</span>
    </button>
  );

  const surprise = (
    <button type="button" className={`shp-block shp-surprise k-watch ${weekly && gameColour(weekly.id) === 'pink' ? 'b-lime' : 'b-pink'}`} style={nth(6)} data-testid="home-surprise" onClick={home.surprise}>
      <strong>Surprise<br />me!</strong>
      <Bop smile />
    </button>
  );

  const rest = (
    <>
      {season && <Season season={season} />}
      <section aria-label="My favourites" className="shp-part">
        <h2>My favourites</h2>
        {home.favourites.length > 0
          ? <Blocks {...p} games={home.favourites} columns={COLUMNS[screen]} />
          : <p className="shp-empty b-mist"><svg viewBox="0 0 200 200" aria-hidden="true">{EMPTY_HEART}</svg>Tap a heart on any game, and the game waits for you here.</p>}
      </section>
      {arcade && (
        <section aria-label={arcade.name} className="shp-part">
          <h2 className="is-huge">{arcade.name}</h2>
          <Blocks {...p} games={arcade.games} columns={COLUMNS[screen]} />
        </section>
      )}
      <section aria-label="More games" className="shp-part">
        <h2 className="is-huge">More games</h2>
        <div className={`shp-doors has-${doors.length}`}>{doors.map((s, i) => <Door key={s.id} section={s} index={i} onOpen={() => home.openRoom(s.id)} />)}</div>
      </section>
      <Foot home={home} />
    </>
  );

  return (
    <>
      <Head home={home} />
      {screen === 'sideways' || screen === 'flat' ? (
        <>
          <div className="shp-line is-top">{hero}<div className="shp-stack">{today}{together}</div></div>
          <div className="shp-line is-second">{carry}{petBlock}</div>
          <div className="shp-line is-third">{week}{surprise}</div>
        </>
      ) : screen === 'upright' ? (
        <>
          {hero}
          <div className="shp-line is-second">{today}{together}</div>
          {carry}
          <div className="shp-line is-third">{week}{surprise}{petBlock}</div>
        </>
      ) : (
        <>
          {hero}{today}{together}{carry}
          <div className="shp-line is-third">{surprise}{petBlock}</div>
          {week}
        </>
      )}
      {rest}
    </>
  );
}
const EMPTY_HEART = <path d="M100 182C28 126 8 92 8 60 8 28 32 12 56 12c20 0 36 12 44 30 8-18 24-30 44-30 24 0 48 16 48 48 0 32-20 66-92 122Z" fill="#ff8fc4" />;

function Head({ home }: { home: Home }) {
  const [hi, setHi] = useState(0);
  const later = useSafeTimeout();
  const tap = () => {
    playPop();
    playNote([523, 587, 659, 784, 880][hi % 5], .18);
    setHi(n => n + 1);
    later(() => setHi(n => (n === hi + 1 ? 0 : n)), 1500);
  };
  const length = home.name.length;
  return (
    <header className="shp-head">
      <button type="button" className={`shp-hello k-watch ${hi ? 'is-hopping' : ''}`} aria-label="Bop says hello" onClick={tap}><span key={hi}><Bop smile={hi > 0} /></span></button>
      <div className={`shp-who ${length > 16 ? 'is-long' : length > 9 ? 'is-mid' : ''}`}>
        <h1>Hey, {home.name}!</h1>
        <p>{home.title || 'What shall we play?'}</p>
      </div>
      <div className="shp-pills">
        <button type="button" className="shp-pill b-yellow" onClick={() => home.open('locker')} aria-label={`${home.coins.toLocaleString('en')} coins. Open the Locker`}><Coin />{home.coins.toLocaleString('en')}</button>
        <button type="button" className="shp-pill b-ink" onClick={() => home.open('achievement_showcase')} aria-label={`${home.stars.have} of ${home.stars.of} stars. Open the Trophy Room`}><Star />{home.stars.have} / {home.stars.of}</button>
        <button type="button" className="shp-pill b-orange" onClick={() => home.open('achievement_showcase')}><Flame />{home.streak > 1 ? `${home.streak} days` : home.streak === 1 ? '1 day' : 'Start a streak'}</button>
      </div>
    </header>
  );
}
const Coin = () => <svg className="shp-star" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#121212" /><rect x="38" y="24" width="24" height="52" rx="12" fill="#ffd400" /></svg>;
const Flame = () => <svg className="shp-star" viewBox="0 0 100 100" aria-hidden="true"><path d="M54 2c4 22 34 34 34 62a38 34 0 0 1-76 0c0-16 10-24 14-38 8 4 12 10 14 18C52 34 56 18 54 2z" fill="#121212" /><path d="M50 52c10 10 16 16 16 26a16 15 0 0 1-32 0c0-10 8-14 16-26z" fill="#ffd400" /></svg>;

function Door({ section, index, onOpen }: { section: HomeSection; index: number; onOpen: () => void }) {
  const rated = section.games.filter(g => g.stars !== null), have = rated.reduce((n, g) => n + (g.stars ?? 0), 0);
  const games = section.id === 'me' ? section.subtitle : `${section.games.length} games`;
  return (
    <button type="button" className={`shp-block shp-door is-${section.id} b-${doorColour(section.id)}`} style={nth(index)} data-room={section.id} onClick={onOpen}>
      <Pic>{doorArt(section.id)}</Pic>
      <strong>{section.name.replace(/ & .*/, '')}</strong>
      <span>{games}</span>
      {rated.length > 1 && <span className="shp-have"><Star />{have} / {rated.length * 3}</span>}
    </button>
  );
}

/** The season's own block: the shared banner, with somebody to go with it. */
function Season({ season }: { season: string }) {
  const Guest = season === 'halloween' ? Pumpkin : season === 'winter' ? Snowman : null;
  return (
    <div className={`shp-season k-watch ${season === 'halloween' ? 'b-violet' : 'b-cobalt'} ${Guest ? '' : 'is-alone'}`}>
      {season === 'winter' && <div className="shp-flakes" aria-hidden="true"><i /><i /></div>}
      {Guest && <div className="shp-guest"><Guest /></div>}
      <EventBanner />
    </div>
  );
}

function Room({ room, home, screen, ...p }: Shared & { room: HomeSection }) {
  return (
    <>
      <button type="button" data-back className="shp-back" onClick={home.closeRoom}><Arrow />Back</button>
      <header className={`shp-room-head b-${doorColour(room.id)}`}>
        <Pic>{doorArt(room.id)}</Pic>
        <h1>{room.name}</h1>
        <p>{room.subtitle}</p>
      </header>
      <Blocks {...p} home={home} screen={screen} games={room.games} columns={COLUMNS[screen]} roomy={room.games.length <= FEW} />
    </>
  );
}
export const Arrow = (): ReactNode => <svg className="shp-star" viewBox="0 0 100 100" aria-hidden="true"><path d="M58 16 24 50l34 34M26 50h58" stroke="currentColor" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>;

/** The end of the page: the cloud cat sleeps here, until somebody taps it. */
function Foot({ home }: { home: Home }) {
  const { teacher } = home;
  const [mood, setMood] = useState<'asleep' | 'happy' | 'awake'>('asleep');
  const later = useSafeTimeout();
  const wake = () => {
    playPop();
    setMood('happy');
    later(() => setMood('awake'), 1200);
    later(() => setMood('asleep'), 7000);
  };
  return (
    <footer className="shp-foot b-ink">
      <button type="button" className={`shp-nap k-watch is-${mood}`} aria-label={mood === 'asleep' ? 'The cloud cat is asleep. Wake it up' : 'The cloud cat is awake'} onClick={wake}><CloudCat mood={mood} /></button>
      <h2>{mood === 'asleep' ? 'Shh… the cloud cat is asleep.' : 'Oh, hello!'}</h2>
      <div className="shp-foot-buttons">
        {home.updateReady && <button type="button" className="b-lime" onClick={home.update}>New things have arrived! Tap to update</button>}
        <button type="button" className="b-yellow" onClick={home.leave}><Arrow />Back to Welcome</button>
        <button type="button" onClick={home.grownUps}>Grown-ups</button>
        {home.canInstall && <button type="button" onClick={home.grownUps}>Get the app</button>}
        {teacher && <button type="button" className={teacher.on ? 'b-orange' : ''} onClick={teacher.press}>{teacher.on ? 'End lesson' : 'Teacher'}</button>}
      </div>
    </footer>
  );
}
