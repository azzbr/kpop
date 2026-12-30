// 🎲 Ludo: the old race round the board, for 2 to 4 people on one iPad, or against computer animals that
// each play in their own way. Rules: ludoLogic.ts · who plays and what it is worth: ludo/ludoSetup.ts ·
// the table: ludo/LudoTable.tsx (3D: ludo/three/, drawn: ludo/ludoScene.ts) · this file: turns, menu, keeping a game.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameShell from '../../games/engine/GameShell';
import type { ShellStatus } from '../../games/engine/GameShell';
import { createRng } from '../../games/engine/rng';
import { useGameStore } from '../../store';
import { playClick, playPop } from '../../utils/sounds';
import OnScreenKeyboard from '../ui/OnScreenKeyboard';
import { act, botAction, homeCount, newGame, pack, unpack, STYLES } from './ludoLogic';
import type { Action, Game } from './ludoLogic';
import { LANDS } from './ludo/ludoArt';
import LudoTable from './ludo/LudoTable';
import type { Feed, Wanted } from './ludo/LudoTable';
import { cornerOf, endingOf, faceOf, nameOf, nextAnimal, people, readSetup, seatsOf } from './ludo/ludoSetup';
import type { Ending, Setup } from './ludo/ludoSetup';
import { MAX_NAME, cleanName } from './wouldYouRatherLogic';

const Q = new URLSearchParams(window.location.search), DEBUG = Q.has('debug'), SEED = Q.get('seed');
const KEPT = 'ludo_game', SETUP = 'ludo_setup';
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const keep = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* it just isn't kept */ } };
interface Kept { game: Game; opposite: boolean }
const readKept = (): Kept | null => { try { const k = JSON.parse(read(KEPT) ?? 'null') as { game?: unknown; opposite?: boolean } | null, game = k ? unpack(JSON.stringify(k.game)) : null; return game ? { game, opposite: !!k!.opposite } : null; } catch { return null; } };

export default function Ludo() {
  const me = useGameStore(s => s.userName);
  const [status, setStatus] = useState<ShellStatus>('ready');
  const [round, setRound] = useState(0);
  const [setup, setSetup] = useState<Setup>(() => readSetup(read(SETUP)));
  const [kept, setKept] = useState<Kept | null>(readKept);
  const [ending, setEnding] = useState<Ending | null>(null);
  const rng = useRef(createRng(SEED ? Number(SEED) || 1 : Math.floor(Math.random() * 2 ** 31)));
  const demo = useCallback((): Game => newGame((['fox', 'cat', 'unicorn', 'panda'] as const).map(who => ({ who, human: false, name: '' })), { pieces: 4, surprises: true }, rng.current), []);
  // Behind the menu four computer animals are already playing.
  const [feed, setFeed] = useState<Feed>(() => ({ n: 0, events: [], game: readKept()?.game ?? demo() }));
  const live = useRef({ status, feed, opposite: false }); live.current.status = status; live.current.feed = feed;
  const [opposite, setOpposite] = useState(false);
  const wait = useRef(0);
  const hold = useRef(false);

  const go = useCallback((a: Action) => {
    const { game, events } = act(live.current.feed.game, a, rng.current); if (!events.length) return;
    const next = { n: live.current.feed.n + 1, events, game }; live.current.feed = next; setFeed(next);
    if (live.current.status === 'playing') keep(KEPT, game.phase === 'over' ? null : JSON.stringify({ game: JSON.parse(pack(game)), opposite: live.current.opposite }));
  }, []);
  const want = useCallback((w: Wanted, p: number) => { if (live.current.feed.game.turn !== p) return; go(w.do === 'roll' ? { do: 'roll', value: 1 + Math.floor(rng.current() * 6) } : w); }, [go]);

  // When everything has been shown it is the next one's turn: a computer thinks for a moment.
  const [shown, setShown] = useState(-1);
  useEffect(() => {
    if (shown !== feed.n || hold.current) return;
    const g = feed.game;
    if (g.phase === 'over') {
      if (status === 'playing') { setEnding(endingOf(g)); setKept(null); setStatus('over'); return; }
      if (status !== 'ready') return;
      const t = window.setTimeout(() => setFeed(f => ({ n: f.n + 1, events: [], game: demo() })), 1500); return () => window.clearTimeout(t);
    }
    if (status !== 'playing' && !(status === 'ready' && !kept)) return;
    if (g.players[g.turn].human) return;
    wait.current = window.setTimeout(() => go(botAction(live.current.feed.game, rng.current)), g.phase === 'roll' ? 420 : 520);
    return () => window.clearTimeout(wait.current);
  }, [shown, feed, status, kept, go, demo]);

  const change = (s: Setup) => { playClick(); setSetup(s); keep(SETUP, JSON.stringify(s)); };
  const begin = useCallback((game: Game, turned: boolean) => { live.current.opposite = turned; setOpposite(turned); setEnding(null); setFeed(f => ({ n: f.n + 1, events: [], game })); setRound(r => r + 1); setStatus('playing'); }, []);
  const start = useCallback(() => {
    if (status === 'ready' && kept) { begin(kept.game, kept.opposite); setKept(null); return; }
    const s = people(setup.chairs.slice(0, setup.players)) ? setup : { ...setup, chairs: setup.chairs.map((c, i) => (i ? c : { ...c, human: true })) };
    const game = newGame(seatsOf(s, me), { pieces: s.long ? 4 : 2, surprises: s.surprises }, rng.current);
    keep(KEPT, null); begin(game, s.opposite && people(s.chairs.slice(0, s.players)) > 1);
  }, [status, kept, setup, me, begin]);
  const forget = () => { playClick(); keep(KEPT, null); setKept(null); setFeed(f => ({ n: f.n + 1, events: [], game: demo() })); };

  const playing = status !== 'ready', mine = useCallback((p: number) => playing && !!live.current.feed.game.players[p]?.human, [playing]);
  const crowd = people(feed.game.players);
  const note = useCallback((p: number) => { const g = live.current.feed.game; return playing && g.players[p]?.human && crowd > 1 && g.turn === p && g.phase === 'roll' && !g.tries ? 'Your turn!' : undefined; }, [playing, crowd]);

  useEffect(() => {
    if (!DEBUG) return;
    const api = {
      get game() { return live.current.feed.game; }, get status() { return live.current.status; }, get n() { return live.current.feed.n; },
      /** Computers and shows stand still. */
      hold: (on = true) => { hold.current = on; },
      roll: (value: number) => go({ do: 'roll', value }),
      act: (a: Action) => go(a),
      /** Plays on by itself, as the computer would for everybody. */
      auto: (turns = 1) => { for (let i = 0; i < turns && live.current.feed.game.phase !== 'over'; i++) go(botAction(live.current.feed.game, rng.current)); },
      put: (change: (g: Game) => void) => { const g = JSON.parse(pack(live.current.feed.game)) as Game; change(g); const f = { n: live.current.feed.n + 1, events: [], game: g }; live.current.feed = f; setFeed(f); },
      get scene() { return (window as unknown as { __ludoScene?: unknown }).__ludoScene; },
    };
    (window as unknown as { __ludo: typeof api }).__ludo = api;
    return () => { delete (window as unknown as { __ludo?: unknown }).__ludo; };
  }, [go]);

  return (
    <GameShell
      gameId="ludo" title="Ludo" icon="🎲" xpScale={8}
      status={status} score={ending?.score ?? 0} round={round} celebrateEnd={!!ending && (ending.family || ending.title === 'You won!')}
      overTitle={ending?.title}
      overExtra={ending && <><Ranking e={ending} /><button onClick={() => { playClick(); setFeed(f => ({ n: f.n + 1, events: [], game: demo() })); setStatus('ready'); }} className="mb-3 min-h-[48px] w-full rounded-full bg-white/15 font-fredoka text-lg">👥 Change players</button></>}
      startLabel={kept ? '▶ Carry on' : '▶ Start'}
      onStart={start}
      onPause={() => { if (live.current.status === 'playing') setStatus('paused'); }}
      onResume={() => setStatus('playing')}
      readyContent={kept ? <KeptGame g={kept.game} onNew={forget} /> : <Menu setup={setup} me={me} onChange={change} />}
    >
      <LudoTable feed={feed} mine={mine} turned={playing && opposite} paused={status === 'paused'} quiet={!playing} onAct={want} onShown={setShown} note={note} />
    </GameShell>
  );
}

function KeptGame({ g, onNew }: { g: Game; onNew: () => void }) {
  return (
    <div className="font-nunito text-lg text-violet-100">
      <p>Your game is still on the table.</p>
      <ul className="mt-3 grid grid-cols-2 gap-2 text-left">{g.players.map((p, i) => <li key={i} className="flex items-center gap-2 rounded-2xl px-2 py-1" style={{ background: `${LANDS[p.corner].color}55` }}><img src={faceOf(p.who, p.corner)} alt="" className="h-12 w-12" /><span className="min-w-0"><b className="block truncate font-fredoka text-lg font-normal text-white">{p.name}</b><span className="text-base">{homeCount(p)} of {p.at.length} home</span></span></li>)}</ul>
      <button onClick={onNew} className="mt-3 min-h-[48px] w-full rounded-full bg-white/15 font-fredoka text-lg text-white">Start a new game instead</button>
    </div>
  );
}

const Choice = ({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: React.ReactNode; label?: string }) => (
  <button aria-pressed={on} aria-label={label} onClick={onClick} className={`min-h-[48px] flex-1 rounded-2xl px-2 font-fredoka text-lg leading-tight ${on ? 'bg-yellow-300 text-violet-950' : 'bg-white/15 text-white'}`}>{children}</button>
);
function Menu({ setup: s, me, onChange }: { setup: Setup; me: string; onChange: (s: Setup) => void }) {
  const [naming, setNaming] = useState(-1), [help, setHelp] = useState(false);
  const set = (i: number, c: Partial<Setup['chairs'][number]>) => onChange({ ...s, chairs: s.chairs.map((q, k) => (k === i ? { ...q, ...c } : q)) });
  const humans = people(s.chairs.slice(0, s.players)), typed = naming >= 0 ? s.chairs[naming].name : '';
  if (naming >= 0) return (
    <div>
      <p className="font-nunito text-lg text-violet-100">What’s the name?</p>
      <div className="my-2 flex min-h-[56px] items-center justify-center rounded-2xl bg-white/15 font-fredoka text-3xl" data-testid="ludo-name">{typed || <span className="text-white/50">{nameOf(s, naming, me)}</span>}</div>
      <OnScreenKeyboard onKey={l => { if (typed.length < MAX_NAME) set(naming, { name: cleanName(typed + l) }); }} onBackspace={() => set(naming, { name: typed.slice(0, -1) })} onEnter={() => { playPop(); setNaming(-1); }} enterLabel="Done" />
    </div>
  );
  return (
    <div className="space-y-2.5 text-left">
      <div className="flex gap-2" role="group" aria-label="How many play">{([2, 3, 4] as const).map(n => <Choice key={n} on={s.players === n} onClick={() => onChange({ ...s, players: n })}>{n} players</Choice>)}</div>
      <ul className="space-y-1.5">
        {s.chairs.slice(0, s.players).map((c, i) => { const L = LANDS[cornerOf(s, i)], name = nameOf(s, i, me); return (
          <li key={i} className="flex items-center gap-2 rounded-2xl p-1.5" style={{ background: `linear-gradient(90deg, ${L.color}, ${L.deep})` }}>
            <button aria-label={`${name} is a ${c.who}. Change the animal`} onClick={() => onChange(nextAnimal(s, i))} className="relative h-14 w-14 shrink-0 rounded-xl bg-white/25"><img src={faceOf(c.who, cornerOf(s, i))} alt="" className="h-full w-full" draggable={false} /><span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-sm text-violet-950">›</span></button>
            {c.human ? <button aria-label={`Change the name ${name}`} onClick={() => { playClick(); setNaming(i); }} className="min-h-[48px] min-w-0 flex-1 truncate text-left font-fredoka text-xl text-white">{name} <span aria-hidden="true" className="text-base opacity-80">✏️</span></button>
              : <p className="min-w-0 flex-1 font-fredoka text-xl leading-tight text-white">{name}<span className="block font-nunito text-sm font-bold">{STYLES[c.who].says}</span></p>}
            <button aria-label={c.human ? `${name} is a person. Make it a computer` : `${name} is a computer. Make it a person`} onClick={() => set(i, { human: !c.human })} className="min-h-[48px] shrink-0 rounded-xl bg-black/25 px-2.5 font-nunito text-base font-extrabold text-white">{c.human ? '🙂 Person' : '🤖 Computer'}</button>
          </li>); })}
      </ul>
      <div className="flex gap-2" role="group" aria-label="How long"><Choice on={!s.long} onClick={() => onChange({ ...s, long: false })}>Quick · 2 pieces</Choice><Choice on={s.long} onClick={() => onChange({ ...s, long: true })}>Long · 4 pieces</Choice></div>
      <div className="flex gap-2"><Choice on={s.surprises} onClick={() => onChange({ ...s, surprises: !s.surprises })}>🎁 Surprises {s.surprises ? 'on' : 'off'}</Choice>{humans > 1 && <Choice on={s.opposite} onClick={() => onChange({ ...s, opposite: !s.opposite })}>↕️ {s.opposite ? 'We sit opposite' : 'We sit together'}</Choice>}</div>
      <button aria-expanded={help} onClick={() => { playClick(); setHelp(h => !h); }} className="min-h-[44px] w-full font-nunito text-lg font-bold text-violet-100 underline underline-offset-4">How to play</button>
      {help && <ul className="list-disc space-y-1 pl-5 font-nunito text-base text-violet-100">
        <li>Throw the dice and take your pieces once round the board, then up your coloured path to the middle. First one with all pieces home wins.</li>
        <li>A six brings a new piece out, and you throw again. Three sixes in a row and your turn is over.</li>
        <li>Land on somebody and they go back to their yard. On a star, on a start square, or two together, nobody can be bumped.</li>
        {s.surprises && <li>🎁 gives a wish: choose your own number once. The cloud takes you to the next star, the bubble saves you from one bump, the dice lets you throw again.</li>}
      </ul>}
    </div>
  );
}

function Ranking({ e }: { e: Ending }) {
  const rows = useMemo(() => e.rows, [e]);
  return (
    <ol className="mb-4 space-y-1.5 text-left" aria-label="How everybody did">
      {rows.map(r => <li key={r.corner} className="flex items-center gap-2 rounded-2xl px-2 py-1" style={{ background: `${LANDS[r.corner].color}66` }}><b className="w-9 font-fredoka text-lg font-normal">{r.place}</b><img src={faceOf(r.who, r.corner)} alt="" className="h-11 w-11" /><span className="min-w-0 flex-1 truncate font-fredoka text-lg">{r.name}</span><span className="font-nunito text-sm font-bold text-violet-50">{r.bumps} {r.bumps === 1 ? 'bump' : 'bumps'} · {r.sixes} {r.sixes === 1 ? 'six' : 'sixes'}</span></li>)}
    </ol>
  );
}
