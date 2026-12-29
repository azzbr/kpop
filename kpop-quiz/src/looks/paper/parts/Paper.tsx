// The big sheets of paper the page is made of, and the small paper parts every section uses.
import type { ReactNode } from 'react';
import { MASTERY } from '../../../data/mastery';
import type { Home, HomeGame } from '../../../components/home/useHome';
import { EDGES, INK, star } from '../art/shapes';
import type { EdgeKind } from '../art/shapes';
import Icon from '../art/Icon';
import Scene from '../art/Scene';
import { plain } from './words';

const UNDER: Partial<Record<EdgeKind, string>> = { torn: EDGES.tornUnder, grass: EDGES.grassUnder, roofs: EDGES.roofsUnder };

/**
 * One layer of the town. Its top edge is cut in its own way and lies over the layer before it;
 * `under` is a second sheet that peeps out behind the edge.
 */
export function Layer({ name, colour, edge, under, label, back, children }: { name: string; colour: string; edge: EdgeKind; under?: string; label?: string; /** Pictures behind the content, as wide as the sheet. */ back?: ReactNode; children: ReactNode }) {
  return (
    <section className={`pt-layer pt-${name}`} style={{ backgroundColor: colour }} aria-label={label}>
      <svg className="pt-edge" viewBox="0 0 1600 66" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <g fill="none" stroke={INK} strokeLinejoin="round">
          {[[20, 0.035], [11, 0.05], [5, 0.08]].map(([w, o]) => <path key={w} d={under ? UNDER[edge] ?? EDGES[edge] : EDGES[edge]} transform={under ? 'translate(34 -13)' : undefined} strokeWidth={w} strokeOpacity={o} />)}
        </g>
        {under && <><path d={UNDER[edge] ?? EDGES[edge]} transform="translate(34 -13)" fill={under} />
          <g fill="none" stroke={INK} strokeLinejoin="round">{[[9, 0.05], [4, 0.09]].map(([w, o]) => <path key={w} d={EDGES[edge]} strokeWidth={w} strokeOpacity={o} />)}</g></>}
        <path d={EDGES[edge]} fill={colour} />
      </svg>
      {back}
      <div className="pt-in">{children}</div>
    </section>
  );
}

/** A heading with a felt-tip line under it. */
export function Title({ children, hint, id }: { children: ReactNode; hint?: ReactNode; id?: string }) {
  return (
    <div className="pt-title">
      <h2 id={id}>{children}<svg viewBox="0 0 160 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M2 6q20-5 40-1t40-1 40 1 36-2" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" /></svg></h2>
      {hint && <p>{hint}</p>}
    </div>
  );
}

const S = star(12, 12.600, 11, 0.52);
export function Stars({ n, size = 24 }: { n: number; size?: number }) {
  return (
    <span className="pt-stars" role="img" aria-label={`${n} of 3 stars`}>
      {[0, 1, 2].map(i => <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" style={{ animationDelay: `${0.25 + i * 0.09}s` }} className={i < n ? 'pt-star-on' : undefined}>
        {i < n ? <path d={S} fill="#ffc83d" stroke="#c97f06" strokeWidth="1.800" strokeLinejoin="round" /> : <path d={S} fill="#eef2f5" stroke="#7d8d9b" strokeWidth="1.600" strokeDasharray="2.600 2.200" strokeLinejoin="round" />}
      </svg>)}
    </span>
  );
}

/** Stars and best score of a game; nothing for a game without either. */
export function Score({ game, size }: { game: HomeGame; size?: number }) {
  if (game.stars === null && !game.best) return null;
  return (
    <span className="pt-score">
      {game.stars !== null && <Stars n={game.stars} size={size} />}
      {game.best > 0 && <span className="pt-best">Best {game.best.toLocaleString('en')}</span>}
    </span>
  );
}

/** New, 2× XP and mastered are stickers on the picture. */
export function Stickers({ game }: { game: HomeGame }) {
  return (
    <>
      {game.weekly && <span className="pt-sticker pt-sticker-week">2× XP</span>}
      {game.isNew && <span className="pt-sticker pt-sticker-new">New</span>}
    </>
  );
}

const mastered = (g: HomeGame) => g.stars === 3 && (g.scoreKey ?? g.id) in MASTERY;

export function FavButton({ game, home }: { game: HomeGame; home: Home }) {
  return (
    <button type="button" className="pt-fav" aria-pressed={game.favourite} onClick={() => home.toggleFavourite(game.id)}
      aria-label={game.favourite ? `Remove ${game.title} from favourites` : `Add ${game.title} to favourites`}>
      <Icon key={String(game.favourite)} name={game.favourite ? 'heartFull' : 'heart'} />
    </button>
  );
}

/** Every game is a photo of itself on a white card. `small` = the favourites shelf, `text` = with its description (rooms). */
export function GameCard({ game, home, small, text, note }: { game: HomeGame; home: Home; small?: boolean; text?: boolean; note?: string }) {
  const top = mastered(game);
  return (
    <article className={`pt-card${small ? ' pt-card-small' : ''}${text ? ' pt-card-text' : ''}`} data-mastered={top || undefined}>
      <button type="button" className="pt-go" data-game={game.id} onClick={() => home.open(game.id)}>
        <span className="pt-pic"><Scene id={game.id} /></span>
        <span className="pt-words">
          <span className="pt-name">{game.title.replace(' — ', ': ')}</span>
          {text && <span className="pt-about">{plain(game.description)}</span>}
          {note && <span className="pt-note">{note}</span>}
          {!small && <Score game={game} size={text ? 26 : 22} />}
          {small && game.stars !== null && <Stars n={game.stars} size={20} />}
        </span>
        <Stickers game={game} />
        {top && <span className="pt-sticker pt-sticker-top"><Icon name="star" size={28} /><span className="sr-only">Mastered</span></span>}
      </button>
      <FavButton game={game} home={home} />
    </article>
  );
}
