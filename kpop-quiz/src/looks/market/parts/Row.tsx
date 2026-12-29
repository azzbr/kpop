// One block of the street: roofs, a sign over the road, lanterns, and its stalls.
import type { Home, HomeSection } from '../../../components/home/useHome';
import { LanternString } from '../art/Lantern';
import { BLOCKS, blockStyle } from './blocks';
import Corner from './Corner';
import Stage from './Stage';
import Stall from './Stall';

export default function Row({ section, home }: { section: HomeSection; home: Home }) {
  const look = BLOCKS[section.id];
  const wide = look.cols[0] === 2;
  // The first party game has the stage to itself.
  const stage = section.id === 'party' ? section.games[0] : null;
  const stalls = stage ? section.games.slice(1) : section.games;
  return (
    <section id={`nm-${section.id}`} className="nm-row" data-row={section.id} aria-labelledby={`nm-${section.id}-h`} style={blockStyle(section.id)}>
      <div className="nm-roofs" aria-hidden />
      <LanternString className="nm-string-row" from={0.1} to={0.16} sag={0.4} lanterns={look.lanterns.map((colour, i) => ({ at: (stage ? [0.52, 0.72, 0.92] : [0.47, 0.6, 0.955])[i], colour, shape: look.shape, only: i === 0 ? 'wide' as const : undefined }))} />
      <header className="nm-row-head">
        <div>
          <h2 id={`nm-${section.id}-h`} className="nm-row-sign">{look.sign}</h2>
          <p>{section.subtitle}</p>
        </div>
        <Corner id={section.id} cat={!!home.pet} />
      </header>
      <div className="nm-grid">
        {stage && <Stage game={stage} onOpen={() => home.open(stage.id)} onFav={() => home.toggleFavourite(stage.id)} />}
        {stalls.map((g, i) => <Stall key={g.id} game={g} order={i} wide={wide} onOpen={() => home.open(g.id)} onFav={() => home.toggleFavourite(g.id)} />)}
      </div>
    </section>
  );
}
