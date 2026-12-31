// The host's part: the next game with its options, and the wall of signs with all 28. START is in the
// dock under it (Arena.tsx), so it is always on the screen.
import { useRef } from 'react';
import type { CSSProperties } from 'react';
import type { Hub } from '../../../components/online/hub';
import { ARENA_GAMES, ARENA_GROUPS, arenaGame, playersText, topPicks } from '../../../components/online/arenaGames';
import type { ArenaGameInfo } from '../../../components/online/arenaGames';
import { GAME_OPTIONS } from '../../../components/online/arenaOptions';
import type { GameId } from '../../../online/useRoom';
import { REDUCED } from '../../../components/games/art/kit';
import { playClick } from '../../../utils/sounds';
import { plain } from '../../../utils/plain';
import { SIGNS } from './signs';
import { TONE, lacks, toneOf } from './wall';

/** A drawing in light: three lines on top of each other, so nothing has to be blurred while she scrolls. */
export function Sign({ id }: { id: GameId }) {
  const [line, lit] = SIGNS[id];
  return <svg className="ar-sign" viewBox="0 0 48 48" aria-hidden="true">{lit && <path d={lit} className="is-lit" />}<path d={line} className="is-glow" /><path d={line} className="is-tube" /><path d={line} /></svg>;
}

export default function GamesWall({ games }: { games: Hub['games'] }) {
  const { selected, onSelect, options, onOption, players } = games, top = useRef<HTMLDivElement>(null), game = arenaGame(selected)!, picks = topPicks(players);
  const pick = (id: GameId) => { onSelect(id); top.current?.scrollIntoView({ block: 'start', behavior: REDUCED() ? 'auto' : 'smooth' }); };
  const card = (g: ArenaGameInfo, big: boolean) => {
    const no = players < 2 ? null : lacks(g, games); // alone she can already look around
    return (
      <button key={g.id} type="button" className={`ar-game p ${big ? 'is-big' : ''} ${no ? 'is-off' : ''}`} style={toneOf(g)} aria-pressed={selected === g.id} onClick={() => pick(g.id)}>
        <span className="ar-tile"><Sign id={g.id} /></span>
        <span className="ar-text"><strong>{g.title}{g.isNew && <em>New</em>}</strong><small>{no ?? playersText(g)}</small></span>
      </button>
    );
  };
  return (
    <>
      <div ref={top} className="ar-next p" role="group" aria-label="Next game" style={toneOf(game)}>
        <div key={game.id} className="ar-next-top"><span className="ar-tile"><Sign id={game.id} /></span><div><small>Next game</small><h2>{game.title}</h2><p>{plain(game.desc)}</p></div></div>
        {(GAME_OPTIONS[selected] ?? []).map(grp => (
          <div key={grp.key} className="ar-option" role="group" aria-label={grp.label}>
            <h3>{grp.label}</h3>
            <div>{grp.choices.map(ch => <button key={ch.value} type="button" className="ar-pill p" aria-pressed={(options[grp.key] ?? grp.choices[0].value) === ch.value} onClick={() => { playClick(); onOption(grp.key, ch.value); }}>{plain(ch.label)}</button>)}</div>
          </div>
        ))}
      </div>
      <h2 className="ar-head">Good to start with</h2>
      <div className="ar-wall is-big">{picks.map(id => card(arenaGame(id)!, true))}</div>
      {ARENA_GROUPS.map(grp => (
        <section key={grp.id} aria-label={plain(grp.title)}>
          <h2 className="ar-head" style={{ '--c': TONE[grp.id] } as CSSProperties}>{plain(grp.title)}<small>{grp.note}</small></h2>
          <div className="ar-wall">{ARENA_GAMES.filter(g => g.group === grp.id && !picks.includes(g.id)).map(g => card(g, false))}</div>
        </section>
      ))}
    </>
  );
}
