// Inside one of the houses: all games of a section, and the other houses next door.
import type { Home, HomeSection } from '../../../components/home/useHome';
import type { Category } from '../../../components/home/tiles';
import House from '../art/houses';
import Icon from '../art/Icon';
import { P } from '../art/shapes';
import type { EdgeKind } from '../art/shapes';
import { GameCard, Layer, Title } from './Paper';
import { Houses } from './Town';

const PAINT: Partial<Record<Category, { sky: string; floor: string; under: string; edge: EdgeKind; light?: boolean }>> = {
  arcade: { sky: '#ffd9a0', floor: P.coral, under: '#c94a30', edge: 'scallop' },
  puzzle: { sky: '#ddd0f3', floor: '#7548ad', under: P.lilac, edge: 'wave', light: true },
  quiz: { sky: '#fff0cf', floor: P.mustard, under: P.orange, edge: 'torn' },
  party: { sky: '#ffcfdc', floor: '#0f7f83', under: P.red, edge: 'scallop', light: true },
  create: { sky: '#cdeadd', floor: '#3fae8b', under: P.mustard, edge: 'wave' },
};

export default function Room({ home, section, snow }: { home: Home; section: HomeSection; snow: boolean }) {
  const paint = PAINT[section.id] ?? PAINT.arcade!;
  const rated = section.games.filter(g => g.stars !== null), have = rated.reduce((n, g) => n + (g.stars ?? 0), 0);
  return (
    <div className="pt-room" style={{ backgroundColor: paint.sky }}>
      <header className="pt-room-top pt-in">
        <button type="button" data-back className="pt-paper-button pt-back" onClick={home.closeRoom}><Icon name="back" />Back</button>
        <div className="pt-room-name">
          <h1 tabIndex={-1}>{section.name}</h1>
          <p>{section.subtitle.replace(' — ', ', ')}</p>
          {rated.length > 1 && <p className="pt-room-stars"><Icon name="star" size={28} />{have} of {rated.length * 3} stars here</p>}
        </div>
        <House id={section.id} snow={snow} />
      </header>
      <Layer name={paint.light ? 'floor pt-dark' : 'floor'} colour={paint.floor} under={paint.under} edge={paint.edge} label={section.name}>
        <div className="pt-games" data-few={section.games.length <= 6 ? section.games.length : undefined}>{section.games.map(g => <GameCard key={g.id} game={g} home={home} text />)}</div>
        <nav className="pt-next" aria-label="Next door"><Title>Next door</Title><Houses home={home} snow={snow} not={section.id} /></nav>
      </Layer>
    </div>
  );
}
