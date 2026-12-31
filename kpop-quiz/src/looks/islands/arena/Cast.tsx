// Everybody in the room, standing on Party Square: a hero on a light of its own, with a name in front.
// More than eight are faces on a wall. The host taps somebody to hand over the crown, or to send them out.
import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { Hub } from '../../../components/online/hub';
import { TeamDot } from '../../../components/online/Classroom';
import { REACTIONS } from '../../../online/useReactions';
import type { RoomPlayer } from '../../../online/useRoom';
import { GOLD_STAR_MAX } from '../../../store';
import { playClick } from '../../../utils/sounds';
import { useFrame } from '../frame';
import { Crown, Door, Star } from '../icons';
import { faceOf, useMe } from '../me';
import { FULL, LIGHT, columns, heroOf, ranks } from './cast';

export default function Cast({ hub }: { hub: Hub }) {
  const { room, cls } = hub, { players } = room, me = useMe(), { shape } = useFrame(), [picked, setPicked] = useState<string | null>(null), [sure, setSure] = useState(false);
  const n = players.length, faces = n > (shape === 'flat' ? 3 : FULL), who = players.find(p => p.id === picked), points = new Map(ranks(hub.session, players.map(p => p.id)).map(r => [r.id, r]));
  // On her own device she is her own hero, whatever avatar she picked for the games.
  const hero = (p: RoomPlayer) => (p.id === room.myId ? me.who : heroOf(p));
  const pick = (p: RoomPlayer | null) => { playClick(); setSure(false); setPicked(p && p.id !== picked ? p.id : null); };
  return (
    <section className="ar-stage" aria-label="Players">
      <h2 className="ar-count">Players in the room ({n})</h2>
      <div className={`ar-cast ${faces ? 'is-faces' : ''} ${n === 1 ? 'is-one' : ''}`} data-n={n} style={{ '--cols': n === 1 ? 3 : columns(n, shape === 'phone') } as CSSProperties}>
        {n === 1 && !faces && <i className="ar-free" aria-hidden="true" />}
        {players.map(p => {
          const h = hero(p), r = points.get(p.id);
          return (
            <button key={p.id} type="button" className={`ar-who ${p.id === room.myId ? 'is-me' : ''} ${p.isHost ? 'is-host' : ''}`} data-hero={h} style={{ '--c': LIGHT[h] } as CSSProperties} disabled={!room.isHost || p.id === room.myId} aria-pressed={picked === p.id} onClick={() => pick(p)}>
              <span className="ar-body3" aria-hidden="true"><i className="ar-beam" /><img src={faces ? faceOf({ who: h, world: me.world }) : `/models/islands/pictures/${me.world}-${h}.webp`} alt="" width={440} height={440} decoding="async" /></span>
              <span className={`ar-name p ${p.name.length > 5 ? 'is-long' : ''} ${r ? 'has-points' : ''}`}>{p.isHost && <span className="ar-crown" title="Host"><Crown /></span>}<b>{p.name}</b><TeamDot cls={cls} id={p.id} />{p.role === 'teacher' && <small>Teacher</small>}{p.id === room.myId && p.role !== 'teacher' && <small>You</small>}{r && <small className="is-points">{r.pts} pts</small>}{room.isHost && p.id !== room.myId && <i className="ar-dots" />}</span>
              {hub.reactions.floaters.filter(f => f.from === p.id).map(f => <i key={f.key} className="ar-pop" aria-hidden="true">{f.e}</i>)}
            </button>
          );
        })}
        {n === 1 && !faces && <i className="ar-free" aria-hidden="true" />}
      </div>
      {room.isHost && who ? (
        <div className="ar-host p" role="group" aria-label={`${who.name}: what now?`}>
          {cls.isTeacherHost && <button type="button" className="isl-soft p is-gold" disabled={(cls.starsGiven[who.id] ?? 0) >= GOLD_STAR_MAX} onClick={() => hub.giveStar(who)}><Star />Gold star ({cls.starsGiven[who.id] ?? 0}/{GOLD_STAR_MAX})</button>}
          {!hub.teacher && <button type="button" className="isl-soft p" onClick={() => { hub.makeHost(who); setPicked(null); }}><Crown />Make host</button>}
          <button type="button" className={`isl-soft p ${sure ? 'is-sure' : ''}`} onClick={() => { if (sure) { hub.remove(who); setPicked(null); setSure(false); } else { playClick(); setSure(true); } }}><Door />{sure ? 'Tap again to remove' : 'Remove from room'}</button>
        </div>
      ) : n === 1 ? <p className="ar-soon">Waiting for friends…</p> : (
        <div className="ar-reacts" role="group" aria-label="Reactions">
          {REACTIONS.map(e => <button key={e} type="button" className="p" aria-label={`React ${e}`} onPointerDown={ev => { ev.preventDefault(); hub.reactions.react(e); }}>{e}</button>)}
        </div>
      )}
    </section>
  );
}

export function Board({ hub }: { hub: Hub }) {
  const { room, session } = hub, me = useMe(), list = ranks(session, room.players.map(p => p.id));
  if (!list.length) return null;
  return (
    <section className="ar-board p" aria-label="Tonight's leaderboard">
      <h2>Tonight’s leaderboard</h2>
      <ol>
        {list.map(r => { const p = room.players.find(x => x.id === r.id)!, h = p.id === room.myId ? me.who : heroOf(p); return (
          <li key={r.id} className={`is-${r.place} ${r.id === room.myId ? 'is-me' : ''}`} style={{ '--c': LIGHT[h] } as CSSProperties}><i>{r.place}</i><img src={faceOf({ who: h, world: me.world })} alt="" width={44} height={44} /><span>{p.name}<small>{r.wins === 1 ? '1 win' : `${r.wins} wins`}</small></span><b>{r.pts}</b></li>
        ); })}
      </ol>
      <p>3 points for 1st, 2 for 2nd, 1 for 3rd in each game.</p>
    </section>
  );
}
