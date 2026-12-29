// The walk through the town, from the sky down to the garden. What it shows comes from useHome().
import { Suspense, lazy } from 'react';
import type { Home, HomeSection } from '../../../components/home/useHome';
import type { Category } from '../../../components/home/tiles';
import { SHOWPIECES } from '../../../components/home/homeLogic';
import EventBanner from '../../../components/events/EventBanner';
import type { SeasonEvent } from '../../../events/events';
import { playPop } from '../../../utils/sounds';
import Bop from '../art/Bop';
import CloudCat from '../art/CloudCat';
import Icon from '../art/Icon';
import type { IconName } from '../art/Icon';
import Pet, { Bowl } from '../art/Pet';
import Scene from '../art/Scene';
import { FEATURED } from '../art/featured';
import House from '../art/houses';
import { At, Cut, Pen } from '../art/kit';
import { P, dot } from '../art/shapes';
import { Fir, FortuneTeller, Lamp, Peg, Snowman, Tree } from '../art/things';
import { useHop } from './alive';
import { GameCard, Layer, Score, Stickers, Title } from './Paper';
import { isRoom, signOf } from './words';

const OnlineCount = lazy(() => import('../../../components/ui/OnlineCount'));

// ── The sky ─────────────────────────────────────────────────────────────────────────────────────

/** `more` is left out where the page is narrow. */
function Tag({ icon, big, small, more, label, peg, onClick }: { icon: IconName; big: string; small: string; more?: string; label: string; peg: string; onClick: () => void }) {
  return (
    <li><button type="button" className="pt-tag" onClick={onClick} aria-label={label}>
      <Peg f={peg} /><Icon name={icon} size={34} /><span><b>{big}</b>{small}{more && <i> {more}</i>}</span>
    </button></li>
  );
}

export function Sky({ home, wide, children }: { home: Home; wide: boolean; children: React.ReactNode }) {
  const { coins, stars, streak } = home;
  const cat = useHop(['Meow?', 'Zzz… Oh, hello!', 'Purr…']);
  // Asleep on top of the big picture; sideways the tags hang there, so it naps on the name card.
  const napper = (
    <>
      <button type="button" className="pt-napper" aria-label="The cloud cat" onClick={() => { playPop(); cat.hop(); }}>
        <svg viewBox="0 0 230 210" aria-hidden="true" focusable="false"><g className={`pt-char${cat.hopping ? ' pt-hop' : ''}`}><CloudCat asleep={!cat.line} /></g></svg>
      </button>
      {cat.line && <p className="pt-say pt-say-cat" role="status">{cat.line}</p>}
    </>
  );
  const hello = (
    <div className="pt-hello">
      <div className={home.name.length > 12 ? 'pt-long' : undefined}><h1>Hello, {home.name}!</h1>{home.title && <p className="pt-badge">{home.title}</p>}</div>
      <Suspense fallback={null}><OnlineCount /></Suspense>
    </div>
  );
  return (
    <header className="pt-sky">
      <svg className="pt-sun" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><Cut d={dot(100, 96, 84)} f={P.mustard} z={6} /><path d={dot(100, 96, 61)} fill={P.honey} /></svg>
      <svg className="pt-cloud" viewBox="0 0 220 90" aria-hidden="true" focusable="false"><Cut d="M12 80q-10-42 42-38 18-38 62-20 46-16 54 24 38 2 36 34z" f={P.cloud} z={5} /></svg>
      <div className="pt-in">
        <div className="pt-top">
          <p className="pt-logo"><span>Fun</span><span>Quest</span></p>
          {wide && hello}
          <div className="pt-line">
            <svg className="pt-string" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M-4 2Q200 26 404 2" fill="none" stroke={P.wood} strokeWidth="3" /></svg>
            <ul className="pt-tags">
            <Tag icon="coin" big={coins.toLocaleString('en')} small={coins === 1 ? 'coin' : 'coins'} label={`${coins.toLocaleString('en')} coins. Open the Locker`} peg={P.coral} onClick={() => home.open('locker')} />
            <Tag icon="star" big={`${stars.have} / ${stars.of}`} small="stars" label={`${stars.have} of ${stars.of} stars. Open the Trophy Room`} peg={P.mint} onClick={() => home.open('achievement_showcase')} />
            <Tag icon="flame" big={streak > 0 ? String(streak) : 'Play'} small={streak > 1 ? 'days' : streak === 1 ? 'day' : 'today'} more={streak > 1 ? 'in a row' : streak === 1 ? 'so far' : 'for a streak'} label={streak > 0 ? `${streak}-day streak. Open the Trophy Room` : 'Play today to start a streak. Open the Trophy Room'} peg={P.lilac} onClick={() => home.open('achievement_showcase')} />
            </ul>
          </div>
        </div>
        {!wide && hello}
        {home.updateReady && <div className="pt-news"><NewThings home={home} /></div>}
        <div className="pt-first">
          <div className="pt-featured-wrap">
            <Featured home={home} perch={wide && napper} />
            {!wide && napper}
          </div>
          {children}
        </div>
      </div>
    </header>
  );
}

function NewThings({ home }: { home: Home }) {
  return <button type="button" className="pt-letter" onClick={home.update}><Icon name="letter" size={40} /><span><b>New things have arrived!</b>Tap to update.</span></button>;
}

function Featured({ home, perch }: { home: Home; perch: React.ReactNode }) {
  const game = home.featured, art = FEATURED[game.id];
  const bop = useHop([`Hi, ${home.name}!`, 'Boing!', `Let’s play ${game.title}!`, 'That tickles!']);
  const { x, y, s, r = 0, pose, band } = art?.bop ?? { x: 306, y: 52, s: 1, pose: 'wave' as const };
  return (
    <section className="pt-featured" aria-label="Today’s big game">
      <div className="pt-view">
        <div className="pt-frame" />
        <div className="pt-window"><div className="pt-stage"><svg viewBox="0 0 770 400" aria-hidden="true" focusable="false">{art ? art.back : <Scene id={game.id} />}</svg></div></div>
        <div className="pt-window pt-window-front"><div className="pt-stage">
          <svg viewBox="0 0 770 400" aria-hidden="true" focusable="false">
            <g className="pt-pop pt-pop-3">{art?.behind}</g>
            <g transform={`translate(${x} ${y}) scale(${s}) rotate(${r} 125 200)`}><g className={`pt-char pt-bop${bop.hopping ? ' pt-hop' : ''}`}><Bop pose={pose} band={band} /></g></g>
            <g className="pt-pop pt-pop-3">{art?.front}</g>
          </svg>
          <button type="button" className="pt-hit" aria-label="Bop" onClick={() => { playPop(); bop.hop(); }}
            style={{ left: `${((x + 40 * s) / 770) * 100}%`, top: `${(Math.max(0, y) / 400) * 100}%`, width: `${((170 * s) / 770) * 100}%`, height: `${((250 * s) / 400) * 100}%` }} />
          {bop.line && <p className="pt-say" role="status" style={{ left: `${((x + 215 * s) / 770) * 100}%`, top: `${((y + 20) / 400) * 100}%` }}>{bop.line}</p>}
        </div></div>
      </div>
      <div className="pt-playcard">
        {perch}
        <h2>{game.title}</h2>
        <Score game={game} size={26} />
        <button type="button" className="pt-play" data-game={game.id} onClick={() => home.open(game.id)}>Play<span className="sr-only"> {game.title}</span></button>
        <Stickers game={game} />
      </div>
    </section>
  );
}

// ── Today: the challenge, the game of the week, and a pick for somebody who can't choose ────────────

export function Today({ home }: { home: Home }) {
  const { daily, weekly } = home;
  return (
    <>
      <button type="button" className={`pt-note-card pt-daily${daily.done ? ' pt-done' : ''}`} data-testid="home-daily" onClick={daily.open}>
        <span className="pt-pic"><Scene id={daily.game?.id ?? 'ninja_slice'} />{daily.done && <span className="pt-stamp"><Icon name="tick" size={64} /></span>}</span>
        <span className="pt-words"><strong>Today’s challenge</strong><span>{daily.label}</span>
          <span className="pt-prize">{daily.done ? 'Done! A new one comes tomorrow.' : <><Icon name="coin" size={22} />{daily.reward.coins} coins and {daily.reward.xp} XP</>}</span></span>
      </button>
      {weekly && (
        <button type="button" className="pt-note-card pt-weekly" data-testid="weekly-card" onClick={() => home.open(weekly.id)}>
          <span className="pt-pic"><Scene id={weekly.id} /></span>
          <span className="pt-words"><strong>Game of the week</strong><span>{weekly.title}</span><span className="pt-prize">2× XP and coins until Sunday</span></span>
        </button>
      )}
      <button type="button" className="pt-note-card pt-surprise" data-testid="home-surprise" onClick={home.surprise}>
        <span className="pt-teller"><FortuneTeller /></span>
        <span className="pt-words"><strong>Surprise me!</strong><span>Can’t choose? Let the paper pick a game.</span></span>
      </button>
    </>
  );
}

// ── The hill with her own games ────────────────────────────────────────────────────────────────────

/** `columns` in the first row, and `shelf` favourites before "Show all". */
export function MyGames({ home, columns, shelf, all, showAll }: { home: Home; columns: number; shelf: number; all: boolean; showAll: () => void }) {
  const known = new Map(home.sections.flatMap(s => s.games).map(g => [g.id, g]));
  // A short list is filled up with good first games, so the row is never half empty.
  const places = columns === 2 ? 4 : Math.max(columns, home.recent.length);
  const tips = SHOWPIECES.filter(id => id !== home.featured.id && !home.recent.some(g => g.id === id)).map(id => known.get(id)).filter(g => !!g).slice(0, places - home.recent.length);
  const favourites = all ? home.favourites : home.favourites.slice(0, shelf);
  return (
    <>
      <Title hint={home.recent.length ? undefined : 'Good ones to try first.'}>{home.recent.length ? 'Carry on' : 'Start here'}</Title>
      <div className="pt-row" style={{ '--n': places } as React.CSSProperties}>
        {home.recent.map(g => <GameCard key={g.id} game={g} home={home} />)}
        {tips.map(g => <GameCard key={g.id} game={g} home={home} note={home.recent.length ? 'Try this one' : undefined} />)}
      </div>
      {home.favourites.length > 0 ? (
        <div className="pt-favourites">
          <Title>My favourites</Title>
          <div className="pt-shelf">{favourites.map(g => <GameCard key={g.id} game={g} home={home} small />)}</div>
          {home.favourites.length > shelf && !all && <button type="button" className="pt-paper-button" onClick={showAll}>Show all {home.favourites.length}</button>}
        </div>
      ) : <p className="pt-hint"><Icon name="heartFull" size={26} />Tap the heart on a game to keep it here.</p>}
    </>
  );
}

// ── A season: its own layer with the shared banner ────────────────────────────────────────────────────

export function Season({ event }: { event: SeasonEvent }) {
  const winter = event.themeClass === 'winter';
  return (
    <Layer name="season" colour={winter ? '#f4fafc' : '#4a2f78'} under={winter ? '#d5e8f1' : '#6c4aa8'} edge="snow" label={event.name} back={winter && (
        <>
            <svg className="pt-firs pt-firs-left" viewBox="0 0 200 190" aria-hidden="true" focusable="false"><Fir x={48} y={180} s={1.1} snow /><Fir x={116} y={186} s={0.8} snow f={P.teal} /></svg>
          <svg className="pt-firs pt-firs-right" viewBox="0 0 200 190" aria-hidden="true" focusable="false"><Fir x={136} y={176} s={1.1} snow f={P.teal} /><Snowman x={66} y={184} s={0.84} /></svg>
        </>
      )}>
      <EventBanner />
    </Layer>
  );
}

// ── Main Street: every other game lives behind one of these doors ──────────────────────────────────────

export function Houses({ home, snow, not }: { home: Home; snow: boolean; not?: Category }) {
  return (
    <ul className="pt-houses">
      {home.sections.filter(s => isRoom(s) && s.id !== not).map(s => (
        <li key={s.id}>
          <button type="button" className="pt-door" data-room={s.id} onClick={() => home.openRoom(s.id)}>
            <House id={s.id} snow={snow} />
            <span className="pt-sign"><b>{signOf(s)}</b>{s.games.length} games</span>
            {s.games.some(g => g.weekly) && <span className="pt-sticker pt-sticker-week">2× XP</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Street({ home, snow }: { home: Home; snow: boolean }) {
  return (
    <Layer name="street" colour="#ffd9a0" under="#f3a37c" edge="roofs" label="Main Street" back={
      <svg className="pt-street-back" viewBox="0 0 1600 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        {snow ? <><Fir x={60} y={214} snow /><Fir x={1540} y={214} snow /><Fir x={372} y={214} s={0.8} snow f={P.teal} /><Fir x={1230} y={214} s={0.8} snow f={P.teal} /></> : <><Tree x={60} y={214} s={1.2} /><Tree x={1540} y={214} s={1.2} /><Tree x={372} y={214} f={P.lime} /><Tree x={1230} y={214} f={P.lime} /></>}
        <Lamp x={640} y={214} s={0.8} /><Lamp x={962} y={214} s={0.8} />
      </svg>
    }>
      <Title hint="Every game lives behind one of these doors.">Main Street</Title>
      <Houses home={home} snow={snow} />
    </Layer>
  );
}

export function Classroom({ home, section }: { home: Home; section: HomeSection }) {
  return (
    <Layer name="class" colour="#2c6e59" under={P.wood} edge="wave" label={section.name}>
      <Title hint={section.subtitle}>{section.name}</Title>
      <div className="pt-row" style={{ '--n': 4 } as React.CSSProperties}>{section.games.map(g => <GameCard key={g.id} game={g} home={home} />)}</div>
    </Layer>
  );
}

// ── The garden: her pet and her own things ─────────────────────────────────────────────────────────────

const Hill = ({ snow }: { snow: boolean }) => (
  <>
    <Cut d="M-10 330q30-96 190-96t190 96z" f={snow ? '#f4fafc' : P.green} z={6} />
    {snow ? <Pen d="M70 268q10-8 20 0M280 262q10-8 20 0" f="#d5e8f1" w={5} /> : [[56, 280], [300, 270], [330, 296]].map(([x, y], i) => <g key={x}><Pen d={`M${x} ${y}v16`} f={P.leaf} w={4} /><Cut d={`${dot(x - 6, y - 2, 6)}${dot(x + 6, y - 2, 6)}${dot(x, y - 9, 6)}${dot(x, y + 5, 6)}`} f={[P.pink, '#fff', P.honey][i]} z={1.500} /><path d={dot(x, y - 2, 4)} fill={P.gold} /></g>)}
  </>
);

function PetCorner({ home, snow }: { home: Home; snow: boolean }) {
  const pet = home.pet;
  const hop = useHop(pet ? [`${pet.name} loves that!`, `Hello, ${home.name}!`, 'Hee hee!'] : ['Shh… still sleeping.', 'Something moved!', 'Pick me!']);
  return (
    <div className="pt-pet">
      <div className="pt-bubble">
        <p>{hop.line || (pet ? pet.line : 'Shh! Your pet is still asleep. Who will it be?')}</p>
        <button type="button" className="pt-paper-button" onClick={() => home.open('pet_pal')}>{pet ? `Visit ${pet.name}` : 'Choose your pet'}</button>
      </div>
      <button type="button" className="pt-petbox" aria-label={pet ? `${pet.name}, your pet` : 'Three sleeping pets'} onClick={() => { playPop(); hop.hop(); }}>
        <svg viewBox="0 0 360 330" aria-hidden="true" focusable="false">
          <Hill snow={snow} />
          {pet ? <><At x={64} y={42}><g className={`pt-char${hop.hopping ? ' pt-hop' : ''}`}><Pet species={pet.species} stage={pet.stage} /></g></At>
            <At x={248} y={236} s={0.86}><Bowl full={!pet.waiting} /></At></>
            : <g className={hop.hopping ? 'pt-hop' : undefined}><At x={0} y={106} s={0.66}><Pet species="bunny" stage={0} /></At><At x={210} y={106} s={0.66}><Pet species="kitty" stage={0} /></At><At x={92} y={88} s={0.78}><Pet species="dragon" stage={0} /></At></g>}
        </svg>
      </button>
    </div>
  );
}

/** What grows (or lies) behind the garden's cards. */
const Hills = ({ snow }: { snow: boolean }) => (
  <svg className="pt-hills" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <Cut d="M-20 440V170q220-120 460-40t420-50 380 40 380-30v350z" f="#137b7a" z={-4} />
    <Cut d="M-20 440V300q260-110 520-30t500-40 620 20v190z" f={snow ? '#1d8a86' : '#1b8f7f'} z={-4} />
    {snow ? <><Fir x={752} y={250} s={0.9} snow f="#0c5a55" /><Fir x={830} y={262} s={0.65} snow f="#0c5a55" /><Fir x={1500} y={250} s={0.8} snow f="#0c5a55" /><path d={[[520, 60], [690, 120], [880, 50], [980, 150], [1120, 80], [600, 200], [300, 110], [1290, 130]].map(([x, y], i) => dot(x, y, 4 + (i % 3))).join('')} fill="#fff" opacity=".8" /></>
      : <><Tree x={752} y={256} s={1} f="#2f9d66" /><Tree x={830} y={266} s={0.75} f={P.green} /><Tree x={1500} y={250} s={0.9} f="#2f9d66" />
        {[[540, 300, P.pink], [640, 330, P.honey], [760, 310, '#fff'], [900, 336, P.pink], [1010, 296, P.honey], [470, 350, '#fff'], [1100, 330, P.coral]].map(([x, y, f]) => <g key={x as number}><Pen d={`M${x} ${y}v26`} f="#0c5a55" w={5} /><Cut d={`${dot(+x - 8, +y - 2, 8)}${dot(+x + 8, +y - 2, 8)}${dot(+x, +y - 11, 8)}${dot(+x, +y + 6, 8)}`} f={f as string} z={2} /><path d={dot(+x, +y - 2, 5)} fill={P.gold} /></g>)}</>}
    {snow && <Cut d="M-20 440v-50q300-60 620-20t560-10 460-10v90z" f="#f4fafc" z={-3} />}
  </svg>
);

export function Garden({ home, snow }: { home: Home; snow: boolean }) {
  const mine = home.sections.find(s => s.id === 'me');
  return (
    <Layer name="garden" colour="#0f6f72" under="#1b8f7f" edge={snow ? 'snow' : 'grass'} label="My things" back={<Hills snow={snow} />}>
      <Title>My things</Title>
      <div className="pt-garden-in">
        <div className="pt-things">{mine?.games.map(g => <GameCard key={g.id} game={g} home={home} />)}</div>
        <PetCorner home={home} snow={snow} />
      </div>
    </Layer>
  );
}

export function Foot({ home }: { home: Home }) {
  return (
    <Layer name="foot" colour="#0a3f45" edge="torn">
      <footer>
        {home.updateReady && <NewThings home={home} />}
        <div className="pt-foot-row">
          <button type="button" className="pt-paper-button" onClick={home.leave}><Icon name="back" />Back to Welcome</button>
          <button type="button" className="pt-paper-button" onClick={home.grownUps}><Icon name="family" />Grown-ups</button>
          {home.canInstall && <button type="button" className="pt-paper-button" onClick={home.grownUps}><Icon name="phone" />Get the app</button>}
          {home.teacher && <button type="button" className={`pt-paper-button${home.teacher.on ? ' pt-lesson' : ''}`} onClick={home.teacher.press}><Icon name="apple" />{home.teacher.on ? 'End lesson' : 'Teacher'}</button>}
        </div>
      </footer>
    </Layer>
  );
}
