// Her club on Party Square: open rooms to ask into, who is around, and friends to invite. What a tap does
// comes from clubLogic.ts, the same as in the shared panel (ClubPanel.tsx).
import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { Hub } from '../../../components/online/hub';
import TypeBox from '../../../components/online/TypeBox';
import { parseClubCode } from '../../../data/clubWords';
import { STATUS_TEXT, memberAction, openRooms } from '../../../online/clubLogic';
import { useSafeTimeout } from '../../../utils/useSafeTimeout';
import { playClick, playUnlock } from '../../../utils/sounds';
import { Door, Friends, Hand, Key, Lock, Plus, Send } from '../icons';
import { faceOf, useMe } from '../me';
import { LIGHT, heroOf } from './cast';

export default function Club({ hub }: { hub: Hub }) {
  const c = hub.club, me = useMe(), [adding, setAdding] = useState(false), [sure, setSure] = useState(false), later = useSafeTimeout();
  if (adding) return (
    <div className="ar-type isl-keys p"><TypeBox label="Club code (from your grown-up or teacher)" placeholder="FOX RAINBOW 27" max={20} space digits code enterLabel="Join" onCancel={() => setAdding(false)}
      onDone={t => { const club = parseClubCode(t); if (!club) return 'That’s not a club code. Check it with your grown-up.'; playUnlock(); c.onJoinClub(club); setAdding(false); return null; }} /></div>
  );
  if (!c.clubs.length) return (
    <section className="ar-club is-empty p" aria-label="Club">
      <span className="ar-ic"><Friends /></span>
      <div><h2>Join your club</h2><p>See which friends are online and get into their rooms without a code. Your grown-up or teacher has the club code.</p></div>
      <button type="button" className="isl-soft p" onClick={() => { playClick(); setAdding(true); }}><Key />I have a club code</button>
    </section>
  );
  const club = c.active ?? c.clubs[0], rooms = openRooms(c.members, c.myRoom), face = (m: { id: string; emoji: string }) => { const h = heroOf(m); return <span className="ar-face" style={{ '--c': LIGHT[h] } as CSSProperties}><img src={faceOf({ who: h, world: me.world })} alt="" width={56} height={56} /></span>; };
  return (
    <section className="ar-club p" aria-label="Club">
      <div className="ar-clubs">
        {c.clubs.map(x => <button key={x.code} type="button" className="isl-tab p" aria-pressed={x.code === club.code} onClick={() => { playClick(); c.setActive(x.code); }}>{x.name}</button>)}
        <button type="button" className="isl-tab p" aria-label="Join another club" onClick={() => { playClick(); setAdding(true); }}><Plus /></button>
      </div>
      {rooms.length > 0 && <><h2>Rooms in {club.name}</h2><ul className="ar-rooms">{rooms.map(r => { const asked = c.pending[r.host.id] === 'knock'; return (
        <li key={r.code}>{face(r.host)}<span><b>{r.host.name}'s room{r.locked && <Lock />}</b><small>{r.players} {r.players === 1 ? 'player' : 'players'}{r.game ? `, playing ${c.gameTitle(r.game) ?? 'a game'}` : ', in the lobby'}</small></span>
          <button type="button" className={`p ${asked ? 'isl-soft' : 'isl-btn'}`} disabled={asked} onClick={() => { playClick(); c.onKnock(r.host); }}>{!asked && <Hand />}{asked ? 'Asked' : 'Ask to join'}</button></li>
      ); })}</ul></>}
      <h2>Online in {club.name}{c.connected ? ` (${c.members.length})` : '…'}</h2>
      {c.connected && !c.members.length && <p>Nobody else is here right now. Make a room, and club friends will see it.</p>}
      <div className="ar-members">
        {c.members.map(m => {
          // (somebody with a room of her own is in the list above, with "Ask to join")
          const act = memberAction(m, { roomCode: c.myRoom, isHost: c.isHost }), asked = !!c.pending[m.id], can = act === 'invite';
          return <button key={m.id} type="button" className="p" disabled={!can || asked} onClick={() => { playClick(); c.onInvite(m); }}>{face(m)}<span><b>{m.name}</b><small>{act === 'same_room' ? 'in your room' : m.status === 'playing' && m.room?.game ? `playing ${c.gameTitle(m.room.game) ?? 'a game'}` : STATUS_TEXT[m.status]}</small></span>{can && <em><Send />{asked ? 'Invited' : 'Invite'}</em>}</button>;
        })}
      </div>
      <button type="button" className={`ar-leave ${sure ? 'is-sure' : ''}`} onClick={() => { if (sure) { setSure(false); c.onLeaveClub(club.code); return; } playClick(); setSure(true); later(() => setSure(false), 3000); }}><Door />{sure ? 'Tap again to leave the club' : 'Leave club'}</button>
    </section>
  );
}
