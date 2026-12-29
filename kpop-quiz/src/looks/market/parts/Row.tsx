// One block of the street: roofs, a sign over the road, lanterns, and its stalls.
import type { Home, HomeSection } from '../../../components/home/useHome';
import { LanternString } from '../art/Lantern';
import { BLOCKS, blockStyle } from './blocks';
import Stall from './Stall';

export default function Row({ section, home }: { section: HomeSection; home: Home }) {
  const look = BLOCKS[section.id];
  const wide = look.cols[0] === 2;
  return (
    <section id={`nm-${section.id}`} className="nm-row" data-row={section.id} aria-labelledby={`nm-${section.id}-h`} style={blockStyle(section.id)}>
      <div className="nm-roofs" aria-hidden />
      <LanternString className="nm-string-row" from={0.1} to={0.16} sag={0.4} lanterns={look.lanterns.map((colour, i) => ({ at: [0.44, 0.7, 0.93][i], colour, shape: look.shape, only: i === 0 ? 'wide' as const : undefined }))} />
      <header className="nm-row-head">
        <h2 id={`nm-${section.id}-h`} className="nm-row-sign">{look.sign}</h2>
        <p>{section.subtitle}</p>
      </header>
      <div className="nm-grid">
        {section.games.map((g, i) => <Stall key={g.id} game={g} order={i} wide={wide} onOpen={() => home.open(g.id)} onFav={() => home.toggleFavourite(g.id)} />)}
      </div>
    </section>
  );
}
