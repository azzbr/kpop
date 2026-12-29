// The parts of the home page: a picture, stars, marks, the heart, and one game as a block.
import type { CSSProperties, ReactNode } from 'react';
import type { HomeGame } from '../../components/home/useHome';
import type { Shape } from './mosaic';
import { gameArt, gameColour } from './art';
import { HEART, STAR } from './art/bits';
import { shortTitle } from './hooks';

export const Pic = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <svg className={`shp-art ${className}`} viewBox="0 0 200 200" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">{children}</svg>
);

export const Star = () => <svg className="shp-star" viewBox="0 0 100 100" aria-hidden="true"><path d={STAR} fill="currentColor" /></svg>;

/** Three places: a star when it is earned, a dot while it isn't. A star she has just earned pops in. */
export function Stars({ n, fresh = 0 }: { n: number; fresh?: number }) {
  return (
    <span className="shp-stars" role="img" aria-label={`${n} of 3 stars`}>
      {[0, 1, 2].map(i => (
        <svg key={i} viewBox="0 0 100 100" aria-hidden="true" className={i < n && i >= n - fresh ? 'is-fresh' : undefined} style={{ '--i': i } as CSSProperties}>
          {i < n ? <path d={STAR} fill="currentColor" /> : <circle cx="50" cy="52" r="17" fill="currentColor" />}
        </svg>
      ))}
    </span>
  );
}

/** Stars, best score, and what is special about this game today. */
/** In a small space (`short`) the best score stays out: it is on the game's own block. */
export function Marks({ game, fresh, short }: { game: HomeGame; fresh?: number; short?: boolean }) {
  const mastered = game.stars === 3;
  if (game.stars === null && !(game.best && !short) && !game.weekly && !game.isNew) return null;
  return (
    <span className="shp-marks">
      {game.stars !== null && (mastered ? <span className="shp-tag is-gold"><Stars n={3} fresh={fresh} /><b>Mastered</b></span> : <Stars n={game.stars} fresh={fresh} />)}
      {game.best > 0 && !short && <span className="shp-best">Best {game.best.toLocaleString('en')}</span>}
      {game.weekly && <span className="shp-tag">2× this week</span>}
      {game.isNew && <span className="shp-tag">New</span>}
    </span>
  );
}

export function Heart({ game, onToggle }: { game: HomeGame; onToggle: (el: HTMLElement) => void }) {
  const on = game.favourite;
  return (
    <button type="button" className={`shp-heart ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={e => onToggle(e.currentTarget)}
      aria-label={on ? `Remove ${game.title} from favourites` : `Add ${game.title} to favourites`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">{on ? <path d={HEART} fill="currentColor" /> : <path d={HEART} transform="translate(8 8) scale(.84)" fill="none" stroke="currentColor" strokeWidth="17" strokeLinejoin="round" />}</svg>
    </button>
  );
}

/** One game. The whole block opens it; the heart is a button of its own beside it. */
export function GameBlock({ game, shape, area, index = 0, fresh, roomy, onOpen, onHeart }: {
  game: HomeGame; shape: Shape | 'mini'; area?: string; index?: number; fresh?: number;
  /** There is space for the description on every block. */
  roomy?: boolean; onOpen: () => void; onHeart?: (el: HTMLElement) => void;
}) {
  return (
    <div className={`shp-game is-${shape} b-${gameColour(game.id)} ${onHeart ? '' : 'no-heart'}`} style={{ gridArea: area, '--i': Math.min(index, 9) } as CSSProperties} data-mastered={game.stars === 3 || undefined}>
      <button type="button" className="shp-block" data-game={game.id} onClick={onOpen}>
        <span className="shp-stage"><Pic>{gameArt(game.id)}</Pic></span>
        <span className="shp-name">{shortTitle(game)}</span>
        {(roomy || (shape !== 'small' && shape !== 'mini')) && <span className="shp-text">{game.description}</span>}
        <Marks game={game} fresh={fresh} short={shape === 'mini'} />
      </button>
      {onHeart && <Heart game={game} onToggle={onHeart} />}
    </div>
  );
}
