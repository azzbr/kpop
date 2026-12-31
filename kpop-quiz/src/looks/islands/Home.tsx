// The home page of the two worlds: everything on one screen, an island for every section, her hero in
// front, and her own things in the bar and on the cards below. What it shows and does comes from useHome().
import './skin.css';
import './islands.css';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import { motion } from 'framer-motion';
import EventBanner from '../../components/events/EventBanner';
import TeacherGate from '../../components/home/TeacherGate';
import { useHome } from '../../components/home/useHome';
import type { Home, HomeGame, HomeSection } from '../../components/home/useHome';
import { activeEvent } from '../../events/events';
import { askForRoom, setInvite } from '../../online/invite';
import { getLevel, useGameStore, xpToNextLevel } from '../../store';
import { localDateKey } from '../../utils/dates';
import { playClick, playNote, playPop } from '../../utils/sounds';
import CodeSheet from './CodeSheet';
import Flat from './Flat';
import { useFrame } from './frame';
import type { Frame } from './frame';
import { farAway, theWorld, useLive, useWorld } from './host';
import { Back, Bolt, Check, Coin, Dice, Find, Flame, Friends, Grown, Heart, Play, Shirt, Snow, Star, Target } from './icons';
import { WORLD_NAMES, other, travelTo } from './journey';
import Look from './Look';
import { HERO_NAMES, useMe } from './me';
import { ORDER, PLACES, short, thumbOf } from './places';
import { growInto, returning, shrinkBack } from './portal';
import { posterOf } from './posters';
import { boxOf } from './three/view';

/** Letters in the longer line when a name is broken into two as evenly as it goes. */
const widest = (t: string) => { const w = t.split(' '); return Math.min(...w.map((_, i) => Math.max(w.slice(0, i).join(' ').length, w.slice(i).join(' ').length)).slice(w.length > 1 ? 1 : 0)); };
const nth = (i: number, more?: CSSProperties) => ({ '--i': i, ...more }) as CSSProperties;
const tone = (id: string) => { const p = PLACES[(id in PLACES ? id : 'arcade') as keyof typeof PLACES]; return { '--c': p.color, '--d': p.deep } as CSSProperties; };
/** Where the cards of each island were scrolled to, so Back finds the same card. */
const scrolled: Record<string, number> = {};
type Sheet = 'all' | 'hearts' | 'season' | 'code' | 'friends' | 'look' | null;

export default function IslandsHome() {
  const home = useHome(), frame = useFrame(), live = useLive(), [sheet, setSheet] = useState<Sheet>(null), page = useRef<HTMLDivElement>(null);
  const room = home.sections.find(s => s.id === home.room), where = room ? (room.id === 'teacher' ? 'sea' : PLACES[room.id].isle) : 'sea';
  const seen = sheet === 'look' ? 'door' : where;
  useWorld(frame, seen, sheet === 'all' || sheet === 'hearts');
  // From the front door the signs wait for the camera; from a game everything is where it was.
  const [far] = useState(farAway), [back, setBack] = useState(returning);
  useEffect(() => { if (!back) return; const t = window.setTimeout(() => setBack(false), 700); return () => window.clearTimeout(t); }, [back]);
  useLayoutEffect(() => { shrinkBack(id => page.current?.querySelector(`[data-game="${id}"] .isl-pic`) ?? null); }, []);
  const lean = (e: PointerEvent) => theWorld()?.lean(((e.clientX / frame.w) * 2 - 1) * 0.7, ((e.clientY / frame.h) * 2 - 1) * 0.7);

  const start = (g: HomeGame, from: Element | null) => { growInto(g.id, from?.querySelector('.isl-pic') ?? from, { picture: posterOf(g.id), color: PLACES[g.category].color, title: short(g.title) }); home.open(g.id); };
  const enter = (s: HomeSection) => { playNote(PLACES[s.id].note, 0.3); home.openRoom(s.id); };
  const join = (code: string) => { setInvite(code); useGameStore.getState().setGameState('online_hub'); };
  const tools = { home, frame, start, setSheet };

  return (
    <motion.div ref={page} data-testid="home" className={`isl-page isl-home is-${frame.shape} ${room ? 'in-room' : ''} ${sheet ? 'has-sheet' : ''} ${back ? 'is-back' : ''} ${far ? 'is-far' : ''}`} style={{ '--top': `${frame.top}px`, '--dock': `${frame.dock}px` } as CSSProperties} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} onPointerMove={lean}>
      <Flat frame={frame} where={seen} live={live} />
      <div className="isl-under" inert={!!sheet}>{sheet === 'look' ? null : room ? <Room key={room.id} {...tools} room={room} /> : <Sea {...tools} enter={enter} />}</div>
      {(sheet === 'all' || sheet === 'hearts') && <AllGames {...tools} hearts={sheet === 'hearts'} onClose={() => setSheet(null)} />}
      {sheet === 'season' && <Board title="Right now" onClose={() => setSheet(null)}><div className="isl-season isl-own"><EventBanner /></div></Board>}
      {sheet === 'look' && <Wardrobe name={home.name} onClose={() => { playClick(); setSheet(null); }} />}
      {sheet === 'friends' && <Board title="Play with friends" onClose={() => setSheet(null)}><p>Everybody on their own iPad, phone or computer. 28 games, no account needed.</p><div className="isl-pair"><button type="button" className="isl-btn p" onClick={e => { askForRoom(); start(home.sections.flatMap(q => q.games).find(g => g.id === 'online_hub')!, e.currentTarget); }}><Friends />Make a room</button><button type="button" className="isl-btn is-white p" onClick={() => { playClick(); setSheet('code'); }}>I have a code</button></div></Board>}
      {sheet === 'code' && <CodeSheet onCode={join} onClose={() => setSheet(null)} />}
      <TeacherGate home={home} />
    </motion.div>
  );
}
interface Tools { home: Home; frame: Frame; start: (g: HomeGame, from: Element | null) => void; setSheet: (s: Sheet) => void }

// ── the whole world ──
function Sea({ home, frame, start, setSheet, enter }: Tools & { enter: (s: HomeSection) => void }) {
  const me = useMe(), season = activeEvent(localDateKey()), xp = useGameStore(s => s.xp), next = xpToNextLevel(xp), there = other(me.world);
  const byId = new Map(home.sections.map(s => [s.id, s])), { pet, teacher, daily, weekly } = home, carry = home.recent[0] ?? home.featured, school = byId.get('teacher'), { plan } = frame;
  return (
    <>
      <header className="isl-bar">
        <button type="button" className="isl-level p" aria-label={`Level ${getLevel(xp) + 1}. Back to Welcome`} onClick={() => { playClick(); home.leave(); }}>{getLevel(xp) + 1}</button>
        <div className="isl-hello"><h1>{home.name}</h1><p>{home.title || <>{next.current.toLocaleString('en')} / {next.needed.toLocaleString('en')} XP</>}</p><span className="isl-xp"><i style={{ width: `${Math.min(100, (next.current / Math.max(1, next.needed)) * 100)}%` }} /></span></div>
        <div className="isl-chips">
          <button type="button" className="isl-chip p" onClick={() => home.open('achievement_showcase')} aria-label={home.streak > 0 ? `${home.streak} days in a row. Open the Trophy Room` : 'Start a streak. Open the Trophy Room'}><Flame /><b>{home.streak}</b></button>
          <button type="button" className="isl-chip p" onClick={() => home.open('achievement_showcase')} aria-label={`${home.stars.have} of ${home.stars.of} stars. Open the Trophy Room`}><Star /><b>{home.stars.have}<small>/{home.stars.of}</small></b></button>
          <button type="button" className="isl-chip p" onClick={() => home.open('locker')} aria-label={`${home.coins.toLocaleString('en')} coins. Open the Locker`}><Coin /><b>{home.coins.toLocaleString('en')}</b></button>
          {pet && <button type="button" className={`isl-chip is-pet p ${pet.waiting ? 'is-waiting' : ''}`} onClick={() => home.open('pet_pal')} aria-label={pet.line}><span className="isl-emoji" aria-hidden="true">{pet.emoji}</span><b>{pet.name}</b></button>}
        </div>
        <div className="isl-tools">
          <button type="button" className="isl-gateway p" style={{ '--pic': `url("${thumbOf(there)}")` } as CSSProperties} onClick={e => travelTo(there, e.currentTarget)} aria-label={`Travel to ${WORLD_NAMES[there]}`}><span>{WORLD_NAMES[there]}</span></button>
          <button type="button" className="isl-tool p" onClick={() => { playClick(); setSheet('all'); }} aria-label="All games"><Find /><span>All games</span></button>
          {season && <button type="button" className="isl-tool is-season p" onClick={() => { playPop(); setSheet('season'); }} aria-label={`What’s on: ${season.name}`}><Snow /></button>}
          <button type="button" className="isl-tool p" onClick={home.grownUps} aria-label="Grown-ups"><Grown /></button>
        </div>
      </header>

      <nav aria-label="Islands">
        {ORDER.map((id, i) => {
          const s = byId.get(id); if (!s) return null; const p = PLACES[id], b = boxOf(p.isle, plan), rated = s.games.filter(g => g.stars !== null), have = rated.reduce((n, g) => n + (g.stars ?? 0), 0);
          return (
            <button key={id} type="button" className="isl-isle" data-room={id} style={nth(i, { ...tone(id), left: b.x, top: b.y, width: b.w, height: b.h })} onClick={() => enter(s)} aria-label={`${p.name}. ${p.line}`}>
              <span className="isl-sign p"><strong>{p.name}</strong><small>{id === 'me' ? (pet?.waiting ? `${pet.name} is waiting` : 'Pet, locker, prizes') : rated.length > 1 ? <><Star />{have}/{rated.length * 3}</> : `${s.games.length} games`}</small></span>
            </button>
          );
        })}
        {school && <button type="button" className="isl-isle is-school" data-room="teacher" style={nth(6, { ...tone('teacher'), left: plan.school.x - 76, top: plan.school.y - 30, width: 152, height: 60 })} onClick={() => enter(school)} aria-label="Classroom. Teacher tools"><span className="isl-sign p"><strong>Classroom</strong><small>Teacher tools</small></span></button>}
      </nav>
      <button type="button" className="isl-poke" aria-label="Say hello to your hero" style={{ left: frame.hero.x, top: frame.hero.y, width: frame.hero.w, height: frame.hero.h }} onClick={() => { playNote(523, 0.3); theWorld()?.cheer(); }} />

      <section className="isl-dock" aria-label="For you">
        <button type="button" className="isl-quick is-look p" style={nth(0)} onClick={() => { playClick(); setSheet('look'); }}><span className="isl-ic"><Shirt /></span><span><strong>{HERO_NAMES[me.who]}</strong><small>Change look</small></span></button>
        {carry && <button type="button" className="isl-quick is-go p" style={nth(1, tone(carry.category))} onClick={e => start(carry, e.currentTarget)}><Pic game={carry} /><span><small>{home.recent.length ? 'Carry on' : 'Try this'}</small><strong style={{ '--n': widest(short(carry.title)) } as CSSProperties}>{short(carry.title)}</strong></span><Play /></button>}
        <button type="button" className="isl-quick p" data-testid="home-daily" style={nth(2, { '--k': 'var(--blue)' } as CSSProperties)} onClick={e => { growInto(daily.game.id, e.currentTarget, { picture: posterOf(daily.game.id), color: PLACES[daily.game.category].color, title: short(daily.game.title) }); daily.open(); }}><span className="isl-ic">{daily.done ? <Check /> : <Target />}</span><span><small>{daily.done ? 'Challenge done' : <>Today · +{daily.reward.coins} coins</>}</small><strong>{daily.done ? 'New one tomorrow' : daily.label}</strong></span></button>
        {weekly && <button type="button" className="isl-quick p" data-testid="weekly-card" style={nth(3, { '--k': 'var(--gold)' } as CSSProperties)} onClick={e => start(weekly, e.currentTarget)}><span className="isl-ic"><Bolt /></span><span><small>2× XP this week</small><strong>{short(weekly.title)}</strong></span></button>}
        <button type="button" className="isl-quick p" style={nth(4, { '--k': 'var(--green)' } as CSSProperties)} onClick={() => { playClick(); setSheet('friends'); }}><span className="isl-ic"><Friends /></span><span><small>Make or join</small><strong>Play with friends</strong></span></button>
        <button type="button" className="isl-quick is-dice p" data-testid="home-surprise" aria-label="Surprise me" style={nth(5, { '--k': 'var(--violet)' } as CSSProperties)} onClick={home.surprise}><span className="isl-ic"><Dice /></span><span><small>No idea?</small><strong>Surprise me</strong></span></button>
      </section>
      {home.updateReady && <button type="button" className="isl-new p" onClick={home.update}>New things have arrived! Tap to update</button>}
      {teacher?.on && <button type="button" className="isl-new is-lesson p" onClick={teacher.press}>End lesson</button>}
    </>
  );
}
/** Another look, with the hero large beside it, so every change shows at once. */
function Wardrobe({ name, onClose }: { name: string; onClose: () => void }) {
  return <div className="isl-door-part"><div className="isl-gate p is-wardrobe" role="dialog" aria-modal="true" aria-label="Your look"><h2>{name}’s look</h2><Look /><button type="button" data-back className="isl-go p" onClick={onClose}><Check />Done</button></div></div>;
}

/** The cover of a game, or its sign on the colour of its island. */
function Pic({ game, children }: { game: HomeGame; children?: ReactNode }) {
  const url = posterOf(game.id);
  return <span className="isl-pic">{url ? <img src={url} alt="" loading="lazy" decoding="async" width={400} height={300} /> : <span className="isl-emoji" aria-hidden="true">{game.icon}</span>}{children}</span>;
}
function Card({ game, index, onOpen, onHeart }: { game: HomeGame; index: number; onOpen: (el: HTMLElement) => void; onHeart: () => void }) {
  const t = short(game.title);
  return (
    <article className={`isl-card ${game.stars === 3 ? 'is-gold' : ''}`} style={nth(index, tone(game.category))}>
      <button type="button" className="isl-open p" data-game={game.id} onClick={e => onOpen(e.currentTarget)}>
        <Pic game={game} />
        <span className="isl-text"><strong>{t}</strong>
          {game.stars !== null ? <span className="isl-stars" role="img" aria-label={`${game.stars} of 3 stars`}>{[1, 2, 3].map(i => <Star key={i} off={i > (game.stars ?? 0)} />)}{game.best > 0 && <small>{game.best.toLocaleString('en')}</small>}</span> : <small className="isl-line">{game.description}</small>}</span>
        {game.weekly ? <em className="isl-tag">2× XP</em> : game.isNew ? <em className="isl-tag is-new">New</em> : null}
      </button>
      <button type="button" className="isl-heart" aria-label={game.favourite ? `Remove ${game.title} from favourites` : `Add ${game.title} to favourites`} aria-pressed={game.favourite} onClick={onHeart}><Heart on={game.favourite} /></button>
    </article>
  );
}

// ── one island ──
function Room({ home, frame, start, setSheet, room }: Tools & { room: HomeSection }) {
  const p = PLACES[room.id], list = useRef<HTMLDivElement>(null), n = room.games.length;
  useLayoutEffect(() => { const el = list.current; if (el) el.scrollTop = scrolled[room.id] ?? 0; return () => { if (el) scrolled[room.id] = el.scrollTop; }; }, [room.id]);
  const leave = () => { scrolled[room.id] = 0; if (list.current) list.current.scrollTop = 0; home.closeRoom(); };
  return (
    <>
      <header className="isl-bar is-room" style={tone(room.id)}>
        <button type="button" data-back className="isl-round p" onClick={leave} aria-label="Back to all islands"><Back /></button>
        <div className="isl-hello"><h1>{p.name}</h1><p>{p.line}</p></div>
      </header>
      <button type="button" className="isl-poke" aria-label={`Say hello on ${p.name}`} style={{ left: frame.isle.x, top: frame.isle.y, width: frame.isle.w, height: frame.isle.h }} onClick={() => { playNote(p.note, 0.3); theWorld()?.poke(p.isle); }} />
      <div ref={list} className="isl-cards" onScroll={e => { scrolled[room.id] = e.currentTarget.scrollTop; }} style={{ left: frame.cards.x, top: frame.cards.y, width: frame.cards.w, height: frame.cards.h }}>
        {room.id === 'party' && (
          <div className="isl-rooms p" style={tone('party')}>
            <div><h2>Play with friends, each on their own iPad</h2><p>28 games in one room. No account needed.</p></div>
            <button type="button" className="isl-btn p" onClick={e => { askForRoom(); start(room.games.find(g => g.id === 'online_hub')!, e.currentTarget); }}><Friends />Make a room</button>
            <button type="button" className="isl-btn is-white p" onClick={() => { playClick(); setSheet('code'); }}>I have a code</button>
          </div>
        )}
        <div className={`isl-grid has-${n <= 3 ? 'few' : n <= 6 ? 'some' : 'many'}`}>{room.games.map((g, i) => <Card key={g.id} game={g} index={i} onOpen={el => start(g, el)} onHeart={() => home.toggleFavourite(g.id)} />)}</div>
      </div>
    </>
  );
}

// ── the plain list ──
function AllGames({ home, start, hearts, onClose }: Tools & { hearts: boolean; onClose: () => void }) {
  const [text, setText] = useState(''), [only, setOnly] = useState<string>(hearts ? 'hearts' : 'all'), want = text.trim().toLowerCase(), { teacher } = home;
  const every = home.sections.flatMap(s => s.games), list = (only === 'hearts' ? home.favourites : only === 'all' ? every : every.filter(g => g.category === only)).filter(g => !want || `${g.title} ${g.description}`.toLowerCase().includes(want));
  const tab = (id: string, label: ReactNode, c?: CSSProperties) => <button key={id} type="button" className="isl-tab p" aria-pressed={only === id} style={c} onClick={() => { playClick(); setOnly(id); }}>{label}</button>;
  return (
    <Board title={only === 'hearts' ? 'My favourites' : 'All games'} onClose={onClose} wide>
      <div className="isl-search p"><Find /><input type="search" value={text} onChange={e => setText(e.target.value)} placeholder="Find a game" aria-label="Find a game" /></div>
      <div className="isl-tabs" role="group" aria-label="Show">{tab('all', 'All')}{tab('hearts', <><Heart on />Mine</>)}{home.sections.map(s => tab(s.id, PLACES[s.id].name, tone(s.id)))}</div>
      {list.length ? <div className="isl-grid has-many">{list.map((g, i) => <Card key={g.id} game={g} index={Math.min(i, 12)} onOpen={el => start(g, el)} onHeart={() => home.toggleFavourite(g.id)} />)}</div>
        : <p className="isl-empty">{only === 'hearts' && !want ? 'Tap the heart on any game, and it waits for you here.' : 'No game with that name. Try another word.'}</p>}
      <div className="isl-foot">
        <button type="button" className="isl-soft p" onClick={home.grownUps}>Grown-ups</button>
        {home.canInstall && <button type="button" className="isl-soft p" onClick={home.grownUps}>Get the app</button>}
        {teacher && <button type="button" className="isl-soft p" onClick={() => { onClose(); teacher.press(); }}>{teacher.on ? 'End lesson' : 'Teacher'}</button>}
      </div>
    </Board>
  );
}
function Board({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`isl-sheet ${wide ? 'is-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="isl-veil" aria-label="Close" tabIndex={-1} onClick={onClose} />
      <div className="isl-board p"><button type="button" data-back className="isl-round p" aria-label="Back" onClick={() => { playClick(); onClose(); }}><Back /></button><h2>{title}</h2>{children}</div>
    </div>
  );
}
