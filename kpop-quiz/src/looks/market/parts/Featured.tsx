// The big stall at the top: today's featured game, with Bop behind the counter holding something from it.
import type { HomeGame } from '../../../components/home/useHome';
import { playNote } from '../../../utils/sounds';
import Bop from '../art/Bop';
import { ANY_STOCK, STOCK, shelves } from '../art/goods';
import { useMoment } from '../art/look';
import { Stars } from './Stall';

const HELLO = ['Boing!', 'Hi there!', 'Good choice!', 'Step right up!', 'Hee hee!'];

/** Red and cream, a little wider at the front edge, as if it hangs over the street. */
function BigAwning({ stripes, className }: { stripes: number; className: string }) {
  const w = 770, top = 14, x = (i: number, wide: boolean) => (wide ? (i / stripes) * w : top + (i / stripes) * (w - top * 2)).toFixed(1);
  const step = w / stripes;
  return (
    <svg aria-hidden className={`nm-big-awning ${className}`} viewBox="0 0 770 66" preserveAspectRatio="none">
      {Array.from({ length: stripes }, (_, i) => (
        <path key={i} d={`M${x(i, false)} 0H${x(i + 1, false)}L${x(i + 1, true)} 46q${-step / 2} 34 ${-step} 0z`} fill={i % 2 ? '#fff1cf' : '#e5484d'} />
      ))}
      <path d="M14 0h742l1 6H13z" fill="#0b0c2b" opacity=".22" />
      <path d="M4 34h762l3 11H1z" fill="#0b0c2b" opacity=".07" />
    </svg>
  );
}

export default function Featured({ game, onOpen }: { game: HomeGame; onOpen: () => void }) {
  const stock = STOCK[game.id] ?? ANY_STOCK;
  const hop = useMoment(1600);
  const boing = () => { playNote(392, 0.1, 'triangle', 0.1); window.setTimeout(() => playNote(588, 0.14, 'triangle', 0.1), 90); hop.start(); };
  return (
    <section aria-label="Featured game" className="nm-feature">
      <div className="nm-spill" aria-hidden />
      <div className="nm-house">
        <div className="nm-inside">
          <div className="nm-shelf nm-shelf-l" aria-hidden><svg viewBox="0 0 150 152" dangerouslySetInnerHTML={{ __html: shelves(stock.goods.slice(0, 3), false) }} /></div>
          <div className="nm-shelf nm-shelf-r" aria-hidden><svg viewBox="0 0 150 152" dangerouslySetInnerHTML={{ __html: shelves(stock.goods.slice(3, 6), true) }} /></div>
          <button type="button" className="nm-bop" aria-label="Bop, the shopkeeper" onClick={boing}>
            <span key={hop.key} className={hop.on ? 'nm-hop' : ''}><Bop apron held={stock.held} mood={hop.on ? 'wow' : 'happy'} /></span>
          </button>
          {hop.on && <span key={`say${hop.key}`} className="nm-say" role="status">{HELLO[hop.key % HELLO.length]}</span>}
        </div>
        <div className="nm-counter">
          <div className="nm-pitch">
            <p>{stock.line}</p>
            {game.stars !== null && <p className="nm-pitch-stars"><Stars n={game.stars} size={24} />{game.best > 0 ? <span>Best {game.best.toLocaleString('en')}</span> : <span>Three stars to win</span>}</p>}
          </div>
          <button type="button" className="nm-play" data-game={game.id} aria-label={`Play ${game.title}`} onClick={onOpen}>Play</button>
        </div>
      </div>
      <BigAwning stripes={13} className="nm-wide-only" /><BigAwning stripes={7} className="nm-phone-only" />
      <div className="nm-bar" aria-hidden />
      <h2 className="nm-sign">{game.title}</h2>
    </section>
  );
}
