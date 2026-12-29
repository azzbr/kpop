// The small stage on the party square: Friends Arena, the biggest party of all.
import type { HomeGame } from '../../../components/home/useHome';
import { CURTAIN, STAGE } from '../art/corners';
import { HeartIcon } from '../art/icons';

export default function Stage({ game, onOpen, onFav }: { game: HomeGame; onOpen: () => void; onFav: () => void }) {
  return (
    <div className="nm-stage">
      <button type="button" className="nm-stage-go" data-game={game.id} onClick={onOpen}>
        <span className="nm-stage-view" aria-hidden>
          <svg className="nm-stage-show" viewBox="0 0 770 250" preserveAspectRatio="xMidYMax slice" dangerouslySetInnerHTML={{ __html: STAGE }} />
          <svg className="nm-curtain" viewBox="0 0 106 236" preserveAspectRatio="none" dangerouslySetInnerHTML={{ __html: CURTAIN }} />
          <svg className="nm-curtain nm-curtain-r" viewBox="0 0 106 236" preserveAspectRatio="none" dangerouslySetInnerHTML={{ __html: CURTAIN }} />
        </span>
        <span className="nm-awning" aria-hidden />
        <span className="nm-stage-front">
          <span className="nm-stage-text"><span className="nm-name">{game.title}</span><span className="nm-about">{game.description}</span></span>
          <span className="nm-stage-play" aria-hidden>Join in</span>
        </span>
        <span className="nm-tags">{game.isNew && <span className="nm-tag nm-tag-new">New</span>}{game.weekly && <span className="nm-tag nm-tag-week">Double XP</span>}</span>
      </button>
      <button type="button" className="nm-heart nm-heart-stage" aria-pressed={game.favourite} onClick={onFav} aria-label={game.favourite ? `Remove ${game.title} from favourites` : `Add ${game.title} to favourites`}><HeartIcon on={game.favourite} /></button>
    </div>
  );
}
