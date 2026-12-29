// One stall of the market: an awning, the game's picture in the light, and a board with its name, stars
// and best score. Tap the stall to play, tap the heart to keep it on the favourites row.
import type { CSSProperties } from 'react';
import type { HomeGame } from '../../../components/home/useHome';
import Picture from '../art/Picture';
import { CrownIcon, HeartIcon, StarIcon } from '../art/icons';

export function Stars({ n, size = 22 }: { n: number; size?: number }) {
  return <span className="nm-stars" role="img" aria-label={`${n} of 3 stars`}>{[0, 1, 2].map(i => <StarIcon key={i} size={size} on={i < n} />)}</span>;
}

/** The shared texts have an emoji here and there; the stalls draw their own pictures. */
const about = (text: string) => text.replace(/\p{Extended_Pictographic}\uFE0F?\s?/gu, '');

interface Props {
  game: HomeGame; onOpen: () => void;
  /** Without it the stall is a shortcut (Carry on): the game's own stall further down has the heart, and `data-game`. */
  onFav?: () => void;
  /** Wide stalls have room for a line about the game. */ wide?: boolean; order?: number;
}

export default function Stall({ game, onOpen, onFav, wide, order = 0 }: Props) {
  const mastered = game.stars === 3;
  return (
    <div className={`nm-stall ${wide ? 'nm-stall-wide' : ''} ${mastered ? 'nm-gold' : ''}`} style={{ '--i': order % 6 } as CSSProperties}>
      <button type="button" className="nm-stall-go" data-game={onFav ? game.id : undefined} onClick={onOpen}>
        <span className="nm-view"><Picture id={game.id} /></span>
        <span className="nm-awning" aria-hidden />
        <span className="nm-board">
          <span className="nm-name">{game.title}</span>
          {wide ? <span className="nm-about">{about(game.description)}</span> : <span className="sr-only">{about(game.description)}</span>}
          {(game.stars !== null || game.best > 0) && (
            <span className="nm-score">
              {game.stars !== null && <Stars n={game.stars} />}
              {game.best > 0 && <span className="nm-best">Best {game.best.toLocaleString('en')}</span>}
            </span>
          )}
        </span>
        <span className="nm-tags">
          {mastered && <span className="nm-tag nm-tag-gold"><CrownIcon size={18} /><span>Mastered</span></span>}
          {game.weekly && <span className="nm-tag nm-tag-week">Double XP</span>}
          {game.isNew && <span className="nm-tag nm-tag-new">New</span>}
        </span>
      </button>
      {onFav && (
        <button type="button" className="nm-heart" aria-pressed={game.favourite} onClick={onFav}
          aria-label={game.favourite ? `Remove ${game.title} from favourites` : `Add ${game.title} to favourites`}>
          <HeartIcon on={game.favourite} />
        </button>
      )}
    </div>
  );
}
