// Friends Arena on Party Square: the way in (make a room, or four letters), and the lobby, where everybody
// stands as a hero, the host picks a sign from the wall and starts. The rules of a room, clubs and the
// teacher are in OnlineHub.tsx; this page gets them as `hub` and only shows them.
import '../skin.css';
import '../islands.css';
import './arena.css';
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { Hub } from '../../../components/online/hub';
import { Square } from '../../../components/online/InviteCard';
import TypeBox from '../../../components/online/TypeBox';
import { arenaGame, playersText } from '../../../components/online/arenaGames';
import { useSendLink } from '../../../components/online/useSendLink';
import { joinLink } from '../../../online/invite';
import OnlineCount from '../../../components/ui/OnlineCount';
import { plain } from '../../../utils/plain';
import { playClick, playNote } from '../../../utils/sounds';
import CodeSheet from '../CodeSheet';
import { useFrame } from '../frame';
import { Back, Friends, Grow, Key, Lock, Pencil, Play, Send } from '../icons';
import { useMe } from '../me';
import { LIGHT } from './cast';
import Cast, { Board } from './Cast';
import Club from './Club';
import GamesWall, { Sign } from './Games';
import Lights from './Lights';
import { lacks, toneOf } from './wall';

export default function Arena({ hub }: { hub: Hub }) {
  const { room, screen, inRoom } = hub, frame = useFrame(), me = useMe(), lobby = screen === 'lobby' && inRoom, joining = screen === 'join' && !hub.naming, coming = !lobby && screen !== 'join' && (hub.busy || room.status === 'connecting'), host = lobby && room.isHost;
  const wide = frame.shape === 'side' || frame.shape === 'flat', view = lobby ? 'is-lobby' : coming ? 'is-coming' : 'is-menu';
  return (
    <motion.div className={`isl-page ar-page is-${frame.shape} ${wide ? 'is-cols' : 'is-tall'} ${view} ${host ? 'is-hosting' : ''} ${lobby && room.players.length < 2 ? 'is-alone' : ''}`} style={{ '--right': `${Math.round((frame.w - 70) * (frame.shape === 'flat' ? 0.6 : 0.56))}px`, '--back': `url("/models/islands/pictures/${me.world}-back.webp")` } as CSSProperties} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
      <div className="ar-back" aria-hidden="true"><img src={`/models/islands/pictures/${me.world}-party.webp`} alt="" width={440} height={440} /></div>
      <div className="isl-under" inert={joining}>
      <header className="ar-bar">
        <button type="button" data-back className="isl-soft p" onClick={hub.back}><Back />{screen === 'lobby' ? 'Exit room' : 'Back'}</button>
        <div><h1>Friends Arena</h1><p>Party Square</p></div>
        <OnlineCount rooms className="isl-online" />
      </header>
      {lobby ? <Lobby hub={hub} /> : coming ? <Coming hub={hub} /> : <Menu hub={hub} />}
      </div>
      {joining && <Join hub={hub} />}
      <div className="isl-own">{hub.overlay}</div>
      {room.status === 'closed' && (
        <div className="isl-sheet ar-closed"><div className="isl-veil" /><div className="isl-board p" role="alertdialog" aria-label={room.closedReason === 'locked' ? 'This room is locked' : 'Time for a new room!'}>
          <span className="ar-ic">{room.closedReason === 'locked' ? <Lock /> : <Friends />}</span>
          <h2>{room.closedReason === 'locked' ? 'This room is locked' : 'Time for a new room!'}</h2>
          <p>{room.closedReason === 'locked' ? 'Ask the host to let you in from your club, or make your own room!' : 'The host has started a new group. Find another room or make your own!'}</p>
          <button type="button" className="isl-btn p" onClick={hub.back}>OK</button>
        </div></div>
      )}
    </motion.div>
  );
}

/** Her hero, large, with a name in front. */
function Hero({ hub, children }: { hub: Hub; children?: ReactNode }) {
  const me = useMe();
  return <div className="ar-hero" style={{ '--c': LIGHT[me.who] } as CSSProperties}><img key={`${me.world}${me.who}`} src={`/models/islands/pictures/${me.world}-${me.who}.webp`} alt="" width={440} height={440} />{hub.name && <span className="ar-name p"><b>{hub.name}</b>{hub.teacher && <small>Teacher</small>}</span>}{children}</div>;
}

// ── the way in ──
function Menu({ hub }: { hub: Hub }) {
  const [signs, setSigns] = useState(false);
  return (
    <div className="ar-cols">
      <div className="ar-left"><Hero hub={hub} />
        {!hub.naming && !hub.teacher && <div className="ar-mine">
          <button type="button" className="isl-soft p" onClick={() => { playClick(); hub.editName(true); }}><Pencil />Change name</button>
          <button type="button" className="isl-soft p" aria-expanded={signs} onClick={() => { playClick(); setSigns(s => !s); }}><i className="ar-badge" aria-hidden="true">{hub.emoji}</i>Avatar</button>
        </div>}
      </div>
      <div className="ar-right">
        {signs && !hub.naming && <div className="ar-avatars p" role="group" aria-label="Your avatar in the games">{hub.emojis.map(e => <button key={e} type="button" className="p" aria-label={`Avatar ${e}`} aria-pressed={hub.emoji === e} onClick={() => { playClick(); hub.setEmoji(e); }}>{e}</button>)}</div>}
        {hub.naming ? (
          <div className="ar-type isl-keys p"><TypeBox label={hub.name ? 'Change your name' : 'What should friends call you? (first name)'} initial={hub.name} placeholder="Your name" max={12} space enterLabel="Done" onDone={hub.saveName} onCancel={hub.name ? () => hub.editName(false) : undefined} /></div>
        ) : (
          <>
            {hub.error && <p className="ar-error p" role="alert">{hub.error}</p>}
            <p className="ar-lead">Play together, every player on their own device.</p>
            <button type="button" className="ar-door is-go p" onClick={hub.create} disabled={hub.busy}><span className="ar-ic"><Friends /></span><span><strong>Create a Room</strong><small>{hub.club.clubs.length ? 'Club friends will see it, or share the code' : 'You get a 4-letter code to share with friends'}</small></span></button>
            <button type="button" className="ar-door p" onClick={() => { playClick(); hub.show('join'); }}><span className="ar-ic"><Key /></span><span><strong>Join with a code</strong><small>Type the four letters your friend sees</small></span></button>
            <Club hub={hub} />
          </>
        )}
      </div>
    </div>
  );
}
function Join({ hub }: { hub: Hub }) {
  const [error, setError] = useState('');
  return <CodeSheet busy={hub.busy} error={error} onClose={() => hub.show('menu')} onCode={code => { setError(''); void hub.join(code).then(e => setError(e ?? '')); }} />;
}
function Coming({ hub }: { hub: Hub }) {
  return <div className="ar-coming"><Hero hub={hub}><i className="ar-rings" aria-hidden="true" /></Hero><p role="status">{hub.screen === 'lobby' ? 'Getting you into the room…' : 'Connecting…'}</p></div>;
}

// ── the lobby ──
function Lobby({ hub }: { hub: Hub }) {
  const { room, games } = hub, game = arenaGame(games.selected)!, no = lacks(game, games), n = room.players.length, [big, setBig] = useState(false);
  return (
    <>
      <div className="isl-under" inert={big}>
      <div className="ar-cols">
        <div className="ar-left">
          <Code hub={hub} onBig={() => setBig(true)} />
          <Cast hub={hub} />
          <Board hub={hub} />
          {hub.club.clubs.length > 0 && <Club hub={hub} />}
        </div>
        <div className="ar-right">
          {hub.waitingFor && <p className="ar-error is-soft p" role="status">A game of {hub.gameTitle(hub.waitingFor) ?? 'something fun'} is still going. You’ll join the next one!</p>}
          {hub.classroom && <div className="ar-class isl-own">{hub.classroom}</div>}
          {room.isHost ? <GamesWall games={games} /> : (
            <>
              <section className="ar-wait p"><i aria-hidden="true" /><div><h2>Waiting for the host to start a game…</h2><p>It opens on your screen by itself.</p></div></section>
              <Lights />
            </>
          )}
        </div>
      </div>
      {room.isHost && (
        <footer className={`ar-dock p ${no ? 'is-short' : ''}`} style={toneOf(game)}>
          <span className="ar-tile"><Sign id={game.id} /></span>
          <span className="ar-dock-text"><strong>{no ? (n < 2 ? 'Waiting for a friend' : no) : 'Everybody ready?'}</strong><small>{playersText(game)}, you have {n}</small></span>
          <button type="button" className="isl-go p" disabled={!!no} onClick={() => { playNote(784, 0.3); games.onStart(); }}><Play /><span>START <span className="ar-title">{game.title.toUpperCase()}</span></span></button>
        </footer>
      )}
      </div>
      {big && !room.meta.locked && <Large code={room.code ?? ''} onClose={() => { playClick(); setBig(false); }} />}
    </>
  );
}

/** The ways into this room: the letters, the square, a link. Large while she is alone, small once friends are here. */
function Code({ hub, onBig }: { hub: Hub; onBig: () => void }) {
  const { room } = hub, code = room.code ?? '', { locked } = room.meta, { link, said, send } = useSendLink(code);
  return (
    <section className="ar-code p" aria-label="Room code">
      <div className="ar-letters">
        <h2>{locked ? 'This room is locked' : hub.club.clubs.length ? 'Club friends can ask to join, or share the code' : 'Friends type this code on the first screen'}</h2>
        <strong className="tracking-[0.35em] select-all">{code}</strong>
        <div className="ar-ways">
          {!locked && <button type="button" className={`isl-soft p ${room.players.length < 2 ? 'is-gold' : ''}`} onClick={send}><Send />{plain(said) || 'Send a link'}</button>}
          {room.isHost ? <button type="button" className={`isl-soft p ${locked ? 'is-gold' : ''}`} aria-pressed={locked} aria-label={locked ? 'Locked — only people you let in' : 'Open — tap to lock the room'} onClick={() => { playClick(); room.setLocked(!locked); }}><Lock open={!locked} />{locked ? 'Locked' : 'Open'}</button>
            : locked && <span className="ar-note"><Lock />The host locked this room</span>}
        </div>
      </div>
      {!locked && <button type="button" className="ar-square" aria-label="Show the square large, to scan with a camera" onClick={() => { playClick(); onBig(); }}><span><Square text={link} /></span><small>Scan to join<Grow /></small></button>}
    </section>
  );
}
/** The square over the whole screen, to scan from the other side of the table. */
function Large({ code, onClose }: { code: string; onClose: () => void }) {
  return (
    <div className="isl-sheet ar-large" role="dialog" aria-modal="true" aria-label="Scan to join">
      <button type="button" className="isl-veil" aria-label="Close" tabIndex={-1} onClick={onClose} />
      <div className="isl-board p"><button type="button" data-back className="isl-round p" aria-label="Back" onClick={onClose}><Back /></button><h2>Scan it with a camera</h2><span className="ar-square"><span><Square text={joinLink(code)} /></span></span><p>or type <b>{[...code].join(' ')}</b> on the first screen</p></div>
    </div>
  );
}
